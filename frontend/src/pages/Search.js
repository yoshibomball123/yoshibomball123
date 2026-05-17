import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/api";
import MediaCard from "@/components/MediaCard";
import TagChip from "@/components/TagChip";

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") || "";
  const sort = sp.get("sort") || "recent";
  const page = parseInt(sp.get("page") || "1", 10);

  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/media", { params: { q, sort, page, page_size: 24 } });
        setData(data);
      } finally { setLoading(false); }
    })();
  }, [q, sort, page]);

  useEffect(() => {
    api.get("/tags", { params: { limit: 30 } }).then(r => setTags(r.data));
  }, []);

  const tokens = q.split(/\s+/).filter(Boolean);

  const setSort = (s) => { sp.set("sort", s); sp.set("page", "1"); setSp(sp); };
  const setPage = (p) => { sp.set("page", String(p)); setSp(sp); };
  const removeToken = (tok) => {
    const next = tokens.filter(t => t !== tok).join(" ");
    if (next) sp.set("q", next); else sp.delete("q");
    sp.set("page", "1"); setSp(sp);
  };
  const addToken = (tok) => {
    if (tokens.includes(tok) || tokens.includes(`-${tok}`)) return;
    const next = [...tokens, tok].join(" ");
    sp.set("q", next); sp.set("page", "1"); setSp(sp);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="search-page">
      <p className="label">Discover</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2">Search the archive</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3" data-testid="search-active-tags">
        {tokens.length === 0 ? (
          <span className="text-sm text-[color:var(--text-muted)] mono">No filters — showing all published media</span>
        ) : tokens.map(t => {
          const ex = t.startsWith("-");
          const name = ex ? t.slice(1) : t;
          return <TagChip key={t} tag={name} exclude={ex} active={!ex} removable onRemove={() => removeToken(t)} />;
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-8">
        <aside className="lg:col-span-3 space-y-6">
          <div>
            <p className="label mb-3">Sort</p>
            <div className="flex flex-col gap-1">
              {[["recent","Most recent"], ["popular","Most viewed"], ["top","Top rated"]].map(([k,l]) => (
                <button key={k} onClick={() => setSort(k)} className={`text-left text-sm py-2 px-3 border ${sort===k ? 'border-white text-white' : 'border-white/10 text-[color:var(--text-muted)] hover:border-white/30'}`} data-testid={`sort-${k}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label mb-3">Popular tags</p>
            <div className="flex flex-wrap gap-1.5" data-testid="search-popular-tags">
              {tags.map(t => (
                <button key={t.name} onClick={() => addToken(t.name)} className="tag-chip">
                  {t.name} <span className="ml-2 text-[9px] opacity-50">{t.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="text-[10px] mono text-[color:var(--text-muted)] leading-relaxed border-t border-white/10 pt-4">
            <p className="text-white/70 mb-2">Search syntax</p>
            <p><span className="text-white">tag</span> — must include</p>
            <p><span className="text-red-400">-tag</span> — exclude</p>
            <p className="mt-2">e.g. <span className="text-white">landscape -portrait</span></p>
          </div>
        </aside>

        <main className="lg:col-span-9">
          <div className="flex items-center justify-between mb-6">
            <p className="label" data-testid="search-result-count">{data.total} results</p>
            <p className="label">Page {page} / {data.pages}</p>
          </div>

          {loading ? (
            <div className="text-[color:var(--text-muted)] mono text-sm" data-testid="search-loading">Searching…</div>
          ) : data.items.length === 0 ? (
            <div className="border border-dashed border-white/15 p-16 text-center" data-testid="search-empty">
              <p className="heading text-2xl">Nothing matches your filters.</p>
              <p className="text-[color:var(--text-muted)] text-sm mt-2">Remove a tag or broaden your query.</p>
            </div>
          ) : (
            <div className="masonry stagger" data-testid="search-grid">
              {data.items.map(m => <MediaCard key={m.id} m={m} />)}
            </div>
          )}

          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12" data-testid="search-pagination">
              <button disabled={page<=1} onClick={() => setPage(page-1)} className="btn ghost disabled:opacity-30" data-testid="page-prev">prev</button>
              {Array.from({length: Math.min(data.pages, 7)}, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)} className={`btn ghost ${p === page ? '!bg-white !text-black' : ''}`} data-testid={`page-${p}`}>{p}</button>
              ))}
              <button disabled={page>=data.pages} onClick={() => setPage(page+1)} className="btn ghost disabled:opacity-30" data-testid="page-next">next</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
