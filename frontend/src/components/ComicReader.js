import { useEffect, useRef, useState, useCallback } from "react";
import { fileUrl } from "@/api";
import { ChevronLeft, ChevronRight, Play, Pause, Maximize, X } from "lucide-react";

export default function ComicReader({ pages, filterString }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const [delay, setDelay] = useState(3500);
  const total = pages.length;
  const playRef = useRef(null);

  const prev = useCallback(() => setIdx((i) => (i > 0 ? i - 1 : i)), []);
  const next = useCallback(() => setIdx((i) => (i < total - 1 ? i + 1 : i)), [total]);

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight" || e.key === " ") next();
      else if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next]);

  // Slideshow
  useEffect(() => {
    if (playRef.current) clearInterval(playRef.current);
    if (playing) {
      playRef.current = setInterval(() => {
        setIdx((i) => {
          if (i >= total - 1) { setPlaying(false); return i; }
          return i + 1;
        });
      }, delay);
    }
    return () => { if (playRef.current) clearInterval(playRef.current); };
  }, [playing, delay, total]);

  const Reader = (
    <div className={full ? "fixed inset-0 z-50 bg-black flex flex-col" : "relative bg-black border border-white/10"} data-testid="comic-reader">
      {/* Big mobile-friendly exit when fullscreen */}
      {full && (
        <button
          onClick={() => setFull(false)}
          className="fixed top-3 right-3 z-[60] w-12 h-12 rounded-full bg-black/80 backdrop-blur border border-white/30 text-white flex items-center justify-center active:scale-95"
          data-testid="comic-fullscreen-exit"
          aria-label="exit fullscreen"
        >
          <X size={22} />
        </button>
      )}

      <div className={full ? "flex-1 overflow-auto flex items-start justify-center p-3 pt-16" : "relative max-h-[85vh] overflow-auto"}>
        <img
          src={fileUrl(pages[idx])}
          alt={`Page ${idx + 1}`}
          style={{ filter: filterString }}
          className={full
            ? "max-w-none w-auto h-auto object-contain cursor-pointer"
            : "block max-w-full mx-auto cursor-pointer"}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const half = rect.left + rect.width / 2;
            if (e.clientX < half) prev(); else next();
          }}
          data-testid="comic-current-page"
        />
      </div>

      {!full && (
        <>
          <button onClick={prev} disabled={idx === 0}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-3 bg-black/60 backdrop-blur text-white hover:bg-black/80 disabled:opacity-20"
            data-testid="comic-prev"><ChevronLeft size={20} /></button>
          <button onClick={next} disabled={idx === total - 1}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-black/60 backdrop-blur text-white hover:bg-black/80 disabled:opacity-20"
            data-testid="comic-next"><ChevronRight size={20} /></button>
        </>
      )}

      {/* Top toolbar */}
      <div className={(full ? "" : "absolute top-2 right-2 ") + "flex items-center gap-2 z-10 " + (full ? "px-4 py-3 border-b border-white/10 bg-black/95 backdrop-blur" : "")}>
        <span className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1" data-testid="comic-counter">{idx + 1} / {total}</span>
        <button onClick={() => setPlaying((p) => !p)} className="bg-black/70 backdrop-blur px-2 py-1 text-white hover:text-[color:var(--accent)] flex items-center gap-1" data-testid="comic-slideshow-toggle">
          {playing ? <Pause size={12}/> : <Play size={12}/>}<span className="mono text-[10px]">{playing ? "stop" : "slides"}</span>
        </button>
        <select
          value={delay}
          onChange={(e) => setDelay(Number(e.target.value))}
          className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white border border-white/10"
          data-testid="comic-slideshow-speed"
        >
          <option value={1500}>1.5s</option>
          <option value={2500}>2.5s</option>
          <option value={3500}>3.5s</option>
          <option value={5000}>5s</option>
          <option value={8000}>8s</option>
        </select>
        <button onClick={() => setFull((f) => !f)} className="bg-black/70 backdrop-blur px-2 py-1 text-white hover:text-[color:var(--accent)] flex items-center gap-1" data-testid="comic-fullscreen-toggle">
          {full ? <X size={12}/> : <Maximize size={12}/>}<span className="mono text-[10px]">{full ? "exit" : "full"}</span>
        </button>
      </div>

      {/* Thumbnail strip */}
      <div className={(full ? "border-t border-white/10 bg-black/95 " : "border-t border-white/10 ") + "flex gap-1 p-2 overflow-x-auto"} data-testid="comic-thumbnails">
        {pages.map((p, i) => (
          <button key={i} onClick={() => setIdx(i)}
            className={`shrink-0 w-14 h-20 border-2 ${i === idx ? 'border-[color:var(--accent)]' : 'border-transparent opacity-50 hover:opacity-100'}`}
            data-testid={`comic-thumb-${i}`}>
            <img src={fileUrl(p)} alt="" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );

  return Reader;
}
