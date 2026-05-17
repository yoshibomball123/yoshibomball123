import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { Save, Trash2, GripVertical } from "lucide-react";

export default function FolderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [folder, setFolder] = useState(null);
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", cover_url: "" });
  const dragIdx = useRef(null);

  const load = async () => {
    const { data } = await api.get(`/folders/${id}`);
    setFolder(data);
    setItems(data.items || []);
    setForm({ name: data.name, cover_url: data.cover_url || "" });
  };
  useEffect(() => { load(); }, [id]);

  if (!folder) return <div className="p-10 mono text-[color:var(--text-muted)]" data-testid="folder-loading">loading…</div>;

  const isOwner = user && (user.id === folder.owner_id || user.role === "dev");

  const onDragStart = (i) => (e) => { dragIdx.current = i; e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (e) => { e.preventDefault(); e.currentTarget.classList.add("drag-over"); };
  const onDragLeave = (e) => { e.currentTarget.classList.remove("drag-over"); };
  const onDrop = (i) => async (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove("drag-over");
    const from = dragIdx.current;
    if (from === null || from === i) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(i, 0, moved);
    setItems(next);
    await api.patch(`/folders/${id}`, { item_order: next.map(x => x.id) });
  };

  const saveMeta = async () => {
    await api.patch(`/folders/${id}`, { name: form.name, cover_url: form.cover_url });
    await load();
    setEditing(false);
  };

  const removeItem = async (mid) => {
    await api.delete(`/folders/${id}/items/${mid}`);
    setItems(items.filter(i => i.id !== mid));
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="folder-detail-page">
      <Link to="/folders" className="mono text-xs text-[color:var(--text-muted)] hover:text-white" data-testid="folder-back">← all folders</Link>
      <header className="mt-4 mb-10 grid lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8">
          {editing ? (
            <>
              <input className="input heading text-3xl my-2" value={form.name} onChange={e => setForm({...form, name: e.target.value})} data-testid="folder-edit-name" />
              <input className="input mt-2" placeholder="Cover URL" value={form.cover_url} onChange={e => setForm({...form, cover_url: e.target.value})} data-testid="folder-edit-cover" />
            </>
          ) : (
            <>
              <p className="label">Collection</p>
              <h1 className="heading text-5xl tracking-tighter font-light mt-2" data-testid="folder-title">{folder.name}</h1>
              <p className="mono text-xs text-[color:var(--text-muted)] mt-3">{items.length} items · drag to reorder</p>
            </>
          )}
        </div>
        {isOwner && (
          <div className="lg:col-span-4 flex justify-end gap-2">
            {editing ? (
              <>
                <button onClick={saveMeta} className="btn primary" data-testid="folder-save"><Save size={14}/>Save</button>
                <button onClick={() => setEditing(false)} className="btn ghost" data-testid="folder-cancel">Cancel</button>
              </>
            ) : (
              <button onClick={() => setEditing(true)} className="btn" data-testid="folder-edit-btn">Edit folder</button>
            )}
          </div>
        )}
      </header>

      {items.length === 0 ? (
        <p className="text-[color:var(--text-muted)] text-sm" data-testid="folder-empty">No items yet. Add items from the media page.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="folder-items-grid">
          {items.map((m, i) => (
            <div
              key={m.id}
              draggable={isOwner}
              onDragStart={onDragStart(i)}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop(i)}
              className="drag-item media-card relative"
              data-testid={`folder-item-${m.id}`}
            >
              <Link to={`/m/${m.id}`} className="block">
                <img src={fileUrl(m.thumbnail_url || m.media_url)} alt={m.title} className="aspect-square w-full object-cover" loading="lazy"/>
                <div className="p-3">
                  <p className="text-sm truncate">{m.title}</p>
                  <p className="mono text-[10px] text-[color:var(--text-muted)]">@{m.owner_username}</p>
                </div>
              </Link>
              {isOwner && (
                <>
                  <span className="absolute top-2 left-2 bg-black/60 backdrop-blur p-1 cursor-grab" data-testid={`folder-item-drag-${m.id}`}><GripVertical size={12}/></span>
                  <button onClick={() => removeItem(m.id)} className="absolute top-2 right-2 bg-black/60 backdrop-blur p-1.5 text-red-400 hover:text-red-300" data-testid={`folder-item-remove-${m.id}`}>
                    <Trash2 size={12}/>
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
