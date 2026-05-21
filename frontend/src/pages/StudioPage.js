import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import MediaCard from "@/components/MediaCard";
import { Building2, Edit3, Save } from "lucide-react";

export default function StudioPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [studio, setStudio] = useState(null);
  const [media, setMedia] = useState([]);
  const [sort, setSort] = useState("recent");
  const [section, setSection] = useState("all");
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ name: "", description: "", banner_url: "", avatar_url: "" });

  const load = async () => {
    try {
      const { data } = await api.get(`/studios/${slug}`);
      setStudio(data);
      setEdit({
        name: data.name || "",
        description: data.description || "",
        banner_url: data.banner_url || "",
        avatar_url: data.avatar_url || "",
      });
    } catch (e) {
      setStudio({ slug, name: slug.replace(/_/g, " "), description: "", media_count: 0 });
    }
    const params = { q: slug, sort };
    if (section !== "all") params.media_type = section;
    const { data: m } = await api.get("/media", { params });
    setMedia(m.items || []);
  };
  useEffect(() => { load(); }, [slug, sort, section]);

  if (!studio) return <div className="p-10 mono text-[color:var(--text-muted)]" data-testid="studio-loading">loading…</div>;

  const canEdit = user?.role === "dev";

  const save = async () => {
    await api.post("/admin/studios", { slug, ...edit });
    setEditing(false);
    load();
  };

  return (
    <div className="fade-up" data-testid="studio-page">
      <div className="relative h-48 md:h-64 bg-[color:var(--surface)] overflow-hidden">
        {(editing ? edit.banner_url : studio.banner_url) && (
          <img src={editing ? edit.banner_url : studio.banner_url} alt="" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--bg)] via-transparent to-transparent" />
      </div>

      <div className="max-w-[1600px] mx-auto px-6 -mt-12 relative z-10">
        <div className="flex items-end gap-5 pb-8 border-b border-white/10 flex-wrap">
          <div className="w-24 h-24 md:w-32 md:h-32 bg-[color:var(--surface)] border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
            {(editing ? edit.avatar_url : studio.avatar_url) ? (
              <img src={editing ? edit.avatar_url : studio.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <Building2 size={32} className="text-[color:var(--text-muted)]" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="label flex items-center gap-2"><Building2 size={11}/>Studio</p>
            {editing ? (
              <input className="input heading text-3xl my-2" value={edit.name} onChange={(e) => setEdit({...edit, name: e.target.value})} />
            ) : (
              <h1 className="heading text-4xl md:text-5xl tracking-tighter font-light mt-1" data-testid="studio-name">{studio.name}</h1>
            )}
            <p className="mono text-xs text-[color:var(--text-muted)] mt-1">{studio.media_count || 0} works</p>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              {editing ? (
                <>
                  <button onClick={save} className="btn primary" data-testid="studio-save"><Save size={14}/>Save</button>
                  <button onClick={() => setEditing(false)} className="btn ghost">Cancel</button>
                </>
              ) : (
                <button onClick={() => setEditing(true)} className="btn" data-testid="studio-edit"><Edit3 size={14}/>Edit studio</button>
              )}
            </div>
          )}
        </div>

        {editing ? (
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            <div>
              <label className="label">Banner URL</label>
              <input className="input text-sm" value={edit.banner_url} onChange={(e) => setEdit({...edit, banner_url: e.target.value})} placeholder="/api/files/..." />
            </div>
            <div>
              <label className="label">Avatar URL</label>
              <input className="input text-sm" value={edit.avatar_url} onChange={(e) => setEdit({...edit, avatar_url: e.target.value})} placeholder="/api/files/..." />
            </div>
            <div className="md:col-span-2">
              <label className="label">Description</label>
              <textarea className="input min-h-[120px]" value={edit.description} onChange={(e) => setEdit({...edit, description: e.target.value})} placeholder="What the studio does, who runs it, channels & links…" />
            </div>
          </div>
        ) : studio.description && (
          <p className="mt-6 max-w-3xl text-[color:var(--text-muted)] leading-relaxed whitespace-pre-line" data-testid="studio-description">{studio.description}</p>
        )}

        <div className="flex items-center gap-6 mt-10 mb-6 flex-wrap">
          <h2 className="heading text-2xl">Works</h2>
          <div className="flex gap-1 ml-auto flex-wrap">
            {[["all","All"],["image","Images"],["video","Videos"],["comic","Comics"]].map(([v,l]) => (
              <button key={v} onClick={() => setSection(v)} className={`tag-chip ${section===v?'active':''}`} data-testid={`studio-section-${v}`}>{l}</button>
            ))}
          </div>
          <select className="input !py-2 !text-xs !w-auto" value={sort} onChange={(e) => setSort(e.target.value)} data-testid="studio-sort">
            <option value="recent">Recent</option>
            <option value="oldest">Oldest</option>
            <option value="views">Most viewed</option>
            <option value="top">Most liked</option>
          </select>
        </div>

        {media.length === 0 ? (
          <p className="text-[color:var(--text-muted)] text-sm pb-20" data-testid="studio-empty">Nothing here yet.</p>
        ) : (
          <div className="masonry stagger pb-20" data-testid="studio-media-grid">
            {media.map((m) => <MediaCard key={m.id} m={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}
