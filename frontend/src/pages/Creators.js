import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { Search as SearchIcon, Users } from "lucide-react";

export default function Creators() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") || "";
  const sort = sp.get("sort") || "popular";
  const page = parseInt(sp.get("page") || "1", 10);

  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(q);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/creators", { params: { q, sort, page } });
        setData(data);
      } finally { setLoading(false); }
    })();
  }, [q, sort, page]);

  const submit = (e) => {
    e.preventDefault();
    if (search) sp.set("q", search); else sp.delete("q");
    sp.set("page", "1"); setSp(sp);
  };

  const setSort = (s) => { sp.set("sort", s); sp.set("page", "1"); setSp(sp); };
  const setPage = (p) => { sp.set("page", String(p)); setSp(sp); };

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-10 fade-up" data-testid="creators-page">
      <p className="label">Browse mode · Creators</p>
      <h1 className="heading text-4xl md:text-5xl tracking-tighter font-light mt-2 mb-2">Verified creators.</h1>
      <p className="text-sm text-[color:var(--text-muted)] mb-8">
        Approved creators with public pages. Looking for tags instead? <Link to="/search" className="text-white underline underline-offset-4">Switch to tag search</Link>.
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-8">
        <form onSubmit={submit} className="relative flex-1 max-w-md" data-testid="creators-search-form">
          <SearchIcon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--text-muted)]" />
          <input className="input pl-10 !py-2.5 text-sm" placeholder="Search creators by name…" value={search} onChange={e => setSearch(e.target.value)} data-testid="creators-search-input" />
        </form>
        <div className="flex gap-1">
          {[["popular","Most followed"], ["active","Most prolific"], ["recent","Newest"]].map(([k,l]) => (
            <button key={k} onClick={() => setSort(k)} className={`tag-chip ${sort===k?'active':''}`} data-testid={`creators-sort-${k}`}>{l}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mono text-sm text-[color:var(--text-muted)]" data-testid="creators-loading">Loading…</div>
      ) : data.items.length === 0 ? (
        <div className="border border-dashed border-white/15 p-16 text-center" data-testid="creators-empty">
          <Users size={28} className="mx-auto text-[color:var(--text-muted)] mb-3" />
          <p className="heading text-2xl">No creators match.</p>
        </div>
      ) : (
        <div className="auto-grid stagger" data-testid="creators-grid">
          {data.items.map(u => (
            <Link key={u.id} to={`/u/${u.username}`} className="media-card p-0 flex flex-col" data-testid={`creator-card-${u.id}`}>
              <div className="grid grid-cols-3 gap-[2px] aspect-[3/1] bg-[color:var(--surface-hover)]">
                {[0,1,2].map(i => {
                  const s = u.samples?.[i];
                  return (
                    <div key={i} className="bg-black overflow-hidden">
                      {s ? <img src={fileUrl(s.thumbnail_url || s.media_url)} alt="" className="w-full h-full object-cover" loading="lazy" /> : null}
                    </div>
                  );
                })}
              </div>
              <div className="p-5 flex items-start gap-4">
                <div className="w-14 h-14 bg-[color:var(--surface-hover)] border border-white/10 flex items-center justify-center shrink-0">
                  {u.avatar_url ? (
                    <img src={u.avatar_url} alt="" className="w-full h-full object-cover"/>
                  ) : (
                    <span className="heading text-xl text-[color:var(--text-muted)]">{u.username[0]?.toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="heading text-lg truncate">{u.display_name}</p>
                    {u.role === "dev" && <span className="tag-chip !text-[8px] !py-0.5 !px-1.5 text-[color:var(--accent)] border-[color:var(--accent)]/40">DEV</span>}
                  </div>
                  <p className="mono text-[10px] text-[color:var(--text-muted)]">@{u.username}</p>
                  {u.bio && <p className="text-xs text-[color:var(--text-muted)] mt-2 line-clamp-2">{u.bio}</p>}
                  <div className="flex gap-4 mt-3 text-[10px] mono text-[color:var(--text-muted)]">
                    <span><span className="text-white">{u.media_count}</span> works</span>
                    <span><span className="text-white">{u.followers}</span> followers</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-12" data-testid="creators-pagination">
          <button disabled={page<=1} onClick={() => setPage(page-1)} className="btn ghost disabled:opacity-30">prev</button>
          {Array.from({length: Math.min(data.pages, 7)}, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => setPage(p)} className={`btn ghost ${p === page ? '!bg-white !text-black' : ''}`}>{p}</button>
          ))}
          <button disabled={page>=data.pages} onClick={() => setPage(page+1)} className="btn ghost disabled:opacity-30">next</button>
        </div>
      )}
    </div>
  );
}
