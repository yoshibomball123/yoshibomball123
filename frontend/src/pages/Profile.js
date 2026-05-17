import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import MediaCard from "@/components/MediaCard";
import ProfileExtraEditor, { ProfileExtraDisplay } from "@/components/ProfileExtraEditor";
import { Edit3, Camera, Upload as UploadIcon } from "lucide-react";

const SORT_OPTIONS = [
  { v: "recent", l: "Recent (newest first)" },
  { v: "oldest", l: "Oldest first" },
  { v: "views", l: "Most viewed" },
  { v: "top", l: "Most liked" },
];

const SECTIONS = [
  { v: "all", l: "All" },
  { v: "image", l: "Images" },
  { v: "video", l: "Videos" },
  { v: "comic", l: "Comics" },
];

export default function Profile() {
  const { username } = useParams();
  const { user, refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [media, setMedia] = useState([]);
  const [tab, setTab] = useState("media");
  const [section, setSection] = useState("all");
  const [folders, setFolders] = useState([]);
  const [sort, setSort] = useState("recent");
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ display_name: "", bio: "", avatar_url: "", banner_url: "", profile_extra: {} });
  const [activeStories, setActiveStories] = useState([]);
  const [storyViewer, setStoryViewer] = useState(null);
  const avatarRef = useRef(null);
  const bannerRef = useRef(null);
  const storyRef = useRef(null);

  const loadProfile = async () => {
    const { data } = await api.get(`/users/${username}`);
    setProfile(data);
    setEdit({ display_name: data.display_name, bio: data.bio || "", avatar_url: data.avatar_url || "", banner_url: data.banner_url || "", profile_extra: data.profile_extra || {} });
    return data;
  };

  const loadMedia = async (uid) => {
    const params = { owner: uid, sort };
    if (section !== "all") params.media_type = section;
    const { data: m } = await api.get("/media", { params });
    setMedia(m.items || []);
  };

  useEffect(() => {
    (async () => {
      const p = await loadProfile();
      await loadMedia(p.id);
      const { data: f } = await api.get("/folders", { params: { owner: p.id } });
      setFolders(f);
      const { data: s } = await api.get("/stories");
      const mine = s.find((x) => x.username === username);
      setActiveStories(mine ? mine.stories : []);
    })();
  }, [username]);

  useEffect(() => {
    if (profile) loadMedia(profile.id);
  }, [sort, section]);

  if (!profile) return <div className="p-10 mono text-[color:var(--text-muted)]" data-testid="profile-loading">loading…</div>;

  const isMe = user?.id === profile.id;
  const canEdit = user?.role === "dev";
  const hasStory = activeStories.length > 0;

  const follow = async () => { await api.post(`/users/${profile.id}/follow`); await loadProfile(); };

  const uploadImage = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await api.post("/uploads/file", fd, { headers: { "Content-Type": "multipart/form-data" } });
    return data.url;
  };

  const pickAvatar = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await uploadImage(f);
    setEdit({ ...edit, avatar_url: url });
  };
  const pickBanner = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await uploadImage(f);
    setEdit({ ...edit, banner_url: url });
  };
  const postStory = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await uploadImage(f);
    await api.post("/stories", { media_url: url, media_type: f.type.startsWith("video") ? "video" : "image" });
    const { data: s } = await api.get("/stories");
    const mine = s.find((x) => x.username === username);
    setActiveStories(mine ? mine.stories : []);
  };

  const saveProfile = async () => {
    if (user?.role === "dev" && profile.id !== user.id) {
      await api.patch(`/admin/users/${profile.id}/profile`, edit);
    } else {
      await api.patch("/users/me", edit);
      await refresh();
    }
    await loadProfile();
    setEditing(false);
  };

  return (
    <div className="fade-up" data-testid="profile-page">
      {/* Banner */}
      <div className="relative h-64 md:h-80 bg-[color:var(--surface)] overflow-hidden" data-testid="profile-banner">
        {(editing ? edit.banner_url : profile.banner_url) && (
          <img src={(editing ? edit.banner_url : profile.banner_url)} alt="" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--bg)] via-transparent to-transparent" />
        {editing && canEdit && (
          <>
            <button type="button" onClick={() => bannerRef.current?.click()} className="absolute top-4 right-4 btn primary !text-[10px]" data-testid="profile-change-banner">
              <Camera size={12}/>Change banner
            </button>
            <input ref={bannerRef} type="file" accept="image/*" hidden onChange={pickBanner} />
          </>
        )}
      </div>

      <div className="max-w-[1600px] mx-auto px-6 -mt-16 relative z-10">
        <header className="grid lg:grid-cols-12 gap-8 pb-12 border-b border-white/10">
          <div className="lg:col-span-3 relative">
            {/* Story ring */}
            <button
              type="button"
              onClick={() => hasStory && setStoryViewer({ user: profile, stories: activeStories, idx: 0 })}
              className={`aspect-square w-full block ${hasStory ? 'p-1.5 bg-gradient-to-br from-[color:var(--accent)] to-amber-700' : ''}`}
              data-testid="profile-avatar-button"
            >
              <div className="aspect-square w-full bg-[color:var(--surface)] border border-white/10 flex items-center justify-center overflow-hidden">
                {(editing ? edit.avatar_url : profile.avatar_url) ? (
                  <img src={(editing ? edit.avatar_url : profile.avatar_url)} alt={profile.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="heading text-6xl text-[color:var(--text-muted)]">{profile.username[0]?.toUpperCase()}</span>
                )}
              </div>
            </button>
            {editing && canEdit && (
              <>
                <button type="button" onClick={() => avatarRef.current?.click()} className="absolute bottom-2 left-2 btn primary !text-[10px]" data-testid="profile-change-avatar">
                  <Camera size={12}/>Avatar
                </button>
                <input ref={avatarRef} type="file" accept="image/*" hidden onChange={pickAvatar} />
              </>
            )}
            {isMe && !editing && canEdit && (
              <>
                <button type="button" onClick={() => storyRef.current?.click()} className="absolute bottom-2 left-2 btn !text-[10px]" data-testid="profile-add-story">
                  <UploadIcon size={12}/>{hasStory ? 'Add story' : 'Post a story'}
                </button>
                <input ref={storyRef} type="file" accept="image/*,video/*" hidden onChange={postStory} />
              </>
            )}
          </div>

          <div className="lg:col-span-9 pt-16 lg:pt-20">
            <p className="label">{profile.role === "dev" ? "DEV / ADMIN" : "MEMBER"}</p>
            {editing ? (
              <input className="input heading text-4xl my-2" value={edit.display_name} onChange={(e) => setEdit({ ...edit, display_name: e.target.value })} data-testid="profile-edit-name" />
            ) : (
              <h1 className="heading text-5xl tracking-tighter font-light mt-1" data-testid="profile-name">{profile.display_name}</h1>
            )}
            <p className="mono text-sm text-[color:var(--text-muted)] mt-1" data-testid="profile-handle">@{profile.username}</p>

            {editing ? (
              <textarea className="input mt-4 min-h-[80px]" value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} placeholder="Bio…" data-testid="profile-edit-bio" />
            ) : (
              profile.bio && <p className="mt-4 max-w-2xl leading-relaxed text-[color:var(--text-muted)]" data-testid="profile-bio">{profile.bio}</p>
            )}

            <div className="flex items-center gap-8 mt-6">
              <div data-testid="profile-stat-media"><span className="heading text-2xl">{profile.media_count}</span><p className="label mt-1">entries</p></div>
              <div data-testid="profile-stat-followers"><span className="heading text-2xl">{profile.followers}</span><p className="label mt-1">followers</p></div>
              <div data-testid="profile-stat-following"><span className="heading text-2xl">{profile.following}</span><p className="label mt-1">following</p></div>
            </div>

            <div className="mt-6 flex gap-2">
              {canEdit ? (
                editing ? (
                  <>
                    <button onClick={saveProfile} className="btn primary" data-testid="profile-save">Save</button>
                    <button onClick={() => setEditing(false)} className="btn ghost" data-testid="profile-cancel">Cancel</button>
                  </>
                ) : (
                  <button onClick={() => setEditing(true)} className="btn" data-testid="profile-edit-btn"><Edit3 size={14}/>Edit profile</button>
                )
              ) : null}
              {user && !isMe && (
                <button onClick={follow} className={`btn ${profile.is_following ? '' : 'primary'}`} data-testid="profile-follow-btn">
                  {profile.is_following ? "Following" : "Follow"}
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="flex items-center gap-6 mt-8 mb-6 flex-wrap">
          <button onClick={() => setTab("media")} className={`label ${tab==='media'?'text-white border-b border-white pb-2':''}`} data-testid="profile-tab-media">Media</button>
          <button onClick={() => setTab("folders")} className={`label ${tab==='folders'?'text-white border-b border-white pb-2':''}`} data-testid="profile-tab-folders">Folders</button>

          {tab === "media" && (
            <>
              <div className="flex gap-1 ml-auto" data-testid="profile-sections">
                {SECTIONS.map((s) => (
                  <button key={s.v} onClick={() => setSection(s.v)} className={`tag-chip ${section === s.v ? 'active' : ''}`} data-testid={`profile-section-${s.v}`}>{s.l}</button>
                ))}
              </div>
              <select
                className="input !py-2 !text-xs !w-auto"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                data-testid="profile-sort-select"
              >
                {SORT_OPTIONS.map((o) => <option key={o.v} value={o.v} className="bg-[color:var(--bg)]">{o.l}</option>)}
              </select>
            </>
          )}
        </div>

        {tab === "media" ? (
          media.length === 0 ? (
            <p className="text-[color:var(--text-muted)] text-sm pb-20" data-testid="profile-media-empty">No media in this section.</p>
          ) : (
            <div className="masonry stagger pb-20" data-testid="profile-media-grid">
              {media.map((m) => <MediaCard key={m.id} m={m} />)}
            </div>
          )
        ) : (
          folders.length === 0 ? (
            <p className="text-[color:var(--text-muted)] text-sm pb-20" data-testid="profile-folders-empty">No folders yet.</p>
          ) : (
          <div className="auto-grid pb-20" data-testid="profile-folders-grid">
              {folders.map((f) => (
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

      {storyViewer && (
        <StoryViewer viewer={storyViewer} onClose={() => setStoryViewer(null)} onAdvance={(d) => {
          const next = storyViewer.idx + d;
          if (next < 0 || next >= storyViewer.stories.length) setStoryViewer(null);
          else setStoryViewer({ ...storyViewer, idx: next });
        }} />
      )}
    </div>
  );
}

function StoryViewer({ viewer, onClose, onAdvance }) {
  const s = viewer.stories[viewer.idx];
  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur flex items-center justify-center p-6" onClick={onClose} data-testid="story-viewer">
      <div className="max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-[color:var(--surface)] flex items-center justify-center">
            {viewer.user.avatar_url ? <img src={fileUrl(viewer.user.avatar_url)} alt="" className="w-full h-full object-cover" /> : viewer.user.username[0]?.toUpperCase()}
          </div>
          <p className="text-white">@{viewer.user.username}</p>
          <button onClick={onClose} className="ml-auto text-white/70 hover:text-white" data-testid="story-close">×</button>
        </div>
        <div className="bg-black aspect-[9/16] flex items-center justify-center overflow-hidden">
          {s.media_type === "video" ? (
            <video src={fileUrl(s.media_url)} autoPlay controls className="w-full h-full object-contain" />
          ) : (
            <img src={fileUrl(s.media_url)} alt="" className="w-full h-full object-contain" />
          )}
        </div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => onAdvance(-1)} className="btn ghost flex-1 justify-center" data-testid="story-prev">←</button>
          <span className="mono text-xs flex items-center text-white/60">{viewer.idx + 1} / {viewer.stories.length}</span>
          <button onClick={() => onAdvance(1)} className="btn ghost flex-1 justify-center" data-testid="story-next">→</button>
        </div>
      </div>
    </div>
  );
}
