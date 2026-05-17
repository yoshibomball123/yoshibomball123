import { useEffect, useRef, useState, useCallback } from "react";
import { fileUrl } from "@/api";
import { ChevronLeft, ChevronRight, Play, Pause, Maximize, X, Image as ImgIcon } from "lucide-react";

export default function ComicReader({ pages, filterString }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const [delay, setDelay] = useState(3500);
  const [showThumbs, setShowThumbs] = useState(true);
  const total = pages.length;
  const playRef = useRef(null);

  const prev = useCallback(() => setIdx((i) => (i > 0 ? i - 1 : i)), []);
  const next = useCallback(() => setIdx((i) => (i < total - 1 ? i + 1 : i)), [total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight" || e.key === " ") next();
      else if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next]);

  useEffect(() => {
    if (playRef.current) clearInterval(playRef.current);
    if (playing) {
      playRef.current = setInterval(() => {
        setIdx((i) => { if (i >= total - 1) { setPlaying(false); return i; } return i + 1; });
      }, delay);
    }
    return () => { if (playRef.current) clearInterval(playRef.current); };
  }, [playing, delay, total]);

  useEffect(() => {
    if (full) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
  }, [full]);

  const handleImageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX < rect.left + rect.width / 2) prev(); else next();
  };

  const Toolbar = () => (
    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
      <span className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white shrink-0">{idx + 1} / {total}</span>
      <button onClick={() => setPlaying((p) => !p)} className="bg-black/70 backdrop-blur px-2 py-1 text-white active:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-slideshow-toggle">
        {playing ? <Pause size={12}/> : <Play size={12}/>}<span className="mono text-[10px]">{playing ? "stop" : "slides"}</span>
      </button>
      <select value={delay} onChange={(e) => setDelay(Number(e.target.value))}
        className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white border border-white/10 shrink-0" data-testid="comic-slideshow-speed">
        <option value={1500}>1.5s</option><option value={2500}>2.5s</option><option value={3500}>3.5s</option><option value={5000}>5s</option><option value={8000}>8s</option>
      </select>
      <button onClick={() => setShowThumbs((s) => !s)} className="bg-black/70 backdrop-blur px-2 py-1 text-white active:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-thumbs-toggle">
        <ImgIcon size={12}/><span className="mono text-[10px]">{showThumbs ? "hide" : "pages"}</span>
      </button>
      {!full && (
        <button onClick={() => setFull(true)} className="bg-black/70 backdrop-blur px-2 py-1 text-white active:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-fullscreen-toggle">
          <Maximize size={12}/><span className="mono text-[10px]">full</span>
        </button>
      )}
    </div>
  );

  const Arrows = () => (
    <>
      <button onClick={prev} disabled={idx === 0}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15 z-10"
        data-testid="comic-prev"><ChevronLeft size={20} /></button>
      <button onClick={next} disabled={idx === total - 1}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15 z-10"
        data-testid="comic-next"><ChevronRight size={20} /></button>
    </>
  );

  const Thumbs = () => (
    <div className="shrink-0 flex gap-1 p-2 overflow-x-auto border-t border-white/10 bg-black/95" data-testid="comic-thumbnails">
      {pages.map((p, i) => (
        <button key={i} onClick={() => setIdx(i)}
          className={`shrink-0 w-12 h-16 sm:w-14 sm:h-20 border-2 ${i === idx ? 'border-[color:var(--accent)]' : 'border-transparent opacity-50 active:opacity-100'}`}
          data-testid={`comic-thumb-${i}`}>
          <img src={fileUrl(p)} alt="" className="w-full h-full object-cover" />
        </button>
      ))}
    </div>
  );

  // FULLSCREEN — fixed inset, flex column. Image fits within remaining flex space, no scroll, no bars overflow.
  if (full) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col" data-testid="comic-reader">
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-white/10 bg-black/95">
          <Toolbar />
          <button onClick={() => setFull(false)}
            className="ml-auto w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center shrink-0"
            data-testid="comic-fullscreen-exit" aria-label="exit fullscreen"><X size={22} /></button>
        </div>

        {/* Image area — flex-1 fills remaining space; min-h-0 lets max-h work */}
        <div className="flex-1 min-h-0 relative flex items-center justify-center px-2">
          <img
            src={fileUrl(pages[idx])}
            alt={`Page ${idx + 1}`}
            style={{ filter: filterString }}
            className="max-w-full max-h-full object-contain cursor-pointer select-none"
            onClick={handleImageClick}
            data-testid="comic-current-page"
            draggable={false}
          />
          <Arrows />
        </div>

        {showThumbs && <Thumbs />}
      </div>
    );
  }

  // INLINE — uses fixed height container so image always fits without scrolling.
  // Height adapts to viewport on different devices.
  return (
    <div className="relative bg-black border border-white/10 w-full overflow-hidden" data-testid="comic-reader">
      <div className="border-b border-white/10 bg-black/85 backdrop-blur px-3 py-2">
        <Toolbar />
      </div>

      <div className="relative w-full flex items-center justify-center" style={{ height: "min(80vh, 720px)" }}>
        <img
          src={fileUrl(pages[idx])}
          alt={`Page ${idx + 1}`}
          style={{ filter: filterString }}
          className="max-w-full max-h-full object-contain cursor-pointer select-none"
          onClick={handleImageClick}
          data-testid="comic-current-page"
          draggable={false}
        />
        <Arrows />
      </div>

      {showThumbs && <Thumbs />}
    </div>
  );
}
