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
  const scrollRef = useRef(null);

  const prev = useCallback(() => setIdx((i) => (i > 0 ? i - 1 : i)), []);
  const next = useCallback(() => setIdx((i) => (i < total - 1 ? i + 1 : i)), [total]);

  // Reset scroll to top on page change
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [idx]);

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

  // Body scroll lock + scroll-to-top when entering fullscreen
  useEffect(() => {
    if (full) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return () => { document.body.style.overflow = prev; };
    }
  }, [full]);

  const handleImageClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX < rect.left + rect.width / 2) prev(); else next();
  };

  const Toolbar = () => (
    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
      <span className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white shrink-0" data-testid="comic-counter">{idx + 1} / {total}</span>
      <button onClick={() => setPlaying((p) => !p)} className="bg-black/70 backdrop-blur px-2 py-1 text-white active:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-slideshow-toggle">
        {playing ? <Pause size={12}/> : <Play size={12}/>}<span className="mono text-[10px]">{playing ? "stop" : "slides"}</span>
      </button>
      <select value={delay} onChange={(e) => setDelay(Number(e.target.value))}
        className="bg-black/70 backdrop-blur mono text-[10px] px-2 py-1 text-white border border-white/10 shrink-0" data-testid="comic-slideshow-speed">
        <option value={1500}>1.5s</option><option value={2500}>2.5s</option><option value={3500}>3.5s</option><option value={5000}>5s</option><option value={8000}>8s</option>
      </select>
      {!full && (
        <button onClick={() => setFull(true)} className="bg-black/70 backdrop-blur px-2 py-1 text-white active:text-[color:var(--accent)] flex items-center gap-1 shrink-0" data-testid="comic-fullscreen-toggle">
          <Maximize size={12}/><span className="mono text-[10px]">full</span>
        </button>
      )}
    </div>
  );

  // FULLSCREEN — page fills viewport. Image fills width edge-to-edge,
  // scrolls vertically if taller than viewport. No black bars on the sides.
  if (full) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col" data-testid="comic-reader">
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-white/10 bg-black/95 backdrop-blur">
          <Toolbar />
          <button onClick={() => setFull(false)}
            className="ml-auto w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center shrink-0"
            data-testid="comic-fullscreen-exit" aria-label="exit fullscreen"><X size={22} /></button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col items-stretch">
          <img
            src={fileUrl(pages[idx])}
            alt={`Page ${idx + 1}`}
            style={{ filter: filterString }}
            className="block w-full h-auto cursor-pointer select-none"
            onClick={handleImageClick}
            data-testid="comic-current-page"
            draggable={false}
          />
        </div>

        {/* Floating side arrows pinned to viewport */}
        <button onClick={prev} disabled={idx === 0}
          className="fixed left-2 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15"
          data-testid="comic-prev"><ChevronLeft size={20} /></button>
        <button onClick={next} disabled={idx === total - 1}
          className="fixed right-2 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15"
          data-testid="comic-next"><ChevronRight size={20} /></button>

        <div className="shrink-0 flex gap-1 p-2 overflow-x-auto border-t border-white/10 bg-black/95 backdrop-blur" data-testid="comic-thumbnails">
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

  // INLINE — image fills container width, may scroll vertically if tall.
  // No more max-h cropping that left blank right-side strips.
  return (
    <div className="relative bg-black border border-white/10 w-full overflow-hidden" data-testid="comic-reader">
      <div className="border-b border-white/10 bg-black/85 backdrop-blur px-3 py-2">
        <Toolbar />
      </div>

      <div ref={scrollRef} className="relative w-full overflow-y-auto" style={{ maxHeight: "85vh" }}>
        <img
          src={fileUrl(pages[idx])}
          alt={`Page ${idx + 1}`}
          style={{ filter: filterString }}
          className="block w-full h-auto cursor-pointer select-none"
          onClick={handleImageClick}
          data-testid="comic-current-page"
          draggable={false}
        />
        <button onClick={prev} disabled={idx === 0}
          className="sticky left-2 -mt-[50%] sm:absolute sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15 float-left ml-2"
          data-testid="comic-prev"><ChevronLeft size={18} /></button>
        <button onClick={next} disabled={idx === total - 1}
          className="sticky right-2 -mt-[50%] sm:absolute sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-full bg-black/70 backdrop-blur text-white active:scale-95 disabled:opacity-20 flex items-center justify-center border border-white/15 float-right mr-2"
          data-testid="comic-next"><ChevronRight size={18} /></button>
      </div>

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
