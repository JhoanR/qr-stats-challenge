function fmt(v) {
  if (Object.is(v, -0)) v = 0;
  const r = Math.round(v * 1e6) / 1e6;
  return Number.isInteger(r) ? String(r) : r.toFixed(4);
}

export default function Matrix({ label, data, accent }) {
  const rows = data.length;
  const cols = data[0]?.length || 0;
  return (
    <div className="matrix" style={{ '--m-accent': accent }}>
      <div className="matrix-head">
        <span className="matrix-label">{label}</span>
        <span className="matrix-dims">{rows} × {cols}</span>
      </div>
      <div className="readout" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {data.map((row, i) =>
          row.map((v, j) => (
            <span key={`${i}-${j}`} className={`ro-cell ${i === j ? 'ro-diag' : ''}`}>
              {fmt(v)}
            </span>
          )),
        )}
      </div>
    </div>
  );
}
