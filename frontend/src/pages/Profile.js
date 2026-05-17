import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import MediaCard from "@/components/MediaCard";

export default function Profile() {
  const { username } = useParams();
  const { user, refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [media, setMedia] = useState([]);
  const [tab, setTab] = useState("media"); // media | folders
  const [folders, setFolders] = useState([]);
  const [sort, setSort] = useState("recent");
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ display_name: "", bio: "" });

  useEffect(() => {
    (async () => {
      const { data } = await api.get(`/users/${username}`);
      setProfile(data);
      setEdit({ display_name: data.display_name, bio: data.bio || "" });
      const { data: m } = await api.get("/media", { params: { owner: data.id, sort } });
      setMedia(m.items || []);
      const { data: f } = await api.get("/folders", { params: { owner: data.id } });
      setFolders(f);
    })();
  }, [username, sort]);

  if (!profile) return <div className="p-10 text-[color:var(--text-muted)] mono" data-testid="profile-loading">loading…</div>;

  const isMe = user?.id === profile.id;

  const follow = async () => {
    await api.post(`/users/${profile.id}/follow`);
    const { data } = await api.get(`/users/${username}`);
    setProfile(data);
  };

  const saveProfile = async () => {
    await api.patch("/users/me", edit);
    await refresh();
    const { data } = await api.get(`/users/${username}`);
    setProfile(data);
    setEditing(false);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="profile-page">
      <header className="grid lg:grid-cols-12 gap-8 mb-12 pb-12 border-b border-white/10">
        <div className="lg:col-span-3">
          <div className="aspect-square bg-[color:var(--surface)] border border-white/10 flex items-center justify-center" data-testid="profile-avatar">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              <span className="heading text-6xl text-[color:var(--text-muted)]">{profile.username[0]?.toUpperCase()}</span>
            )}
          </div>
        </div>
        <div className="lg:col-span-9">
          <p className="label">{profile.role === "dev" ? "DEV / ADMIN" : "MEMBER"}</p>
          {editing ? (
            <input className="input heading text-4xl !text-4xl my-2" value={edit.display_name} onChange={e => setEdit({...edit, display_name: e.target.value})} data-testid="profile-edit-name" />
          ) : (
            <h1 className="heading text-5xl tracking-tighter font-light mt-1" data-testid="profile-name">{profile.display_name}</h1>
          )}
          <p className="mono text-sm text-[color:var(--text-muted)] mt-1" data-testid="profile-handle">@{profile.username}</p>

          {editing ? (
            <textarea className="input mt-4 min-h-[80px]" value={edit.bio} onChange={e => setEdit({...edit, bio: e.target.value})} placeholder="Bio…" data-testid="profile-edit-bio" />
          ) : (
            profile.bio && <p className="mt-4 max-w-2xl leading-relaxed text-[color:var(--text-muted)]" data-testid="profile-bio">{profile.bio}</p>
          )}

          <div className="flex items-center gap-8 mt-6">
            <div data-testid="profile-stat-media"><span className="heading text-2xl">{profile.media_count}</span><p className="label mt-1">entries</p></div>
            <div data-testid="profile-stat-followers"><span className="heading text-2xl">{profile.followers}</span><p className="label mt-1">followers</p></div>
            <div data-testid="profile-stat-following"><span className="heading text-2xl">{profile.following}</span><p className="label mt-1">following</p></div>
          </div>

          <div className="mt-6 flex gap-2">
            {isMe ? (
              editing ? (
                <>
                  <button onClick={saveProfile} className="btn primary" data-testid="profile-save">Save</button>
                  <button onClick={() => setEditing(false)} className="btn ghost" data-testid="profile-cancel">Cancel</button>
                </>
              ) : (
                <button onClick={() => setEditing(true)} className="btn" data-testid="profile-edit-btn">Edit profile</button>
              )
            ) : user ? (
              <button onClick={follow} className={`btn ${profile.is_following ? '' : 'primary'}`} data-testid="profile-follow-btn">
                {profile.is_following ? "Following" : "Follow"}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="flex items-center gap-6 mb-6">
        <button onClick={() => setTab("media")} className={`label ${tab==='media'?'text-white border-b border-white pb-2':''}`} data-testid="profile-tab-media">Media</button>
        <button onClick={() => setTab("folders")} className={`label ${tab==='folders'?'text-white border-b border-white pb-2':''}`} data-testid="profile-tab-folders">Folders</button>
        {tab === "media" && (
          <div className="ml-auto flex gap-1">
            {["recent","popular","top"].map(s => (
              <button key={s} onClick={() => setSort(s)} className={`tag-chip ${sort===s?'active':''}`} data-testid={`profile-sort-${s}`}>{s}</button>
            ))}
          </div>
        )}
      </div>

      {tab === "media" ? (
        media.length === 0 ? (
          <p className="text-[color:var(--text-muted)] text-sm" data-testid="profile-media-empty">No media yet.</p>
        ) : (
          <div className="masonry stagger" data-testid="profile-media-grid">
            {media.map(m => <MediaCard key={m.id} m={m} />)}
          </div>
        )
      ) : (
        folders.length === 0 ? (
          <p className="text-[color:var(--text-muted)] text-sm" data-testid="profile-folders-empty">No folders yet.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="profile-folders-grid">
            {folders.map(f => (
              <Link key={f.id} to={`/folder/${f.id}`} className="media-card p-4 aspect-video flex items-end" data-testid={`profile-folder-${f.id}`}>
                <div>
                  <p className="heading text-lg">{f.name}</p>
                  <p className="mono text-[10px] text-[color:var(--text-muted)]">{(f.item_ids || []).length} items</p>
                </div>
              </Link>
            ))}
          </div>
        )
      )}
    </div>
  );
}
