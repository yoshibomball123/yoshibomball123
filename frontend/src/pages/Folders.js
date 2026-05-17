import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { FolderPlus, Trash2 } from "lucide-react";

export default function Folders() {
  const { user } = useAuth();
  const [folders, setFolders] = useState([]);
  const [name, setName] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const load = async () => {
    const { data } = await api.get("/folders");
    setFolders(data);
  };
  useEffect(() => { if (user) load(); }, [user]);

  if (!user) {
    return <div className="max-w-xl mx-auto py-20 text-center"><h1 className="heading text-3xl">Sign in to manage folders</h1></div>;
  }

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post("/folders", { name, cover_url: coverUrl });
    setName(""); setCoverUrl("");
    load();
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this folder?")) return;
    await api.delete(`/folders/${id}`);
    load();
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-12 fade-up" data-testid="folders-page">
      <p className="label">Collections</p>
      <h1 className="heading text-5xl tracking-tighter font-light mt-2 mb-10">Folders</h1>

      <form onSubmit={create} className="grid md:grid-cols-12 gap-3 mb-10 border border-white/10 p-6" data-testid="folder-create-form">
        <input className="input md:col-span-5" placeholder="New folder name" value={name} onChange={e => setName(e.target.value)} data-testid="folder-name-input" />
        <input className="input md:col-span-5" placeholder="Cover image URL (optional)" value={coverUrl} onChange={e => setCoverUrl(e.target.value)} data-testid="folder-cover-input" />
        <button className="btn primary md:col-span-2 justify-center" data-testid="folder-create-btn"><FolderPlus size={14}/>Create</button>
      </form>

      {folders.length === 0 ? (
        <p className="text-[color:var(--text-muted)] text-sm" data-testid="folders-empty">No folders yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger" data-testid="folders-grid">
          {folders.map(f => (
            <div key={f.id} className="media-card p-0 relative" data-testid={`folder-card-${f.id}`}>
              <Link to={`/folder/${f.id}`} className="block">
                <div className="aspect-video bg-[color:var(--surface-hover)] overflow-hidden">
                  {f.cover_url ? (
                    <img src={f.cover_url} alt={f.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center heading text-4xl text-[color:var(--text-muted)]">{f.name[0]}</div>
                  )}
                </div>
                <div className="p-4">
                  <p className="heading text-lg" data-testid={`folder-name-${f.id}`}>{f.name}</p>
                  <p className="mono text-[10px] text-[color:var(--text-muted)] mt-1">{(f.item_ids || []).length} items</p>
                </div>
              </Link>
              <button onClick={() => remove(f.id)} className="absolute top-2 right-2 btn danger !px-2 !py-1.5 opacity-0 group-hover:opacity-100" data-testid={`folder-delete-${f.id}`}>
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
