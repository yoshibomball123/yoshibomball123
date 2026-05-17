import { useState } from "react";

const FIELDS = [
  { key: "about", label: "About", multiline: true, placeholder: "Short bio paragraph…" },
  { key: "age_or_dob", label: "Age / DOB", placeholder: "e.g. 28 or 1997-03-12" },
  { key: "gender", label: "Gender / pronouns", placeholder: "e.g. she/her" },
  { key: "birthplace", label: "Birthplace", placeholder: "City, Country" },
  { key: "likes", label: "Likes", placeholder: "coffee, slow cinema, …" },
  { key: "interests", label: "Interests", placeholder: "what they're into" },
  { key: "hobbies", label: "Hobbies", placeholder: "film, hiking, …" },
  { key: "links", label: "External links", multiline: true, placeholder: "one per line" },
];

export default function ProfileExtraEditor({ value, onChange }) {
  const update = (k, v) => onChange({ ...(value || {}), [k]: v });
  return (
    <div className="space-y-4 border-t border-white/10 pt-4" data-testid="profile-extra-editor">
      <p className="label !text-[color:var(--text-muted)]">Creator page details</p>
      <div className="auto-grid">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label">{f.label}</label>
            {f.multiline ? (
              <textarea className="input min-h-[70px] text-sm" value={(value && value[f.key]) || ""} onChange={(e) => update(f.key, e.target.value)} placeholder={f.placeholder} data-testid={`pextra-${f.key}`} />
            ) : (
              <input className="input text-sm" value={(value && value[f.key]) || ""} onChange={(e) => update(f.key, e.target.value)} placeholder={f.placeholder} data-testid={`pextra-${f.key}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileExtraDisplay({ data }) {
  if (!data) return null;
  const rows = [
    ["About", data.about],
    ["Age / DOB", data.age_or_dob],
    ["Gender", data.gender],
    ["Birthplace", data.birthplace],
    ["Likes", data.likes],
    ["Interests", data.interests],
    ["Hobbies", data.hobbies],
    ["Links", data.links],
  ].filter(([, v]) => v && String(v).trim());
  if (rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 mt-6 max-w-3xl" data-testid="profile-extra-display">
      {rows.map(([k, v]) => (
        <div key={k} className="border-b border-white/5 pb-2">
          <dt className="label">{k}</dt>
          <dd className="text-sm text-white whitespace-pre-line">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
