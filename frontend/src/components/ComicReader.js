import { useState, useEffect, useCallback } from "react";
import { fileUrl } from "@/api";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ComicReader({ pages, filterString }) {
  const [idx, setIdx] = useState(0);
  const total = pages.length;

  const prev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), []);
  const next = useCallback(() => setIdx((i) => Math.min(total - 1, i + 1)), [total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next]);

  return (
    <div className="relative bg-black border border-white/10" data-testid="comic-reader">
      <div className="relative">
        <img
          src={fileUrl(pages[idx])}
          alt={`Page ${idx + 1}`}
          style={{ filter: filterString }}
          className="w-full max-h-[85vh] object-contain mx-auto block cursor-pointer"
          onClick={next}
          data-testid="comic-current-page"
        />
        {/* Side nav */}
        <button
          onClick={prev}
          disabled={idx === 0}
          className="absolute left-2 top-1/2 -translate-y-1/2 p-3 bg-black/60 backdrop-blur text-white hover:bg-black/80 disabled:opacity-20 transition"
          data-testid="comic-prev"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={next}
          disabled={idx === total - 1}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-black/60 backdrop-blur text-white hover:bg-black/80 disabled:opacity-20 transition"
          data-testid="comic-next"
        >
          <ChevronRight size={20} />
        </button>
        <div className="absolute top-2 right-2 bg-black/70 backdrop-blur mono text-[10px] px-2 py-1" data-testid="comic-counter">
          {idx + 1} / {total}
        </div>
      </div>
      {/* Thumbnails */}
      <div className="flex gap-1 p-2 overflow-x-auto border-t border-white/10" data-testid="comic-thumbnails">
        {pages.map((p, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            className={`shrink-0 w-14 h-20 border-2 ${i === idx ? 'border-[color:var(--accent)]' : 'border-transparent opacity-50 hover:opacity-100'}`}
            data-testid={`comic-thumb-${i}`}
          >
            <img src={fileUrl(p)} alt="" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
