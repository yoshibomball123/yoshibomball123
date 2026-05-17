import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Check, Users, Image as ImageIcon, FolderOpen, MessageSquare, Hash } from "lucide-react";

export default function Admin() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);

  const load = async () => {
    const [s, u, p] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/admin/users"),
      api.get("/admin/pending"),
    ]);
    setStats(s.data);
    setUsers(u.data);
    setPending(p.data);
  };

  useEffect(() => { if (user?.role === "dev") load(); }, [user]);

  if (!user || user.role !== "dev") {
    return <div className="max-w-xl mx-auto py-20 text-center fade-up" data-testid="admin-no-access">
      <h1 className="heading text-3xl">Dev access required</h1>
      <p className="text-sm text-[color:var(--text-muted)] mt-2">Sign in with the dev account.</p>
    </div>;
  }

  const approve = async (mid) => {
    await api.post(`/admin/media/${mid}/approve`);
    load();
  };

  const promote = async (uid, role) => {
    await api.patch(`/admin/users/${uid}`, { role });
    load();
  };

  const STATS = [
    { k: "users", icon: Users, l: "Users" },
    { k: "media", icon: ImageIcon, l: "Media" },
    { k: "pending_media", icon: Shield, l: "Pending" },
    { k: "folders", icon: FolderOpen, l: "Folders" },
    { k: "comments", icon: MessageSquare, l: "Comments" },
    { k: "tags", icon: Hash, l: "Tags" },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="admin-page">
      <p className="label text-[color:var(--accent)]">DEV CONTROL ROOM</p>
      <h1 className="heading text-5xl tracking-tighter font-light mt-2 mb-10">Atelier · ops</h1>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-12" data-testid="admin-stats">
          {STATS.map(({ k, icon: Icon, l }) => (
            <div key={k} className="border border-white/10 p-5" data-testid={`admin-stat-${k}`}>
              <Icon size={14} className="text-[color:var(--accent)] mb-3" />
              <p className="heading text-3xl">{stats[k]}</p>
              <p className="label mt-2">{l}</p>
            </div>
          ))}
        </div>
      )}

      <section className="mb-12" data-testid="admin-pending-section">
        <h2 className="heading text-2xl mb-4">Pending review <span className="mono text-xs text-[color:var(--text-muted)] ml-2">{pending.length}</span></h2>
        {pending.length === 0 ? (
          <p className="text-sm text-[color:var(--text-muted)]" data-testid="admin-pending-empty">Nothing in queue.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {pending.map(m => (
              <div key={m.id} className="border border-yellow-500/30 bg-yellow-500/5" data-testid={`admin-pending-${m.id}`}>
                <Link to={`/m/${m.id}`}>
                  <img src={fileUrl(m.thumbnail_url || m.media_url)} alt={m.title} className="aspect-video w-full object-cover" />
                </Link>
                <div className="p-3">
                  <p className="text-sm truncate">{m.title}</p>
                  <p className="mono text-[10px] text-[color:var(--text-muted)] mb-2">@{m.owner_username}</p>
                  <button onClick={() => approve(m.id)} className="btn primary !text-[10px] w-full justify-center" data-testid={`admin-approve-${m.id}`}>
                    <Check size={12}/>Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section data-testid="admin-users-section">
        <h2 className="heading text-2xl mb-4">Users</h2>
        <div className="border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left">
                <th className="label p-3">Username</th>
                <th className="label p-3">Email</th>
                <th className="label p-3">Role</th>
                <th className="label p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-white/5 last:border-0" data-testid={`admin-user-${u.id}`}>
                  <td className="p-3">@{u.username}</td>
                  <td className="p-3 text-[color:var(--text-muted)] mono text-xs">{u.email}</td>
                  <td className="p-3">
                    <span className={`tag-chip ${u.role === 'dev' ? 'active' : ''}`}>{u.role}</span>
                  </td>
                  <td className="p-3 text-right">
                    {u.id !== user.id && (
                      u.role === 'dev' ? (
                        <button onClick={() => promote(u.id, 'user')} className="btn ghost !text-[10px]" data-testid={`admin-demote-${u.id}`}>Demote</button>
                      ) : (
                        <button onClick={() => promote(u.id, 'dev')} className="btn !text-[10px]" data-testid={`admin-promote-${u.id}`}>Make dev</button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
