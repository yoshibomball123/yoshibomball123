import { useEffect, useState } from "react";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import MediaCard from "@/components/MediaCard";

export default function Liked() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api.get("/me/liked").then((r) => { setItems(r.data.items || []); setLoading(false); });
  }, [user]);

  if (!user) return <div className="max-w-xl mx-auto py-20 text-center"><h1 className="heading text-3xl">Sign in to see liked</h1></div>;

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-12 fade-up" data-testid="liked-page">
      <p className="label">Personal</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2 mb-10">Liked media</h1>
      {loading ? (
        <p className="mono text-sm text-[color:var(--text-muted)]" data-testid="liked-loading">loading…</p>
      ) : items.length === 0 ? (
        <p className="text-[color:var(--text-muted)] text-sm" data-testid="liked-empty">Nothing liked yet.</p>
      ) : (
        <div className="masonry stagger" data-testid="liked-grid">
          {items.map((m) => <MediaCard key={m.id} m={m} />)}
        </div>
      )}
    </div>
  );
}
