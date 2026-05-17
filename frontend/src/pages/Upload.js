import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { UploadCloud, Image as ImageIcon, Video as VideoIcon, X } from "lucide-react";

export default function Upload() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [type, setType] = useState("image");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState([]);
  const [phase, setPhase] = useState("idle"); // idle | uploading | reviewing | done
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState("");

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center fade-up" data-testid="upload-signin-required">
        <h1 className="heading text-3xl mb-4">Sign in to upload</h1>
        <a href="/auth" className="btn primary" data-testid="upload-signin-cta">Sign in</a>
      </div>
    );
  }

  const onPick = (f) => {
    if (!f) return;
    setFile(f);
    setType(f.type.startsWith("video") ? "video" : "image");
    setPreview(URL.createObjectURL(f));
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, "_");
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput("");
  };

  const removeTag = (t) => setTags(tags.filter(x => x !== t));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!file) { setErr("Pick a file first"); return; }
    if (!title.trim()) { setErr("Title is required"); return; }
    try {
      setPhase("uploading"); setProgress(0);
      const fd = new FormData();
      fd.append("file", file);
      const up = await api.post("/uploads/file", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => setProgress(Math.round((e.loaded * 80) / (e.total || 1))),
      });
      setProgress(85);
      setPhase("reviewing");
      const { data: media } = await api.post("/media", {
        title, description: desc, tags,
        media_type: type,
        media_url: up.data.url,
        thumbnail_url: up.data.url,
      });
      setProgress(95);
      // Wait for backend to finish review
      let tries = 0;
      while (tries < 30) {
        await new Promise(r => setTimeout(r, 700));
        const { data: m } = await api.get(`/media/${media.id}`);
        if (m.status === "published") break;
        tries++;
      }
      setProgress(100);
      setPhase("done");
      setTimeout(() => navigate(`/m/${media.id}`), 800);
    } catch (e) {
      const d = e?.response?.data?.detail;
      setErr(typeof d === "string" ? d : "Upload failed");
      setPhase("idle");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 fade-up" data-testid="upload-page">
      <p className="label">New entry</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2 mb-10">Upload to the archive</h1>

      <form onSubmit={submit} className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files[0]); }}
            className="border-2 border-dashed border-white/15 hover:border-white/30 p-12 flex flex-col items-center justify-center text-center cursor-pointer min-h-[360px]"
            data-testid="upload-dropzone"
          >
            {preview ? (
              type === "video" ? (
                <video src={preview} className="max-h-[400px] max-w-full" controls />
              ) : (
                <img src={preview} alt="preview" className="max-h-[400px] max-w-full object-contain" />
              )
            ) : (
              <>
                <UploadCloud size={42} className="text-[color:var(--text-muted)] mb-3" />
                <p className="heading text-xl mb-1">Drop file here</p>
                <p className="text-xs text-[color:var(--text-muted)] mono">images · videos · drag or click</p>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={(e) => onPick(e.target.files[0])} data-testid="upload-file-input" />
          </div>
          {file && (
            <button type="button" onClick={() => { setFile(null); setPreview(null); }} className="btn ghost mt-3 !text-[10px]" data-testid="upload-clear">
              <X size={12}/> Clear
            </button>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div>
            <label className="label">Type</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setType("image")} className={`btn !text-xs flex-1 justify-center ${type==='image'?'primary':''}`} data-testid="upload-type-image"><ImageIcon size={14}/>Image</button>
              <button type="button" onClick={() => setType("video")} className={`btn !text-xs flex-1 justify-center ${type==='video'?'primary':''}`} data-testid="upload-type-video"><VideoIcon size={14}/>Video</button>
            </div>
          </div>
          <div>
            <label className="label">Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} required data-testid="upload-title" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[100px]" value={desc} onChange={e => setDesc(e.target.value)} data-testid="upload-description" />
          </div>
          <div>
            <label className="label">Tags</label>
            <div className="flex gap-2">
              <input
                className="input flex-1" value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                placeholder="press enter to add"
                data-testid="upload-tag-input"
              />
              <button type="button" onClick={addTag} className="btn" data-testid="upload-tag-add">Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3" data-testid="upload-tag-list">
              {tags.map(t => (
                <span key={t} className="tag-chip">
                  {t}
                  <button type="button" onClick={() => removeTag(t)} className="ml-2 opacity-60 hover:opacity-100" data-testid={`upload-tag-remove-${t}`}>×</button>
                </span>
              ))}
            </div>
          </div>

          {err && <p className="text-xs text-red-400 mono" data-testid="upload-error">{err}</p>}

          {phase !== "idle" && (
            <div className="border border-white/10 p-4 space-y-2" data-testid="upload-progress-panel">
              <p className="label !mb-1" data-testid="upload-phase">
                {phase === "uploading" && "Uploading file…"}
                {phase === "reviewing" && "Awaiting review…"}
                {phase === "done" && "Approved · publishing"}
              </p>
              <div className="h-1 bg-white/10 overflow-hidden">
                <div className="h-full bg-[color:var(--accent)] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[10px] mono text-[color:var(--text-muted)]">{progress}%</p>
            </div>
          )}

          <button type="submit" disabled={phase !== "idle"} className="btn primary w-full justify-center" data-testid="upload-submit">
            {phase === "idle" ? "Submit for review" : "Processing…"}
          </button>
        </div>
      </form>
    </div>
  );
}
