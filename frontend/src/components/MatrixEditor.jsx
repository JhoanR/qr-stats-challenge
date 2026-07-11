export default function MatrixEditor({ matrix, setMatrix, disabled }) {
  const rows = matrix.length;
  const cols = matrix[0]?.length || 0;

  function setCell(i, j, value) {
    const next = matrix.map((r) => r.slice());
    next[i][j] = value;
    setMatrix(next);
  }
  function addRow() {
    setMatrix([...matrix.map((r) => r.slice()), Array(cols).fill('0')]);
  }
  function removeRow() {
    if (rows <= 1) return;
    setMatrix(matrix.slice(0, -1).map((r) => r.slice()));
  }
  function addCol() {
    setMatrix(matrix.map((r) => [...r, '0']));
  }
  function removeCol() {
    if (cols <= 1) return;
    setMatrix(matrix.map((r) => r.slice(0, -1)));
  }

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <span className="dims">{rows} × {cols}</span>
        <div className="editor-controls">
          <button className="chip" onClick={removeRow} disabled={disabled || rows <= 1}>− fila</button>
          <button className="chip" onClick={addRow} disabled={disabled}>+ fila</button>
          <button className="chip" onClick={removeCol} disabled={disabled || cols <= 1}>− col</button>
          <button className="chip" onClick={addCol} disabled={disabled}>+ col</button>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {matrix.map((row, i) =>
          row.map((val, j) => (
            <input
              key={`${i}-${j}`}
              className="cell"
              inputMode="decimal"
              value={val}
              onChange={(e) => setCell(i, j, e.target.value)}
              disabled={disabled}
              aria-label={`celda ${i + 1},${j + 1}`}
            />
          )),
        )}
      </div>
    </div>
  );
}
