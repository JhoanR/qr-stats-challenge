import { useState } from 'react';
import { useServiceReadiness } from './hooks/useServiceReadiness.js';
import AuthBar from './components/AuthBar.jsx';
import MatrixEditor from './components/MatrixEditor.jsx';
import Matrix from './components/Matrix.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import {
  factorize,
  isTransientServiceError,
} from './api.js';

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
  const {
    status: serviceStatus,
    showNotice,
    prepare: prepareServices,
  } = useServiceReadiness();
  const serviceFailed = serviceStatus === 'failed';
  const serviceDelayed = serviceStatus === 'delayed';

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

      let data;

      try {
        data = await factorize(token, parsed, mode);
      } catch (requestError) {
        if (!isTransientServiceError(requestError)) {
          throw requestError;
        }

        const ready = await prepareServices();

        if (!ready) {
          throw new Error(
            'No fue posible iniciar los servicios. Pulsa Reintentar.'
          );
        }

        // La operación es de cálculo y puede repetirse de forma segura.
        data = await factorize(token, parsed, mode);
      }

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
        <AuthBar
          token={token}
          onToken={setToken}
          disabled={serviceStatus !== 'ready'}
        />
      </header>

      {showNotice && (
        <div
          className={`service-notice ${
            serviceFailed ? 'service-notice-error' : ''
          }`}
          role="status"
          aria-live="polite"
        >
          <div>
            <strong>
              {serviceFailed
                ? 'No fue posible verificar los servicios.'
                : serviceDelayed
                  ? 'Los servicios siguen iniciando…'
                  : 'Preparando servicios gratuitos…'}
            </strong>

            <p>
              {serviceFailed
                ? 'El servicio respondió con un error no recuperable. Revisa la configuración del despliegue.'
                : serviceDelayed
                  ? 'Render está tardando más de lo habitual. La comprobación continúa automáticamente.'
                  : 'La primera carga puede tardar alrededor de un minuto.'}
            </p>
          </div>

          {serviceFailed && (
            <button
              className="btn btn-ghost"
              type="button"
              onClick={prepareServices}
            >
              Reintentar
            </button>
          )}
        </div>
      )}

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
            <button
              className="btn btn-primary"
              onClick={run}
              disabled={loading || serviceStatus !== 'ready'}
            >
              {loading
                ? 'Calculando…'
                : serviceStatus !== 'ready'
                  ? 'Preparando…'
                  : 'Factorizar'}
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
