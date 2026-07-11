import { useState } from 'react';
import AuthBar from './components/AuthBar.jsx';
import MatrixEditor from './components/MatrixEditor.jsx';
import Matrix from './components/Matrix.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import { factorize } from './api.js';

const EXAMPLES = {
  square: [['12', '-51', '4'], ['6', '167', '-68'], ['-4', '24', '-41']],
  tall: [['1', '2'], ['3', '4'], ['5', '6']],
  identity: [['1', '0', '0'], ['0', '1', '0'], ['0', '0', '1']],
  wide: [['1', '2', '3'], ['4', '5', '6']],
};

export default function App() {
  const [token, setToken] = useState(null);
  const [matrix, setMatrix] = useState(EXAMPLES.square);
  const [mode, setMode] = useState('reduced');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function loadExample(kind) {
    setMatrix(EXAMPLES[kind].map((r) => r.slice()));
    setResult(null);
    setError('');
  }

  async function run() {
    setError('');
    setResult(null);
    if (!token) {
      setError('Conéctate primero para obtener un token.');
      return;
    }
    const parsed = [];
    for (const row of matrix) {
      const nums = [];
      for (const cell of row) {
        const n = Number(cell);
        if (String(cell).trim() === '' || Number.isNaN(n)) {
          setError('Todas las celdas deben ser números.');
          return;
        }
        nums.push(n);
      }
      parsed.push(nums);
    }
    setLoading(true);
    try {
      const data = await factorize(token, parsed, mode);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark">QR</span>
          <div className="brand-text">
            <h1 className="brand-title">Workbench de factorización</h1>
            <p className="brand-sub">Go · QR&nbsp;&nbsp;→&nbsp;&nbsp;Node · estadísticas</p>
          </div>
        </div>
        <AuthBar token={token} onToken={setToken} />
      </header>

      <main className="board">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Entrada</h2>
            <div className="examples">
              <button className="chip" onClick={() => loadExample('square')}>3×3</button>
              <button className="chip" onClick={() => loadExample('tall')}>3×2</button>
              <button className="chip" onClick={() => loadExample('identity')}>Identidad</button>
              <button className="chip chip-warn" onClick={() => loadExample('wide')}>Ancha · 422</button>
            </div>
          </div>

          <MatrixEditor matrix={matrix} setMatrix={setMatrix} disabled={loading} />

          <div className="run-row">
            <label className="mode">
              <span>Modo</span>
              <select value={mode} onChange={(e) => setMode(e.target.value)} disabled={loading}>
                <option value="reduced">reduced</option>
                <option value="full">full</option>
              </select>
            </label>
            <button className="btn btn-primary" onClick={run} disabled={loading}>
              {loading ? 'Calculando…' : 'Factorizar'}
            </button>
          </div>

          {error && <p className="msg msg-error">{error}</p>}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Resultado</h2>
            {result && (
              <span className="pill">
                {result.input.rows} × {result.input.cols} · {result.qr.mode}
              </span>
            )}
          </div>

          {!result && (
            <div className="empty">
              Ingresa una matriz y pulsa <strong>Factorizar</strong> para ver Q, R y las estadísticas.
            </div>
          )}

          {result && (
            <div className="result">
              <div className="matrices">
                <Matrix label="Q" data={result.qr.Q} accent="var(--q)" />
                <Matrix label="R" data={result.qr.R} accent="var(--r)" />
              </div>
              <StatsPanel stats={result.stats} />
            </div>
          )}
        </section>
      </main>

      <footer className="foot">
        Factorización QR · estadísticas de matrices
      </footer>
    </div>
  );
}
