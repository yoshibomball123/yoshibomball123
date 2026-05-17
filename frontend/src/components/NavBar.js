import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import UserMenu from "@/components/UserMenu";
import { Search, Upload, FolderOpen, Shield, LogOut, Menu, X, User } from "lucide-react";

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = e.currentTarget.q.value.trim();
    if (q) { navigate(`/search?q=${encodeURIComponent(q)}`); setOpen(false); }
  };

  return (
    <header className="sticky top-0 z-30 glass border-b border-white/10" data-testid="navbar">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 shrink-0" data-testid="nav-logo">
          <span className="heading text-xl sm:text-2xl font-light tracking-tighter">atelier</span>
          <span className="text-[10px] mono text-[color:var(--accent)] -mt-3 hidden sm:inline">/01</span>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 relative min-w-0" data-testid="nav-search-form">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--text-muted)] pointer-events-none" />
          <input
            name="q"
            className="input !pl-12 !py-2 text-xs sm:text-sm w-full"
            placeholder="Search"
            data-testid="nav-search-input"
          />
        </form>

        <nav className="hidden lg:flex items-center gap-1">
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

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {user ? (
            <UserMenu />
          ) : (
            <Link to="/auth" className="btn primary !text-xs" data-testid="nav-signin">Sign in</Link>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          className="lg:hidden btn ghost !px-2 shrink-0"
          onClick={() => setOpen(o => !o)}
          data-testid="nav-mobile-toggle"
          aria-label="menu"
        >
          {open ? <X size={18}/> : <Menu size={18}/>}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden border-t border-white/10 bg-[color:var(--bg)]" data-testid="nav-mobile-menu">
          <div className="px-4 py-3 flex flex-col gap-1">
            <NavLink onClick={() => setOpen(false)} to="/" end className="btn ghost justify-start !text-xs" data-testid="nav-m-home">Home</NavLink>
            <NavLink onClick={() => setOpen(false)} to="/search" className="btn ghost justify-start !text-xs" data-testid="nav-m-discover">Tags</NavLink>
            <NavLink onClick={() => setOpen(false)} to="/creators" className="btn ghost justify-start !text-xs" data-testid="nav-m-creators">Creators</NavLink>
            {user && (
              <>
                <NavLink onClick={() => setOpen(false)} to="/folders" className="btn ghost justify-start !text-xs" data-testid="nav-m-folders"><FolderOpen size={14}/>Folders</NavLink>
                <NavLink onClick={() => setOpen(false)} to="/upload" className="btn ghost justify-start !text-xs" data-testid="nav-m-upload"><Upload size={14}/>Upload</NavLink>
                {user.role === "creator" || user.role === "dev" ? (
                  <NavLink onClick={() => setOpen(false)} to={`/u/${user.username}`} className="btn ghost justify-start !text-xs" data-testid="nav-m-profile"><User size={14}/>My page</NavLink>
                ) : (
                  <NavLink onClick={() => setOpen(false)} to="/account" className="btn ghost justify-start !text-xs" data-testid="nav-m-profile"><User size={14}/>My account</NavLink>
                )}
                <NavLink onClick={() => setOpen(false)} to="/liked" className="btn ghost justify-start !text-xs" data-testid="nav-m-liked">Liked</NavLink>
                {user.role === "user" && (
                  <NavLink onClick={() => setOpen(false)} to="/apply" className="btn ghost justify-start !text-xs !text-[color:var(--accent)]" data-testid="nav-m-apply">Apply for creator</NavLink>
                )}
              </>
            )}
            {user?.role === "dev" && (
              <NavLink onClick={() => setOpen(false)} to="/admin" className="btn ghost justify-start !text-xs !text-[color:var(--accent)]" data-testid="nav-m-admin"><Shield size={14}/>Dev panel</NavLink>
            )}
            <div className="border-t border-white/10 mt-2 pt-2">
              {user ? (
                <button onClick={() => { logout(); setOpen(false); navigate('/'); }} className="btn ghost justify-start !text-xs w-full" data-testid="nav-m-logout"><LogOut size={14}/>Sign out</button>
              ) : (
                <Link onClick={() => setOpen(false)} to="/auth" className="btn primary !text-xs w-full justify-center" data-testid="nav-m-signin">Sign in</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
