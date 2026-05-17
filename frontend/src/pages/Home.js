import { useEffect, useState } from "react";
import api from "@/api";
import MediaCard from "@/components/MediaCard";
import StoriesRail from "@/components/StoriesRail";

export default function Home() {
  const [items, setItems] = useState([]);
  const [trendingTags, setTrendingTags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [feed, tags] = await Promise.all([
          api.get("/feed"),
          api.get("/tags", { params: { limit: 16 } }),
        ]);
        setItems(feed.data.items || []);
        setTrendingTags(tags.data || []);
      } finally { setLoading(false); }
    })();
  }, []);

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="home-page">
      <section className="mb-12 grid lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8">
          <p className="label" data-testid="home-eyebrow">Vol. 01 · Cinematic Index</p>
          <h1 className="heading text-5xl md:text-6xl lg:text-7xl font-light tracking-tighter mt-3 leading-[0.95]">
            A quiet archive of <em className="text-[color:var(--accent)] not-italic">moving</em><br/>and motionless image.
          </h1>
          <p className="text-[color:var(--text-muted)] mt-6 max-w-xl leading-relaxed">
            Browse, collect, and curate cinematic media. Search with intent — <span className="mono text-white/80">tag_name</span> to include,
            <span className="mono text-white/80"> -tag_name</span> to exclude. Build folders. Watch in full.
          </p>
          <div className="flex flex-wrap gap-2 mt-6">
            <a href="/search" className="btn !text-xs" data-testid="home-browse-tags">Browse by tags</a>
            <a href="/creators" className="btn !text-xs" data-testid="home-browse-creators">Browse creators</a>
          </div>
        </div>
        <div className="lg:col-span-4 border-l border-white/10 pl-8">
          <p className="label mb-3">Trending tags</p>
          <div className="flex flex-wrap gap-1.5" data-testid="home-trending-tags">
            {trendingTags.length === 0 && <span className="text-xs text-[color:var(--text-muted)]">No tags yet — be the first to upload.</span>}
            {trendingTags.map(t => (
              <a key={t.name} href={`/search?q=${encodeURIComponent(t.name)}`} className="tag-chip">
                {t.name} <span className="ml-2 text-[9px] opacity-50">{t.count}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <StoriesRail />

      <div className="flex items-baseline justify-between mb-6">
        <h2 className="heading text-2xl">For you</h2>
        <span className="label">{items.length} entries</span>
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
          {items.map(m => <MediaCard key={m.id} m={m} />)}
        </div>
      )}
    </div>
  );
}
