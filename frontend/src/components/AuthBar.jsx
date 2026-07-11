import { useState } from 'react';
import { login } from '../api.js';

export default function AuthBar({ token, onToken, disabled = false }) {
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('demo');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function connect() {
    setBusy(true);
    setError('');
    try {
      const data = await login(username, password);
      onToken(data.token);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authbar">
      <div className="authbar-status">
        <span className={`dot ${token ? 'dot-ok' : 'dot-off'}`} />
        <span className="authbar-label">{token ? 'Autenticado' : 'Sin autenticar'}</span>
        {token && <code className="token">{token.slice(0, 16)}…</code>}
      </div>
      <div className="authbar-form">
        <input
          className="field"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="usuario"
          aria-label="usuario"
          disabled={busy || disabled}
        />
        <input
          className="field"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="clave"
          aria-label="clave"
        />
        <button
          className="btn btn-ghost"
          type="button"
          onClick={connect}
          disabled={busy || disabled}
        >
          {busy
            ? 'Conectando…'
            : disabled
              ? 'Preparando…'
              : token
                ? 'Reconectar'
                : 'Conectar'}
        </button>
      </div>
      {error && <p className="msg msg-error authbar-msg">{error}</p>}
    </div>
  );
}
