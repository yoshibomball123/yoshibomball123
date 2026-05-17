import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Check, Users, Image as ImageIcon, FolderOpen, MessageSquare, Hash, X as XIcon, Zap, UserPlus, Trash2 } from "lucide-react";

export default function Admin() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);
  const [apps, setApps] = useState([]);
  const [promoteName, setPromoteName] = useState("");
  const [promoteMsg, setPromoteMsg] = useState("");
  const [createForm, setCreateForm] = useState({ username: "", display_name: "", email: "", role: "creator", password: "demo12345" });
  const [createMsg, setCreateMsg] = useState("");

  const load = async () => {
    const [s, u, p, a] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/admin/users"),
      api.get("/admin/pending"),
      api.get("/admin/applications"),
    ]);
    setStats(s.data);
    setUsers(u.data);
    setPending(p.data);
    setApps(a.data);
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

  const approveApp = async (aid) => {
    await api.post(`/admin/applications/${aid}/approve`);
    load();
  };
  const denyApp = async (aid) => {
    await api.post(`/admin/applications/${aid}/deny`);
    load();
  };
  const promote = async (uid, role) => {
    await api.patch(`/admin/users/${uid}`, { role });
    load();
  };
  const promoteByName = async (e) => {
    e.preventDefault();
    setPromoteMsg("");
    try {
      const { data } = await api.post("/admin/promote", { username: promoteName, role: "creator" });
      setPromoteMsg(`@${data.username} is now ${data.role}.`);
      setPromoteName("");
      load();
    } catch (e) {
      setPromoteMsg(e?.response?.data?.detail || "Failed");
    }
  };

  const createAccount = async (e) => {
    e.preventDefault();
    setCreateMsg("");
    try {
      const { data } = await api.post("/admin/users", createForm);
      setCreateMsg(`Created @${data.username} (${data.role}). Password: ${createForm.password}`);
      setCreateForm({ username: "", display_name: "", email: "", role: "creator", password: "demo12345" });
      load();
    } catch (e) {
      setCreateMsg(e?.response?.data?.detail || "Failed");
    }
  };

  const deleteAccount = async (uid, username) => {
    if (!window.confirm(`Delete account @${username}? This removes the user — their media stays attributed by username.`)) return;
    try {
      await api.delete(`/admin/users/${uid}`);
      load();
    } catch (e) {
      alert(e?.response?.data?.detail || "Failed");
    }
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
        <div className="auto-grid-sm mb-12" data-testid="admin-stats">
          {STATS.map(({ k, icon: Icon, l }) => (
            <div key={k} className="border border-white/10 p-5" data-testid={`admin-stat-${k}`}>
              <Icon size={14} className="text-[color:var(--accent)] mb-3" />
              <p className="heading text-3xl">{stats[k]}</p>
              <p className="label mt-2">{l}</p>
            </div>
          ))}
        </div>
      )}

      <section className="mb-12" data-testid="admin-create-account">
        <h2 className="heading text-2xl mb-4">Create account</h2>
        <form onSubmit={createAccount} className="border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5 p-4 grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
          <div className="md:col-span-3">
            <label className="label">Username *</label>
            <input className="input text-sm" required value={createForm.username} onChange={(e) => setCreateForm({...createForm, username: e.target.value})} placeholder="lowercase_handle" data-testid="admin-create-username" />
          </div>
          <div className="md:col-span-3">
            <label className="label">Display name</label>
            <input className="input text-sm" value={createForm.display_name} onChange={(e) => setCreateForm({...createForm, display_name: e.target.value})} placeholder="Public name" data-testid="admin-create-display-name" />
          </div>
          <div className="md:col-span-3">
            <label className="label">Email <span className="text-[color:var(--text-muted)] normal-case tracking-normal">(optional)</span></label>
            <input className="input text-sm" type="email" value={createForm.email} onChange={(e) => setCreateForm({...createForm, email: e.target.value})} placeholder="auto-generated if blank" data-testid="admin-create-email" />
          </div>
          <div className="md:col-span-1">
            <label className="label">Role</label>
            <select className="input text-sm" value={createForm.role} onChange={(e) => setCreateForm({...createForm, role: e.target.value})} data-testid="admin-create-role">
              <option value="user">Member</option>
              <option value="creator">Creator</option>
              <option value="dev">Dev</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="label">Password</label>
            <input className="input text-sm" value={createForm.password} onChange={(e) => setCreateForm({...createForm, password: e.target.value})} data-testid="admin-create-password" />
          </div>
          <button className="btn primary !text-xs md:col-span-1 justify-center" data-testid="admin-create-btn"><UserPlus size={12}/>Create</button>
          {createMsg && <p className="md:col-span-12 mono text-[10px] text-[color:var(--text-muted)]">{createMsg}</p>}
        </form>
        <p className="text-[10px] mono text-[color:var(--text-muted)] mt-2">
          Username can be used to sign in (no email required). After creating, visit their profile to build the page, then upload content using "Upload as @handle".
        </p>
      </section>

      <section className="mb-12" data-testid="admin-quick-promote">
        <h2 className="heading text-2xl mb-4">Quick promote</h2>
        <form onSubmit={promoteByName} className="flex flex-wrap gap-2 items-center border border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5 p-4">
          <Zap size={14} className="text-[color:var(--accent)]" />
          <input className="input flex-1 min-w-[200px] text-sm" placeholder="@username to promote to creator" value={promoteName} onChange={(e) => setPromoteName(e.target.value)} data-testid="admin-promote-input" />
          <button className="btn primary !text-xs" data-testid="admin-promote-btn">Make creator</button>
          {promoteMsg && <p className="text-xs mono text-[color:var(--text-muted)] w-full">{promoteMsg}</p>}
        </form>
      </section>

      <section className="mb-12" data-testid="admin-applications-section">
        <h2 className="heading text-2xl mb-4">Creator applications <span className="mono text-xs text-[color:var(--text-muted)] ml-2">{apps.filter(a => a.status === "pending").length} pending</span></h2>
        {apps.length === 0 ? (
          <p className="text-sm text-[color:var(--text-muted)]" data-testid="admin-apps-empty">No applications.</p>
        ) : (
          <div className="space-y-2">
            {apps.map((a) => (
              <div key={a.id} className="border border-white/10 p-4 flex items-start gap-4 flex-wrap" data-testid={`admin-app-${a.id}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-white">@{a.username}</p>
                    <span className={`tag-chip ${a.status === 'pending' ? '' : a.status === 'approved' ? 'active' : ''}`}>{a.status}</span>
                  </div>
                  <p className="mono text-[10px] text-[color:var(--text-muted)] mt-1">{new Date(a.created_at).toLocaleString()}</p>
                  {a.reason && <p className="text-sm text-[color:var(--text-muted)] mt-2">{a.reason}</p>}
                  {a.portfolio_url && <a href={a.portfolio_url} target="_blank" rel="noreferrer" className="text-xs underline mono text-[color:var(--accent)]">{a.portfolio_url}</a>}
                </div>
                {a.status === "pending" && (
                  <div className="flex gap-2">
                    <button onClick={() => approveApp(a.id)} className="btn primary !text-xs" data-testid={`admin-app-approve-${a.id}`}><Check size={12}/>Approve</button>
                    <button onClick={() => denyApp(a.id)} className="btn danger !text-xs" data-testid={`admin-app-deny-${a.id}`}><XIcon size={12}/>Deny</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-12" data-testid="admin-pending-section">
        <h2 className="heading text-2xl mb-4">Pending review <span className="mono text-xs text-[color:var(--text-muted)] ml-2">{pending.length}</span></h2>
        {pending.length === 0 ? (
          <p className="text-sm text-[color:var(--text-muted)]" data-testid="admin-pending-empty">Nothing in queue.</p>
        ) : (
          <div className="auto-grid">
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
                      <div className="inline-flex gap-1">
                        {u.role === 'dev' ? (
                          <button onClick={() => promote(u.id, 'user')} className="btn ghost !text-[10px]" data-testid={`admin-demote-${u.id}`}>Demote</button>
                        ) : u.role === 'creator' ? (
                          <button onClick={() => promote(u.id, 'user')} className="btn ghost !text-[10px]" data-testid={`admin-unpromote-${u.id}`}>Make member</button>
                        ) : (
                          <button onClick={() => promote(u.id, 'creator')} className="btn !text-[10px]" data-testid={`admin-promote-${u.id}`}>Make creator</button>
                        )}
                        <button onClick={() => deleteAccount(u.id, u.username)} className="btn danger !text-[10px]" data-testid={`admin-delete-user-${u.id}`}><Trash2 size={11}/></button>
                      </div>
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
