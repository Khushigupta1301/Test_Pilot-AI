// Horizontal bars, scaled relative to the largest value in the list.
export default function BarList({ items, formatValue = (v) => v }) {
  const max = Math.max(0, ...items.map((i) => i.value ?? 0));
  return (
    <ul className="bars">
      {items.map((item, idx) => (
        <li key={`${item.label}-${idx}`}>
          <div className="bar-head">
            <span className="bar-label" title={item.label}>{item.label}</span>
            <span className="bar-value">{item.value === null || item.value === undefined ? '' : formatValue(item.value)}</span>
          </div>
          {item.value !== null && item.value !== undefined && (
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${max ? Math.max(3, (item.value / max) * 100) : 0}%`, animationDelay: `${idx * 60}ms` }}
              />
            </div>
          )}
          {item.description && <p className="bar-desc">{item.description}</p>}
        </li>
      ))}
    </ul>
  );
}
