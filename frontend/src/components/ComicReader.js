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
        setIdx((i) => {
          if (i >= total - 1) { setPlaying(false); return i; }
          return i + 1;
        });
      }, delay);
    }
    return () => { if (playRef.current) clearInterval(playRef.current); };
  }, [playing, delay, total]);

  // Lock body scroll when fullscreen
  useEffect(() => {
    if (full) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prevOverflow; };
    }
  }, [full]);

  const handleImageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX < rect.left + rect.width / 2) prev();
    else next();
  };

  // Toolbar buttons (shared)
  const Toolbar = ({ inline }) => (
    <div className={`flex items-center gap-1.5 flex-wrap ${inline ? "" : "px-3 py-2"}`}>
      <span className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white shrink-0" data-testid="comic-counter">
        {idx + 1} / {total}
      </span>
      <button onClick={() => setPlaying((p) => !p)} className="bg-black/70 backdrop-blur px-2 py-1 text-white hover:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-slideshow-toggle">
        {playing ? <Pause size={12}/> : <Play size={12}/>}<span className="mono text-[10px]">{playing ? "stop" : "slides"}</span>
      </button>
      <select
        value={delay}
        onChange={(e) => setDelay(Number(e.target.value))}
        className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white border border-white/10 shrink-0"
        data-testid="comic-slideshow-speed"
      >
        <option value={1500}>1.5s</option>
        <option value={2500}>2.5s</option>
        <option value={3500}>3.5s</option>
        <option value={5000}>5s</option>
        <option value={8000}>8s</option>
      </select>
      {!full && (
        <button onClick={() => setFull(true)} className="bg-black/70 backdrop-blur px-2 py-1 text-white hover:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-fullscreen-toggle">
          <Maximize size={12}/><span className="mono text-[10px]">full</span>
        </button>
      )}
    </div>
  );

  // FULLSCREEN — page-locked overlay
  if (full) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col" data-testid="comic-reader">
        {/* Top bar */}
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-white/10 bg-black">
          <Toolbar inline />
          <button
            onClick={() => setFull(false)}
            className="ml-auto w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center shrink-0"
            data-testid="comic-fullscreen-exit"
            aria-label="exit fullscreen"
          >
            <X size={20} />
          </button>
        </div>

        {/* Image area — fully contained, no scroll */}
        <div className="flex-1 relative flex items-center justify-center overflow-hidden">
          <img
            src={fileUrl(pages[idx])}
            alt={`Page ${idx + 1}`}
            style={{ filter: filterString }}
            className="max-w-full max-h-full object-contain cursor-pointer select-none"
            onClick={handleImageClick}
            data-testid="comic-current-page"
            draggable={false}
          />
          <button onClick={prev} disabled={idx === 0}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center"
            data-testid="comic-prev"><ChevronLeft size={20} /></button>
          <button onClick={next} disabled={idx === total - 1}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center"
            data-testid="comic-next"><ChevronRight size={20} /></button>
        </div>

        {/* Thumb strip */}
        <div className="shrink-0 flex gap-1 p-2 overflow-x-auto border-t border-white/10 bg-black" data-testid="comic-thumbnails">
          {pages.map((p, i) => (
            <button key={i} onClick={() => setIdx(i)}
              className={`shrink-0 w-12 h-16 border-2 ${i === idx ? 'border-[color:var(--accent)]' : 'border-transparent opacity-50 active:opacity-100'}`}
              data-testid={`comic-thumb-${i}`}>
              <img src={fileUrl(p)} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // INLINE — fits page, no horizontal overflow
  return (
    <div className="relative bg-black border border-white/10 w-full" data-testid="comic-reader">
      {/* Toolbar */}
      <div className="border-b border-white/10 bg-black/80 backdrop-blur">
        <Toolbar />
      </div>

      <div className="relative w-full flex items-center justify-center" style={{ maxHeight: "80vh" }}>
        <img
          src={fileUrl(pages[idx])}
          alt={`Page ${idx + 1}`}
          style={{ filter: filterString, maxHeight: "80vh" }}
          className="block w-auto max-w-full mx-auto object-contain cursor-pointer select-none"
          onClick={handleImageClick}
          data-testid="comic-current-page"
          draggable={false}
        />
        <button onClick={prev} disabled={idx === 0}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center"
          data-testid="comic-prev"><ChevronLeft size={18} /></button>
        <button onClick={next} disabled={idx === total - 1}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center"
          data-testid="comic-next"><ChevronRight size={18} /></button>
      </div>

      {/* Thumbnails */}
      <div className="border-t border-white/10 flex gap-1 p-2 overflow-x-auto" data-testid="comic-thumbnails">
        {pages.map((p, i) => (
          <button key={i} onClick={() => setIdx(i)}
            className={`shrink-0 w-12 h-16 sm:w-14 sm:h-20 border-2 ${i === idx ? 'border-[color:var(--accent)]' : 'border-transparent opacity-50 hover:opacity-100'}`}
            data-testid={`comic-thumb-${i}`}>
            <img src={fileUrl(p)} alt="" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
