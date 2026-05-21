import { useState, useRef, useEffect } from "react";
import api from "@/api";
import { X } from "lucide-react";

export function CategoryTagInput({ label, color, value, onChange, placeholder }) {
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!input.trim()) { setSuggestions([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.get("/tags", { params: { q: input.trim().toLowerCase(), limit: 8 } });
        const filtered = (data || []).filter((t) => !value.includes(t.name));
        setSuggestions(filtered);
        setOpen(filtered.length > 0);
      } catch { /* ignore */ }
    }, 180);
  }, [input, value]);

  useEffect(() => {
    const onDocClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const add = (raw) => {
    const t = (raw ?? input).trim().toLowerCase().replace(/\s+/g, "_");
    if (t && !value.includes(t)) onChange([...value, t]);
    setInput(""); setSuggestions([]); setOpen(false);
  };
  const remove = (t) => onChange(value.filter((x) => x !== t));

  return (
    <div data-testid={`tagcat-${label.toLowerCase()}`} ref={wrapRef}>
      <label className="label flex items-center">
        <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0 mr-3" style={{ background: color }} />
        {label}
      </label>
      <div className="relative">
        <div className="flex gap-2">
          <input
            className="input flex-1 text-sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); add(); }
              else if (e.key === "Escape") { setOpen(false); }
            }}
            placeholder={placeholder}
            data-testid={`tagcat-input-${label.toLowerCase()}`}
          />
          <button type="button" onClick={() => add()} className="btn !text-[10px]" data-testid={`tagcat-add-${label.toLowerCase()}`}>Add</button>
        </div>
        {open && suggestions.length > 0 && (
          <div className="absolute z-30 left-0 right-0 mt-1 glass border border-white/15 max-h-60 overflow-y-auto" data-testid={`tagcat-suggestions-${label.toLowerCase()}`}>
            {suggestions.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => add(t.name)}
                className="w-full px-3 py-2 text-left hover:bg-white/5 flex items-center justify-between text-sm"
                data-testid={`tagcat-suggest-${t.name}`}
              >
                <span style={{ color }}>{t.name}</span>
                <span className="mono text-[10px] opacity-50">{t.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {value.map((t) => (
          <span key={t} className="tag-chip" style={{ borderColor: color, color }}>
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
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) { setSuggestions([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.get("/users/search/autocomplete", { params: { q: q.trim().toLowerCase().replace(/^@/, "") } });
        const filtered = data.filter((u) => !value.some((v) => v.toLowerCase().replace(/^@/, "") === u.username));
        setSuggestions(filtered);
        setOpen(true);
      } catch { /* ignore */ }
    }, 180);
  }, [q, value]);

  useEffect(() => {
    const onDocClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const pickAccount = (u) => {
    if (!value.includes(u.username)) onChange([...value, u.username]);
    setQ(""); setSuggestions([]); setOpen(false);
  };
  const addAsTyped = () => {
    const v = q.trim().replace(/^@/, "");
    if (v && !value.includes(v)) onChange([...value, v]);
    setQ(""); setSuggestions([]); setOpen(false);
  };
  const remove = (u) => onChange(value.filter((x) => x !== u));

  return (
    <div data-testid="featured-picker" ref={wrapRef}>
      <label className="label flex items-center">
        <span className="inline-block w-2.5 h-2.5 rounded-full bg-[color:var(--accent)] shrink-0 mr-3" />
        Featured / credited
      </label>
      <p className="text-[10px] mono text-[color:var(--text-muted)] mb-2">
        Type a name — existing accounts show in a dropdown (click to pick). Anything else is added as text-only credit.
      </p>
      <div className="relative">
        <div className="flex gap-2">
          <input
            className="input flex-1 text-sm"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); addAsTyped(); }
              else if (e.key === "Escape") { setOpen(false); }
            }}
            placeholder="search or type new name…"
            data-testid="featured-input"
          />
          <button type="button" onClick={addAsTyped} className="btn !text-[10px]" data-testid="featured-add-typed">Add</button>
        </div>
        {open && suggestions.length > 0 && (
          <div className="absolute z-30 left-0 right-0 mt-1 glass border border-white/15 max-h-60 overflow-y-auto" data-testid="featured-suggestions">
            <p className="px-3 py-1.5 text-[9px] mono uppercase tracking-widest text-[color:var(--text-muted)] border-b border-white/10">Matching accounts — click to add</p>
            {suggestions.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => pickAccount(u)}
                className="w-full px-3 py-2 text-left hover:bg-white/5 flex items-center gap-3 text-sm"
                data-testid={`featured-suggestion-${u.username}`}
              >
                <div className="w-7 h-7 bg-[color:var(--surface-hover)] flex items-center justify-center text-xs overflow-hidden">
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
            @{u.replace(/^@/, "")}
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
  artist: "#f472b6",
  studio: "#60a5fa",
  copyright: "#a78bfa",
  star: "#34d399",
  general: "#e5e5e5",
};
