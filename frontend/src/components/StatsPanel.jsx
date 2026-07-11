function fmt(v) {
  const r = Math.round(v * 1e6) / 1e6;
  return Number.isInteger(r) ? String(r) : r.toFixed(4);
}

function Badge({ label, on }) {
  return <span className={`badge ${on ? 'badge-on' : 'badge-off'}`}>{label}: {on ? 'sí' : 'no'}</span>;
}

export default function StatsPanel({ stats }) {
  const items = [
    { k: 'Máximo', v: fmt(stats.max) },
    { k: 'Mínimo', v: fmt(stats.min) },
    { k: 'Promedio', v: fmt(stats.average) },
    { k: 'Suma', v: fmt(stats.sum) },
  ];
  return (
    <div className="stats">
      <div className="stats-grid">
        {items.map((it) => (
          <div className="stat" key={it.k}>
            <span className="stat-k">{it.k}</span>
            <span className="stat-v">{it.v}</span>
          </div>
        ))}
      </div>
      <div className="diag-row">
        <span className="diag-title">¿Diagonal?</span>
        <Badge label="Q" on={stats.diagonal.Q} />
        <Badge label="R" on={stats.diagonal.R} />
        <Badge label="Alguna" on={stats.diagonal.any} />
      </div>
    </div>
  );
}
