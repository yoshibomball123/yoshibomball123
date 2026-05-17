import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { User, FolderOpen, Heart, Sparkles, Shield, LogOut, ChevronDown, IdCard } from "lucide-react";

export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("touchstart", onDocClick);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("touchstart", onDocClick);
    };
  }, []);

  if (!user) return null;
  const isCreator = user.role === "creator" || user.role === "dev";

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  return (
    <div className="relative" ref={ref} data-testid="user-menu">
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn ghost !text-xs flex items-center gap-2"
        data-testid="user-menu-toggle"
      >
        <div className="w-6 h-6 rounded-full bg-[color:var(--surface)] border border-white/10 overflow-hidden flex items-center justify-center text-[10px]">
          {user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : user.username[0]?.toUpperCase()}
        </div>
        <span className="hidden sm:inline">{user.username}</span>
        <ChevronDown size={12} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 glass border border-white/10 z-40" data-testid="user-menu-panel">
          <div className="p-3 border-b border-white/10">
            <p className="text-sm">{user.display_name}</p>
            <p className="mono text-[10px] text-[color:var(--text-muted)]">@{user.username}</p>
            <p className="mono text-[10px] mt-1">
              <span className={user.role === "dev" ? "text-[color:var(--accent)]" : isCreator ? "text-green-400" : "text-[color:var(--text-muted)]"}>
                {user.role === "dev" ? "DEV" : user.role === "creator" ? "CREATOR" : "MEMBER"}
              </span>
            </p>
          </div>

          {isCreator ? (
            <Link to={`/u/${user.username}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm" data-testid="menu-creator-page">
              <Sparkles size={14} className="text-[color:var(--accent)]"/>My creator page
            </Link>
          ) : (
            <Link to="/account" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm" data-testid="menu-account">
              <User size={14}/>My account
            </Link>
          )}

          <Link to="/folders" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm" data-testid="menu-folders">
            <FolderOpen size={14}/>My folders
          </Link>
          <Link to="/liked" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm" data-testid="menu-liked">
            <Heart size={14}/>Liked
          </Link>

          {!isCreator && (
            <Link to="/apply" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm text-[color:var(--accent)] border-t border-white/10" data-testid="menu-apply">
              <IdCard size={14}/>Apply for creator
            </Link>
          )}

          {user.role === "dev" && (
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm text-[color:var(--accent)] border-t border-white/10" data-testid="menu-admin">
              <Shield size={14}/>Dev panel
            </Link>
          )}

          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-sm border-t border-white/10 text-left" data-testid="menu-logout">
            <LogOut size={14}/>Sign out
          </button>
        </div>
      )}
    </div>
  );
}
