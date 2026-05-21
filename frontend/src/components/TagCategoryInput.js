import { useState, useRef, useEffect } from "react";
import api from "@/api";
import { X } from "lucide-react";

export function CategoryTagInput({ label, color, value, onChange, placeholder }) {
  const [input, setInput] = useState("");
  const add = () => {
    const t = input.trim().toLowerCase().replace(/\s+/g, "_");
    if (t && !value.includes(t)) onChange([...value, t]);
    setInput("");
  };
  const remove = (t) => onChange(value.filter((x) => x !== t));
  return (
    <div data-testid={`tagcat-${label.toLowerCase()}`}>
      <label className="label flex items-center">
        <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0 mr-3" style={{ background: color }} />
        {label}
      </label>
      <div className="flex gap-2">
        <input
          className="input flex-1 text-sm"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          data-testid={`tagcat-input-${label.toLowerCase()}`}
        />
        <button type="button" onClick={add} className="btn !text-[10px]" data-testid={`tagcat-add-${label.toLowerCase()}`}>Add</button>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {value.map((t) => (
          <span key={t} className="tag-chip" style={{ borderColor: color, color }} data-testid={`tagcat-chip-${label.toLowerCase()}-${t}`}>
            {t}
            <button type="button" onClick={() => remove(t)} className="ml-2 opacity-60 hover:opacity-100">×</button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function FeaturedUserPicker({ value, onChange }) {
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const timer = useRef(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q) { setSuggestions([]); return; }
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.get("/users/search/autocomplete", { params: { q } });
        setSuggestions(data.filter((u) => !value.includes(u.username)));
      } catch { /* ignore */ }
    }, 200);
  }, [q, value]);

  const pick = (u) => {
    if (!value.includes(u.username)) onChange([...value, u.username]);
    setQ("");
    setSuggestions([]);
  };
  const addRaw = () => {
    const v = q.trim().toLowerCase().replace(/^@/, "");
    if (v && !value.includes(v)) onChange([...value, v]);
    setQ("");
    setSuggestions([]);
  };
  const remove = (u) => onChange(value.filter((x) => x !== u));

  return (
    <div data-testid="featured-picker">
      <label className="label flex items-center">
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-[color:var(--accent)] shrink-0 mr-3" />
        Featured / credited
      </label>
      <p className="text-[10px] mono text-[color:var(--text-muted)] mb-2">
        Existing @accounts get clickable cards. Any other name is added as a text-only credit.
      </p>
      <div className="relative">
        <div className="flex gap-2">
          <input
            className="input flex-1 text-sm"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addRaw(); } }}
            placeholder="@username — autocomplete"
            data-testid="featured-input"
          />
        </div>
        {suggestions.length > 0 && (
          <div className="absolute z-10 left-0 right-0 mt-1 glass border border-white/15 max-h-60 overflow-y-auto" data-testid="featured-suggestions">
            {suggestions.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => pick(u)}
                className="w-full px-3 py-2 text-left hover:bg-white/5 flex items-center gap-3 text-sm"
                data-testid={`featured-suggestion-${u.username}`}
              >
                <div className="w-7 h-7 bg-[color:var(--surface-hover)] flex items-center justify-center text-xs">
                  {u.avatar_url ? <img src={u.avatar_url} alt="" className="w-full h-full object-cover" /> : u.username[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-white">{u.display_name}</p>
                  <p className="mono text-[10px] text-[color:var(--text-muted)]">@{u.username}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {value.map((u) => (
          <span key={u} className="tag-chip border-[color:var(--accent)] text-[color:var(--accent)]">
            @{u}
            <button type="button" onClick={() => remove(u)} className="ml-2 opacity-60 hover:opacity-100" data-testid={`featured-remove-${u}`}>
              <X size={10} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export const TAG_COLORS = {
  artist: "#f472b6",     // pink
  studio: "#60a5fa",     // sky blue
  copyright: "#a78bfa",  // violet
  star: "#34d399",       // green
  general: "#e5e5e5",    // off-white
};
