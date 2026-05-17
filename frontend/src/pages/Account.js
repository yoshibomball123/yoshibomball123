import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { User, FolderOpen, Heart, Sparkles, Settings } from "lucide-react";

export default function Account() {
  const { user } = useAuth();
  if (!user) return null;

  const tiles = [
    { to: "/folders", icon: FolderOpen, l: "My folders", d: "Curated collections you saved" },
    { to: "/liked", icon: Heart, l: "Liked media", d: "Everything you hit ♡ on" },
    { to: "/apply", icon: Sparkles, l: "Apply for creator", d: "Get a creator page & upload tools", highlight: true },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 fade-up" data-testid="account-page">
      <p className="label">Member account</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2 mb-3">Hey, {user.display_name}.</h1>
      <p className="text-[color:var(--text-muted)] mb-10">You're currently a member. Upgrade to <span className="text-[color:var(--accent)]">creator</span> to get a featured page, custom banner, and the ability to upload your work.</p>

      <div className="auto-grid">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Link key={t.to} to={t.to}
              className={`border p-6 transition hover:border-white/30 ${t.highlight ? 'border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5' : 'border-white/10'}`}
              data-testid={`account-tile-${t.to.replace('/', '')}`}>
              <Icon size={20} className={t.highlight ? "text-[color:var(--accent)]" : "text-white"}/>
              <p className="heading text-xl mt-3">{t.l}</p>
              <p className="text-xs text-[color:var(--text-muted)] mt-1">{t.d}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
