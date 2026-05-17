import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { UploadCloud, Image as ImageIcon, Video as VideoIcon, BookOpen, Layers, X, GripVertical, UserCog } from "lucide-react";
import { CategoryTagInput, FeaturedUserPicker, TAG_COLORS } from "@/components/TagCategoryInput";

const MODES = [
  { id: "single", label: "Single", icon: ImageIcon, desc: "One image or video" },
  { id: "batch", label: "Batch", icon: Layers, desc: "Many separate entries at once" },
  { id: "comic", label: "Comic", icon: BookOpen, desc: "Multiple pages, one work" },
];

export default function Upload() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [mode, setMode] = useState("single");
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [tagsArtist, setTagsArtist] = useState([]);
  const [tagsCopyright, setTagsCopyright] = useState([]);
  const [tagsGeneral, setTagsGeneral] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [uploadAs, setUploadAs] = useState("");
  const [phase, setPhase] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [err, setErr] = useState("");
  const dragIdx = useRef(null);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center fade-up" data-testid="upload-signin-required">
        <h1 className="heading text-3xl mb-4">Sign in to upload</h1>
        <a href="/auth" className="btn primary" data-testid="upload-signin-cta">Sign in</a>
      </div>
    );
  }

  const isDev = user.role === "dev";

  const onPick = (fileList) => {
    const arr = Array.from(fileList || []);
    if (arr.length === 0) return;
    if (mode === "single") { setFiles([arr[0]]); setPreviews([URL.createObjectURL(arr[0])]); }
    else { setFiles((p) => [...p, ...arr]); setPreviews((p) => [...p, ...arr.map((f) => URL.createObjectURL(f))]); }
  };
  const removeAt = (i) => { setFiles((f) => f.filter((_, idx) => idx !== i)); setPreviews((p) => p.filter((_, idx) => idx !== i)); };
  const onDragStart = (i) => (e) => { dragIdx.current = i; e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (e) => e.preventDefault();
  const onDrop = (i) => (e) => {
    e.preventDefault();
    const from = dragIdx.current;
    if (from === null || from === i) return;
    const nf = [...files]; const np = [...previews];
    const [mf] = nf.splice(from, 1); const [mp] = np.splice(from, 1);
    nf.splice(i, 0, mf); np.splice(i, 0, mp);
    setFiles(nf); setPreviews(np);
  };

  const uploadOne = async (file, onProg) => {
    const fd = new FormData();
    fd.append("file", file);
    const r = await api.post("/uploads/file", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProg,
    });
    return r.data.url;
  };
  const waitForPublished = async (id) => {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 700));
      const { data: m } = await api.get(`/media/${id}`);
      if (m.status === "published") return m;
    }
    return null;
  };
  const buildPayload = (extras) => ({
    title: extras.title,
    description: desc,
    tags_artist: tagsArtist,
    tags_copyright: tagsCopyright,
    tags_general: tagsGeneral,
    featured_usernames: featured,
    upload_as_username: isDev && uploadAs ? uploadAs : undefined,
    ...extras,
  });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (files.length === 0) return setErr("Pick at least one file");
    if (!title.trim() && mode !== "batch") return setErr("Title is required");
    if (mode === "comic" && files.length < 2) return setErr("Comics need 2+ pages");

    try {
      setPhase("uploading"); setProgress(0);

      if (mode === "single") {
        setStatusText("Uploading file…");
        const url = await uploadOne(files[0], (e) => setProgress(Math.round((e.loaded * 70) / (e.total || 1))));
        setStatusText("Awaiting review…"); setProgress(80);
        const type = files[0].type.startsWith("video") ? "video" : "image";
        const { data: created } = await api.post("/media", buildPayload({ title, media_type: type, media_url: url, thumbnail_url: url }));
        await waitForPublished(created.id);
        setProgress(100); setPhase("done");
        setTimeout(() => navigate(`/m/${created.id}`), 600); return;
      }
      if (mode === "comic") {
        setStatusText(`Uploading ${files.length} pages…`);
        const urls = [];
        for (let i = 0; i < files.length; i++) {
          const url = await uploadOne(files[i]);
          urls.push(url);
          setProgress(Math.round(((i + 1) / files.length) * 70));
        }
        setStatusText("Awaiting review…"); setProgress(80);
        const { data: created } = await api.post("/media", buildPayload({ title, media_type: "comic", media_url: urls[0], thumbnail_url: urls[0], pages: urls }));
        await waitForPublished(created.id);
        setProgress(100); setPhase("done");
        setTimeout(() => navigate(`/m/${created.id}`), 600); return;
      }
      const created = [];
      for (let i = 0; i < files.length; i++) {
        setStatusText(`Uploading ${i + 1} of ${files.length}…`);
        const url = await uploadOne(files[i]);
        const type = files[i].type.startsWith("video") ? "video" : "image";
        const baseTitle = title.trim() || files[i].name.replace(/\.[^.]+$/, "");
        const itemTitle = files.length > 1 && title.trim() ? `${baseTitle} · ${i + 1}` : baseTitle;
        const { data: m } = await api.post("/media", buildPayload({ title: itemTitle, media_type: type, media_url: url, thumbnail_url: url }));
        created.push(m);
        setProgress(Math.round(((i + 1) / files.length) * 85));
      }
      setStatusText(`Awaiting review for ${created.length}…`); setProgress(95);
      await waitForPublished(created[0].id);
      setProgress(100); setPhase("done");
      setTimeout(() => navigate(`/u/${(uploadAs || user.username).replace(/^@/, '')}`), 600);
    } catch (e) {
      const d = e?.response?.data?.detail;
      setErr(typeof d === "string" ? d : "Upload failed"); setPhase("idle");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 fade-up" data-testid="upload-page">
      <p className="label">New entry</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2 mb-8">Upload to the archive</h1>

      <div className="auto-grid mb-8" data-testid="upload-mode-selector">
        {MODES.map((m) => {
          const Icon = m.icon; const active = mode === m.id;
          return (
            <button key={m.id} type="button" onClick={() => { setMode(m.id); setFiles([]); setPreviews([]); }}
              className={`p-5 border text-left transition-all ${active ? 'border-white bg-white/5' : 'border-white/10 hover:border-white/25'}`}
              data-testid={`upload-mode-${m.id}`}>
              <Icon size={18} className={active ? 'text-[color:var(--accent)]' : 'text-[color:var(--text-muted)]'} />
              <p className="heading text-lg mt-2">{m.label}</p>
              <p className="text-[10px] mono text-[color:var(--text-muted)] mt-1">{m.desc}</p>
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          {(mode === "single" && files.length === 0) || mode !== "single" ? (
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files); }}
              className="border-2 border-dashed border-white/15 hover:border-white/30 p-10 flex flex-col items-center justify-center text-center cursor-pointer min-h-[200px]"
              data-testid="upload-dropzone"
            >
              <UploadCloud size={36} className="text-[color:var(--text-muted)] mb-3" />
              <p className="heading text-lg mb-1">
                {mode === "single" ? "Drop file here" : mode === "comic" ? "Drop comic pages here (in order)" : "Drop multiple files here"}
              </p>
              <p className="text-[10px] text-[color:var(--text-muted)] mono">
                {mode === "single" ? "image or video" : "select multiple · drag to reorder"}
              </p>
              <input ref={fileRef} type="file" accept={mode === "single" ? "image/*,video/*" : "image/*"} multiple={mode !== "single"} hidden onChange={(e) => onPick(e.target.files)} data-testid="upload-file-input" />
            </div>
          ) : null}

          {files.length > 0 && mode === "single" && (
            <div className="border border-white/10 p-3" data-testid="upload-preview-single">
              {files[0].type.startsWith("video") ? (
                <video src={previews[0]} className="max-h-[400px] max-w-full mx-auto" controls />
              ) : (
                <img src={previews[0]} alt="preview" className="max-h-[400px] max-w-full mx-auto object-contain" />
              )}
              <button type="button" onClick={() => { setFiles([]); setPreviews([]); }} className="btn ghost mt-3 !text-[10px]" data-testid="upload-clear"><X size={12}/> Clear</button>
            </div>
          )}
          {files.length > 0 && mode !== "single" && (
            <div className="mt-4" data-testid="upload-preview-grid">
              <div className="flex items-center justify-between mb-3">
                <p className="label !mb-0">{files.length} files · drag to reorder</p>
                <button type="button" onClick={() => { setFiles([]); setPreviews([]); }} className="btn ghost !text-[10px]" data-testid="upload-clear-all"><X size={12}/> Clear all</button>
              </div>
              <div className="auto-grid-sm">
                {previews.map((src, i) => (
                  <div key={i} draggable onDragStart={onDragStart(i)} onDragOver={onDragOver} onDrop={onDrop(i)}
                    className="relative aspect-square bg-[color:var(--surface)] border border-white/10 group drag-item" data-testid={`upload-preview-${i}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    {mode === "comic" && <span className="absolute top-1 left-1 bg-black/70 backdrop-blur text-[10px] mono px-1.5 py-0.5">{i + 1}</span>}
                    <button type="button" onClick={() => removeAt(i)} className="absolute top-1 right-1 bg-black/70 text-red-400 p-1 opacity-0 group-hover:opacity-100"><X size={11} /></button>
                    <span className="absolute bottom-1 left-1 bg-black/60 p-0.5 cursor-grab"><GripVertical size={10}/></span>
                  </div>
                ))}
                <button type="button" onClick={() => fileRef.current?.click()} className="aspect-square border border-dashed border-white/15 flex items-center justify-center text-[color:var(--text-muted)] hover:border-white/30" data-testid="upload-add-more">
                  <UploadCloud size={18} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          {isDev && (
            <div className="border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5 p-4" data-testid="upload-as-block">
              <label className="label flex items-center gap-2 text-[color:var(--accent)]"><UserCog size={12}/>Upload as (dev simulator)</label>
              <input
                className="input text-sm"
                value={uploadAs}
                onChange={(e) => setUploadAs(e.target.value)}
                placeholder="@username — leave blank to upload as yourself"
                data-testid="upload-as-input"
              />
              <p className="text-[10px] mono text-[color:var(--text-muted)] mt-2">User must already exist. Their name will be the credited uploader.</p>
            </div>
          )}

          <div>
            <label className="label">{mode === "batch" ? "Title prefix (optional)" : "Title"}</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required={mode !== "batch"} data-testid="upload-title" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[80px]" value={desc} onChange={(e) => setDesc(e.target.value)} data-testid="upload-description" />
          </div>

          <FeaturedUserPicker value={featured} onChange={setFeatured} />

          <div className="border-t border-white/10 pt-4 space-y-4">
            <p className="label !text-[color:var(--text-muted)]">Tags · grouped</p>
            <CategoryTagInput label="Artist" color={TAG_COLORS.artist} value={tagsArtist} onChange={setTagsArtist} placeholder="e.g. studio_name" />
            <CategoryTagInput label="Copyright" color={TAG_COLORS.copyright} value={tagsCopyright} onChange={setTagsCopyright} placeholder="e.g. franchise_name" />
            <CategoryTagInput label="General" color={TAG_COLORS.general} value={tagsGeneral} onChange={setTagsGeneral} placeholder="anything else" />
          </div>

          {err && <p className="text-xs text-red-400 mono" data-testid="upload-error">{err}</p>}

          {phase !== "idle" && (
            <div className="border border-white/10 p-4 space-y-2" data-testid="upload-progress-panel">
              <p className="label !mb-1" data-testid="upload-phase">{statusText || "Working"}</p>
              <div className="h-1 bg-white/10 overflow-hidden">
                <div className="h-full bg-[color:var(--accent)] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[10px] mono text-[color:var(--text-muted)]">{progress}%</p>
            </div>
          )}

          <button type="submit" disabled={phase !== "idle"} className="btn primary w-full justify-center" data-testid="upload-submit">
            {phase === "idle"
              ? mode === "batch" ? `Submit ${files.length || ""} for review` : mode === "comic" ? `Publish comic (${files.length || 0} pages)` : "Submit for review"
              : "Processing…"}
          </button>
        </div>
      </form>
    </div>
  );
}
