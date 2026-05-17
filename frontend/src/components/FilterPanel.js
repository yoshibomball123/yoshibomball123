import { useEffect } from "react";
import { Sliders, RotateCcw } from "lucide-react";

export const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  hueRotate: 0,
  blur: 0,
  invert: 0,
};

export const PRESETS = {
  none: { ...DEFAULT_FILTERS },
  bw: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 110 },
  sepia: { ...DEFAULT_FILTERS, sepia: 80, contrast: 105 },
  hdr: { ...DEFAULT_FILTERS, contrast: 130, saturate: 140, brightness: 105 },
  vivid: { ...DEFAULT_FILTERS, saturate: 180, contrast: 110 },
  cool: { ...DEFAULT_FILTERS, hueRotate: 180, saturate: 90 },
  warm: { ...DEFAULT_FILTERS, sepia: 25, saturate: 120 },
  noir: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 145, brightness: 92 },
  dream: { ...DEFAULT_FILTERS, blur: 1, brightness: 108, saturate: 115 },
  invert: { ...DEFAULT_FILTERS, invert: 100 },
};

export function buildFilterString(f) {
  return `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturate}%) grayscale(${f.grayscale}%) sepia(${f.sepia}%) hue-rotate(${f.hueRotate}deg) blur(${f.blur}px) invert(${f.invert}%)`;
}

export default function FilterPanel({ filters, setFilters }) {
  useEffect(() => {}, []);

  const update = (k, v) => setFilters({ ...filters, [k]: Number(v) });

  return (
    <div className="border border-white/10 p-4 bg-[color:var(--surface)]" data-testid="filter-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2"><Sliders size={14} /><span className="label !mb-0">Filters</span></div>
        <button className="btn ghost !text-[10px] !py-1 !px-2" onClick={() => setFilters({ ...DEFAULT_FILTERS })} data-testid="filter-reset">
          <RotateCcw size={11}/>reset
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {Object.keys(PRESETS).map((p) => (
          <button
            key={p}
            onClick={() => setFilters({ ...PRESETS[p] })}
            className="tag-chip"
            data-testid={`filter-preset-${p}`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {[
          ["brightness", 0, 200, "%"],
          ["contrast", 0, 200, "%"],
          ["saturate", 0, 300, "%"],
          ["grayscale", 0, 100, "%"],
          ["sepia", 0, 100, "%"],
          ["hueRotate", 0, 360, "°"],
          ["blur", 0, 10, "px"],
        ].map(([key, min, max, unit]) => (
          <div key={key}>
            <div className="flex justify-between text-[10px] mono uppercase tracking-widest text-[color:var(--text-muted)] mb-1">
              <span>{key}</span><span>{filters[key]}{unit}</span>
            </div>
            <input
              type="range" min={min} max={max} value={filters[key]}
              onChange={(e) => update(key, e.target.value)}
              className="scrubber"
              data-testid={`filter-slider-${key}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
