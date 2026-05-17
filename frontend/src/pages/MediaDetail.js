import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import VideoPlayer from "@/components/VideoPlayer";
import ComicReader from "@/components/ComicReader";
import FilterPanel, { DEFAULT_FILTERS, buildFilterString } from "@/components/FilterPanel";
import TagChip from "@/components/TagChip";
import { Heart, Star, Download, FolderPlus, Trash2, Edit3, Save, X } from "lucide-react";

export default function MediaDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [m, setM] = useState(null);
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState("");
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
  const [folders, setFolders] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", description: "", tags: "" });
  const [rating, setRating] = useState(0);

  useEffect(() => {
    (async () => {
      const { data } = await api.get(`/media/${id}`);
      setM(data);
      const { data: cs } = await api.get("/comments", { params: { media_id: id } });
      setComments(cs);
    })();
  }, [id]);

  useEffect(() => {
    if (user) api.get("/folders").then(r => setFolders(r.data));
  }, [user]);

  if (!m) return <div className="p-10 text-[color:var(--text-muted)] mono" data-testid="media-loading">loading…</div>;

  const filterStr = buildFilterString(filters);
  const isOwner = user && (user.id === m.owner_id || user.role === "dev");
  const avgRating = m.rating_count ? (m.rating_sum / m.rating_count).toFixed(1) : "—";

  const like = async () => {
    if (!user) return;
    await api.post(`/media/${id}/like`);
    const { data } = await api.get(`/media/${id}`);
    setM(data);
  };

  const rate = async (r) => {
    if (!user) return;
    setRating(r);
    const { data } = await api.post(`/media/${id}/rate`, { rating: r });
    setM(data);
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    const { data } = await api.post("/comments", { media_id: id, content });
    setComments([data, ...comments]);
    setContent("");
  };

  const deleteComment = async (cid) => {
    await api.delete(`/comments/${cid}`);
    setComments(comments.filter(c => c.id !== cid));
  };

  const addToFolder = async (fid) => {
    await api.post(`/folders/${fid}/items`, { media_id: id });
    setShowAdd(false);
  };

  const startEdit = () => {
    setEditing(true);
    setEditForm({ title: m.title, description: m.description, tags: (m.tags || []).join(" ") });
  };

  const saveEdit = async () => {
    const { data } = await api.patch(`/media/${id}`, {
      title: editForm.title, description: editForm.description,
      tags: editForm.tags.split(/\s+/).filter(Boolean),
    });
    setM(data); setEditing(false);
  };

  const remove = async () => {
    if (!window.confirm("Delete this media?")) return;
    await api.delete(`/media/${id}`);
    window.location.href = "/";
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8 fade-up" data-testid="media-detail-page">
      <Link to="/" className="text-xs mono text-[color:var(--text-muted)] hover:text-white" data-testid="media-back">← back</Link>
      <div className="grid lg:grid-cols-12 gap-8 mt-4">
        <main className="lg:col-span-8">
          {m.status === "pending" && (
            <div className="border border-yellow-500/30 bg-yellow-500/5 p-3 mb-4 text-xs mono text-yellow-300" data-testid="media-pending-banner">
              This entry is awaiting review.
            </div>
          )}
          <div className="bg-black border border-white/10" data-testid="media-viewer">
            {m.media_type === "video" ? (
              <VideoPlayer src={m.media_url} filterString={filterStr} />
            ) : m.media_type === "comic" && m.pages?.length ? (
              <ComicReader pages={m.pages} filterString={filterStr} />
            ) : (
              <img src={fileUrl(m.media_url)} alt={m.title} style={{ filter: filterStr }} className="w-full block" data-testid="media-image" />
            )}
          </div>

          <div className="mt-6 flex items-start justify-between gap-4">
            <div className="flex-1">
              {editing ? (
                <input className="input heading text-2xl mb-3" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} data-testid="media-edit-title" />
              ) : (
                <h1 className="heading text-3xl md:text-4xl" data-testid="media-title">{m.title}</h1>
              )}
              <Link to={`/u/${m.owner_username}`} className="text-sm text-[color:var(--text-muted)] hover:text-white mono mt-1 inline-block" data-testid="media-owner">@{m.owner_username}</Link>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={like} className="btn ghost" disabled={!user} data-testid="media-like-btn">
                <Heart size={14}/> {m.likes || 0}
              </button>
              {user && (
                <button onClick={() => setShowAdd(s => !s)} className="btn ghost" data-testid="media-add-folder-btn">
                  <FolderPlus size={14}/>
                </button>
              )}
              {isOwner && !editing && (
                <button onClick={startEdit} className="btn ghost" data-testid="media-edit-btn"><Edit3 size={14}/></button>
              )}
              {isOwner && editing && (
                <button onClick={saveEdit} className="btn primary !text-xs" data-testid="media-save-btn"><Save size={14}/>Save</button>
              )}
              {isOwner && editing && (
                <button onClick={() => setEditing(false)} className="btn ghost" data-testid="media-cancel-edit"><X size={14}/></button>
              )}
              {isOwner && (
                <button onClick={remove} className="btn danger" data-testid="media-delete-btn"><Trash2 size={14}/></button>
              )}
            </div>
          </div>

          {showAdd && (
            <div className="mt-4 glass border border-white/10 p-4" data-testid="media-folder-picker">
              <p className="label mb-3">Add to folder</p>
              {folders.length === 0 ? (
                <p className="text-xs text-[color:var(--text-muted)]">No folders yet. <Link to="/folders" className="underline">Create one</Link>.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {folders.map(f => (
                    <button key={f.id} onClick={() => addToFolder(f.id)} className="tag-chip" data-testid={`media-folder-add-${f.id}`}>
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {editing ? (
            <textarea className="input mt-4 min-h-[80px]" value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} data-testid="media-edit-description" />
          ) : (
            m.description && <p className="mt-4 text-[color:var(--text-muted)] leading-relaxed" data-testid="media-description">{m.description}</p>
          )}
          {editing ? (
            <input className="input mt-3 mono text-xs" value={editForm.tags} onChange={e => setEditForm({...editForm, tags: e.target.value})} placeholder="tag1 tag2 tag3" data-testid="media-edit-tags" />
          ) : (
            <div className="flex flex-wrap gap-1.5 mt-4" data-testid="media-tags">
              {(m.tags || []).map(t => (
                <Link key={t} to={`/search?q=${encodeURIComponent(t)}`}><TagChip tag={t} /></Link>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center gap-6 border-t border-white/10 pt-4">
            <div className="flex items-center gap-1" data-testid="media-rating-stars">
              {[1,2,3,4,5].map(r => (
                <button key={r} onClick={() => rate(r)} disabled={!user} className="text-[color:var(--accent)] disabled:opacity-30" data-testid={`media-rate-${r}`}>
                  <Star size={18} fill={r <= (rating || Math.round(m.rating_sum / Math.max(m.rating_count,1))) ? "currentColor" : "none"} />
                </button>
              ))}
              <span className="text-xs mono ml-2 text-[color:var(--text-muted)]">{avgRating} ({m.rating_count || 0})</span>
            </div>
            <a href={fileUrl(m.media_url)} download className="btn ghost ml-auto" data-testid="media-download-btn">
              <Download size={14}/>Download
            </a>
          </div>

          {/* Comments */}
          <section className="mt-12" data-testid="comments-section">
            <h2 className="heading text-2xl mb-4">Comments <span className="text-xs mono text-[color:var(--text-muted)] ml-2">{comments.length}</span></h2>
            {user ? (
              <form onSubmit={submitComment} className="flex gap-2 mb-6" data-testid="comment-form">
                <input className="input flex-1" value={content} onChange={e => setContent(e.target.value)} placeholder="Add a comment…" data-testid="comment-input" />
                <button className="btn primary" data-testid="comment-submit">Post</button>
              </form>
            ) : (
              <p className="text-xs text-[color:var(--text-muted)] mb-6"><Link to="/auth" className="underline">Sign in</Link> to comment.</p>
            )}
            <div className="space-y-4">
              {comments.map(c => (
                <div key={c.id} className="border border-white/10 p-4" data-testid={`comment-${c.id}`}>
                  <div className="flex items-center justify-between mb-1">
                    <Link to={`/u/${c.username}`} className="text-sm text-white hover:text-[color:var(--accent)]">@{c.username}</Link>
                    {user && (c.user_id === user.id || user.role === "dev") && (
                      <button onClick={() => deleteComment(c.id)} className="text-xs text-red-400 hover:underline" data-testid={`comment-delete-${c.id}`}>delete</button>
                    )}
                  </div>
                  <p className="text-sm text-[color:var(--text-muted)]">{c.content}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <aside className="lg:col-span-4">
          <FilterPanel filters={filters} setFilters={setFilters} />
        </aside>
      </div>
    </div>
  );
}
