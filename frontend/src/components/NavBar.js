import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Search, Upload, FolderOpen, Shield, User, LogOut } from "lucide-react";

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = e.currentTarget.q.value.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-30 glass border-b border-white/10" data-testid="navbar">
      <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
          <span className="heading text-2xl font-light tracking-tighter">atelier</span>
          <span className="text-[10px] mono text-[color:var(--accent)] -mt-3">/01</span>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-2xl relative" data-testid="nav-search-form">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--text-muted)]" />
          <input
            name="q"
            className="input pl-10 !py-2.5 text-sm"
            placeholder="search   ·   tag_name   ·   -exclude_tag"
            data-testid="nav-search-input"
          />
        </form>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={({isActive}) => `btn ghost !text-xs ${isActive ? 'text-white' : ''}`} data-testid="nav-home">Home</NavLink>
          <NavLink to="/search" className={({isActive}) => `btn ghost !text-xs ${isActive ? 'text-white' : ''}`} data-testid="nav-discover">Tags</NavLink>
          <NavLink to="/creators" className={({isActive}) => `btn ghost !text-xs ${isActive ? 'text-white' : ''}`} data-testid="nav-creators">Creators</NavLink>
          {user && (
            <>
              <NavLink to="/folders" className="btn ghost !text-xs" data-testid="nav-folders"><FolderOpen size={14}/>Folders</NavLink>
              <NavLink to="/upload" className="btn ghost !text-xs" data-testid="nav-upload"><Upload size={14}/>Upload</NavLink>
            </>
          )}
          {user?.role === "dev" && (
            <NavLink to="/admin" className="btn ghost !text-xs !text-[color:var(--accent)]" data-testid="nav-admin"><Shield size={14}/>Dev</NavLink>
          )}
        </nav>

        {user ? (
          <div className="flex items-center gap-2">
            <Link to={`/u/${user.username}`} className="btn ghost !text-xs" data-testid="nav-profile">
              <User size={14}/>{user.username}
            </Link>
            <button onClick={logout} className="btn ghost !px-2" title="logout" data-testid="nav-logout-btn">
              <LogOut size={14}/>
            </button>
          </div>
        ) : (
          <Link to="/auth" className="btn primary !text-xs" data-testid="nav-signin">Sign in</Link>
        )}
      </div>
    </header>
  );
}
