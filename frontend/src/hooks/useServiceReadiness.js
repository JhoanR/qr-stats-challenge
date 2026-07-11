import { useCallback, useEffect, useRef, useState } from 'react';
import { checkReadiness } from '../api.js';

const sleep = (milliseconds) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export function useServiceReadiness() {
  const [status, setStatus] = useState('checking');
  const [showNotice, setShowNotice] = useState(false);

  const inFlight = useRef(null);
  const mounted = useRef(true);

  const prepare = useCallback(() => {
    if (inFlight.current) {
      return inFlight.current;
    }

    const task = (async () => {
      if (mounted.current) {
        setStatus('checking');
        setShowNotice(false);
      }

      // Evita mostrar el mensaje cuando los servicios responden rápido.
      const noticeTimer = window.setTimeout(() => {
        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }
      }, 1200);

      const deadline = Date.now() + 90_000;

      try {
        while (Date.now() < deadline) {
          const controller = new AbortController();

          const attemptTimer = window.setTimeout(
            () => controller.abort(),
            10_000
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
          } catch {
            // Un servicio gratuito puede fallar mientras está iniciando.
          } finally {
            window.clearTimeout(attemptTimer);
          }

          if (mounted.current) {
            setStatus('warming');
            setShowNotice(true);
          }

          await sleep(4000);
        }

        if (mounted.current) {
          setStatus('failed');
          setShowNotice(true);
        }

        return false;
      } finally {
        window.clearTimeout(noticeTimer);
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
    };
  }, [prepare]);

  return {
    status,
    showNotice,
    prepare,
  };
}