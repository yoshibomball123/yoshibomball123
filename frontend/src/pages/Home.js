import { useEffect, useState } from "react";
import api from "@/api";
import MediaCard from "@/components/MediaCard";
import StoriesRail from "@/components/StoriesRail";
import { ChevronDown, ChevronUp, Shuffle } from "lucide-react";

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [trendingTags, setTrendingTags] = useState([]);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [feed, tags] = await Promise.all([
        api.get("/feed"),
        api.get("/tags", { params: { limit: 24 } }),
      ]);
      setItems(feed.data.items || []);
      setTrendingTags(tags.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="home-page">
      <section className="mb-10">
        <p className="label" data-testid="home-eyebrow">Vol. 01 · Archive</p>
        <h1 className="heading text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter mt-3 leading-[0.95] max-w-3xl">
          A quiet archive of <em className="text-[color:var(--accent)] not-italic">moving</em> and motionless image.
        </h1>
        <div className="flex flex-wrap gap-2 mt-6">
          <a href="/search" className="btn !text-xs" data-testid="home-browse-tags">Browse by tags</a>
          <a href="/creators" className="btn !text-xs" data-testid="home-browse-creators">Browse creators</a>
        </div>
      </section>

      {/* Collapsible trending tags */}
      <div className="border-y border-white/10 mb-10" data-testid="home-trending-wrap">
        <button
          onClick={() => setTagsOpen((o) => !o)}
          className="w-full flex items-center justify-between py-4 hover:bg-white/[0.02] transition"
          data-testid="home-trending-toggle"
        >
          <span className="label !mb-0">Trending tags <span className="text-[color:var(--text-muted)] normal-case tracking-normal">({trendingTags.length})</span></span>
          {tagsOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
        </button>
        {tagsOpen && (
          <div className="flex flex-wrap gap-1.5 pb-5" data-testid="home-trending-tags">
            {trendingTags.length === 0 ? (
              <span className="text-xs text-[color:var(--text-muted)] mono">No tags yet.</span>
            ) : trendingTags.map((t) => (
              <a key={t.name} href={`/search?q=${encodeURIComponent(t.name)}`} className="tag-chip">
                {t.name} <span className="ml-2 text-[9px] opacity-50">{t.count}</span>
              </a>
            ))}
          </div>
        )}
      </div>

      <StoriesRail />

      <div className="flex items-baseline justify-between mb-6 gap-4 flex-wrap">
        <h2 className="heading text-2xl">For you</h2>
        <div className="flex items-center gap-3">
          <span className="label">{items.length} entries</span>
          <button onClick={() => setItems(shuffle(items))} className="btn ghost !text-[10px]" data-testid="home-shuffle"><Shuffle size={11}/>Shuffle</button>
        </div>
      </div>

      {loading ? (
        <div className="text-[color:var(--text-muted)] mono text-sm" data-testid="home-loading">Loading the archive…</div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-white/15 p-16 text-center" data-testid="home-empty">
          <p className="heading text-2xl mb-3">The archive is empty.</p>
          <p className="text-[color:var(--text-muted)] text-sm mb-6">Be the first contributor. Upload your first piece.</p>
          <a href="/upload" className="btn primary" data-testid="home-upload-cta">Begin uploading</a>
        </div>
      ) : (
        <div className="masonry stagger" data-testid="home-feed">
          {items.map((m) => <MediaCard key={m.id} m={m} />)}
        </div>
      )}
    </div>
  );
}
