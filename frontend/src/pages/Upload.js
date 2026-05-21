import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useUploads } from "@/contexts/UploadContext";
import { UploadCloud, Image as ImageIcon, Video as VideoIcon, BookOpen, Layers, X, GripVertical, UserCog, Save, Trash2 } from "lucide-react";
import { CategoryTagInput, FeaturedUserPicker, TAG_COLORS } from "@/components/TagCategoryInput";

const MODES = [
  { id: "single", label: "Single", icon: ImageIcon, desc: "One image or video" },
  { id: "batch", label: "Batch", icon: Layers, desc: "Many separate entries at once" },
  { id: "comic", label: "Comic", icon: BookOpen, desc: "Multiple pages, one work" },
];

const DRAFT_KEY = "atelier_upload_draft_v1";

const blankDraft = {
  mode: "single",
  title: "",
  desc: "",
  tagsArtist: [],
  tagsCopyright: [],
  tagsGeneral: [],
  featured: [],
  uploadAs: "",
};

export default function Upload() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { startUpload } = useUploads();
  const fileRef = useRef(null);

  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draft, setDraft] = useState(blankDraft);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [err, setErr] = useState("");
  const dragIdx = useRef(null);

  // Load draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setDraft({ ...blankDraft, ...JSON.parse(raw) });
    } catch {}
    setDraftLoaded(true);
  }, []);

  // Save draft on change (after initial load)
  useEffect(() => {
    if (!draftLoaded) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch {}
  }, [draft, draftLoaded]);

  const update = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const clearDraft = () => { setDraft(blankDraft); setFiles([]); setPreviews([]); localStorage.removeItem(DRAFT_KEY); };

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
    if (draft.mode === "single") { setFiles([arr[0]]); setPreviews([URL.createObjectURL(arr[0])]); }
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

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (files.length === 0) return setErr("Pick at least one file");
    if (!draft.title.trim() && draft.mode !== "batch") return setErr("Title is required");
    if (draft.mode === "comic" && files.length < 2) return setErr("Comics need 2+ pages");

    const payloadBase = {
      title: draft.title,
      description: draft.desc,
      tags_artist: draft.tagsArtist,
      tags_copyright: draft.tagsCopyright,
      tags_general: draft.tagsGeneral,
      featured_usernames: draft.featured,
      upload_as_username: isDev && draft.uploadAs ? draft.uploadAs : undefined,
    };

    // Fire and forget — upload continues in background context
    startUpload({
      files: [...files],
      mode: draft.mode,
      payloadBase,
      onComplete: () => {},
    });

    // Clear the draft + form immediately; user can do something else now
    clearDraft();
    // Navigate away so user can browse while it finishes
    navigate("/");
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 fade-up" data-testid="upload-page">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <div>
          <p className="label">New entry</p>
          <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2">Upload to the archive</h1>
        </div>
        <button type="button" onClick={clearDraft} className="btn ghost !text-[10px]" data-testid="upload-clear-draft" title="Discard saved draft">
          <Trash2 size={11}/>Discard draft
        </button>
      </div>
      <p className="text-[10px] mono text-[color:var(--text-muted)] mb-8 flex items-center gap-2">
        <Save size={11}/>Draft auto-saves as you type · leave and come back anytime
      </p>

      <div className="auto-grid mb-8" data-testid="upload-mode-selector">
        {MODES.map((m) => {
          const Icon = m.icon; const active = draft.mode === m.id;
          return (
            <button key={m.id} type="button" onClick={() => { update({ mode: m.id }); setFiles([]); setPreviews([]); }}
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
          {(draft.mode === "single" && files.length === 0) || draft.mode !== "single" ? (
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files); }}
              className="border-2 border-dashed border-white/15 hover:border-white/30 p-10 flex flex-col items-center justify-center text-center cursor-pointer min-h-[200px]"
              data-testid="upload-dropzone"
            >
              <UploadCloud size={36} className="text-[color:var(--text-muted)] mb-3" />
              <p className="heading text-lg mb-1">
                {draft.mode === "single" ? "Drop file here" : draft.mode === "comic" ? "Drop comic pages here (in order)" : "Drop multiple files here"}
              </p>
              <p className="text-[10px] text-[color:var(--text-muted)] mono">
                {draft.mode === "single" ? "image or video" : "select multiple · drag to reorder"}
              </p>
              <input ref={fileRef} type="file" accept={draft.mode === "single" ? "image/*,video/*" : "image/*"} multiple={draft.mode !== "single"} hidden onChange={(e) => onPick(e.target.files)} data-testid="upload-file-input" />
            </div>
          ) : null}

          {files.length > 0 && draft.mode === "single" && (
            <div className="border border-white/10 p-3" data-testid="upload-preview-single">
              {files[0].type.startsWith("video") ? (
                <video src={previews[0]} className="max-h-[400px] max-w-full mx-auto" controls />
              ) : (
                <img src={previews[0]} alt="preview" className="max-h-[400px] max-w-full mx-auto object-contain" />
              )}
              <button type="button" onClick={() => { setFiles([]); setPreviews([]); }} className="btn ghost mt-3 !text-[10px]" data-testid="upload-clear"><X size={12}/> Clear</button>
            </div>
          )}
          {files.length > 0 && draft.mode !== "single" && (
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
                    {draft.mode === "comic" && <span className="absolute top-1 left-1 bg-black/70 backdrop-blur text-[10px] mono px-1.5 py-0.5">{i + 1}</span>}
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
              <label className="label flex items-center"><UserCog size={12} className="mr-3 text-[color:var(--accent)]"/>Upload as (dev simulator)</label>
              <input className="input text-sm" value={draft.uploadAs} onChange={(e) => update({ uploadAs: e.target.value })} placeholder="@username — leave blank to upload as yourself" data-testid="upload-as-input" />
              <p className="text-[10px] mono text-[color:var(--text-muted)] mt-2">User must already exist. Their name will be the credited uploader.</p>
            </div>
          )}

          <div>
            <label className="label">{draft.mode === "batch" ? "Title prefix (optional)" : "Title"}</label>
            <input className="input" value={draft.title} onChange={(e) => update({ title: e.target.value })} required={draft.mode !== "batch"} data-testid="upload-title" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[80px]" value={draft.desc} onChange={(e) => update({ desc: e.target.value })} data-testid="upload-description" />
          </div>

          <FeaturedUserPicker value={draft.featured} onChange={(v) => update({ featured: v })} />

          <div className="border-t border-white/10 pt-4 space-y-4">
            <p className="label !text-[color:var(--text-muted)]">Tags · grouped</p>
            <CategoryTagInput label="Artist" color={TAG_COLORS.artist} value={draft.tagsArtist} onChange={(v) => update({ tagsArtist: v })} placeholder="e.g. studio_name" />
            <CategoryTagInput label="Copyright" color={TAG_COLORS.copyright} value={draft.tagsCopyright} onChange={(v) => update({ tagsCopyright: v })} placeholder="e.g. franchise_name" />
            <CategoryTagInput label="General" color={TAG_COLORS.general} value={draft.tagsGeneral} onChange={(v) => update({ tagsGeneral: v })} placeholder="anything else" />
          </div>

          {err && <p className="text-xs text-red-400 mono" data-testid="upload-error">{err}</p>}

          <button type="submit" className="btn primary w-full justify-center" data-testid="upload-submit">
            {draft.mode === "batch" ? `Submit ${files.length || ""} for review` : draft.mode === "comic" ? `Publish comic (${files.length || 0} pages)` : "Submit for review"}
          </button>
          <p className="text-[10px] mono text-[color:var(--text-muted)] text-center">
            Upload continues in background — you can keep browsing.
          </p>
        </div>
      </form>
    </div>
  );
}
