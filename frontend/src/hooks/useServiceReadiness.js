import { useCallback, useEffect, useRef, useState } from 'react';
import { checkReadiness } from '../api.js';

const NOTICE_AFTER_MS = 1_200;
const DELAYED_AFTER_MS = 90_000;
const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_INTERVAL_MS = 5_000;

const sleep = (milliseconds) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function isTerminalStatus(status) {
  if (status < 400 || status >= 500) {
    return false;
  }

  // Estos estados pueden recuperarse esperando.
  return status !== 408 && status !== 429;
}

export function useServiceReadiness() {
  const [status, setStatus] = useState('checking');
  const [showNotice, setShowNotice] = useState(false);

  const mounted = useRef(true);
  const inFlight = useRef(null);
  const activeController = useRef(null);

  const prepare = useCallback(() => {
    // Evita iniciar varias comprobaciones simultáneas.
    if (inFlight.current) {
      return inFlight.current;
    }

    const task = (async () => {
      const startedAt = Date.now();

      if (mounted.current) {
        setStatus('checking');
        setShowNotice(false);
      }

      const noticeTimer = window.setTimeout(() => {
        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }
      }, NOTICE_AFTER_MS);

      try {
        // No existe un límite global de espera.
        // La comprobación continúa hasta estar listo,
        // encontrar un error definitivo o desmontar el componente.
        while (mounted.current) {
          const elapsed = Date.now() - startedAt;

          if (elapsed >= DELAYED_AFTER_MS) {
            setStatus('delayed');
            setShowNotice(true);
          }

          const controller = new AbortController();
          activeController.current = controller;

          const requestTimer = window.setTimeout(
            () => controller.abort(),
            REQUEST_TIMEOUT_MS
          );

          try {
            const readiness = await checkReadiness(controller.signal);

            if (readiness.ready) {
              if (mounted.current) {
                setStatus('ready');
                setShowNotice(false);
              }

              return true;
            }

            // Un 503 significa que Node continúa iniciando.
            // Los errores 5xx se consideran transitorios.
            if (isTerminalStatus(readiness.status)) {
              if (mounted.current) {
                setStatus('failed');
                setShowNotice(true);
              }

              return false;
            }
          } catch {
            // Timeout, error de red o servicio dormido:
            // se consideran condiciones transitorias.
          } finally {
            window.clearTimeout(requestTimer);

            if (activeController.current === controller) {
              activeController.current = null;
            }
          }

          if (
            mounted.current &&
            Date.now() - startedAt < DELAYED_AFTER_MS
          ) {
            setStatus('warming');
            setShowNotice(true);
          }

          await sleep(RETRY_INTERVAL_MS);
        }

        return false;
      } finally {
        window.clearTimeout(noticeTimer);
        activeController.current = null;
        inFlight.current = null;
      }
    })();

    inFlight.current = task;
    return task;
  }, []);

  useEffect(() => {
    mounted.current = true;
    prepare();

    return () => {
      mounted.current = false;
      activeController.current?.abort();
    };
  }, [prepare]);

  return {
    status,
    showNotice,
    prepare,
  };
}