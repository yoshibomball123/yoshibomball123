export default function TagChip({ tag, active, exclude, onClick, removable, onRemove }) {
  const cls = `tag-chip ${active ? "active" : ""} ${exclude ? "exclude" : ""}`;
  return (
    <span className={cls} onClick={onClick} data-testid={`tag-chip-${tag}`}>
      {exclude ? "−" : ""}{tag}
      {removable && (
        <button onClick={(e) => { e.stopPropagation(); onRemove?.(); }} className="ml-2 opacity-60 hover:opacity-100" data-testid={`tag-remove-${tag}`}>×</button>
      )}
    </span>
  );
}
