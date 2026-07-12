import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  checkReadiness,
  warmupServices,
} from '../api.js';

const NOTICE_AFTER_MS = 1_200;
const QUICK_CHECK_TIMEOUT_MS = 10_000;
const WARMUP_TIMEOUT_MS = 130_000;

function isTerminalClientError(status) {
  return (
    status >= 400 &&
    status < 500 &&
    ![408, 429].includes(status)
  );
}

export function useServiceReadiness() {
  const [status, setStatus] = useState('checking');
  const [showNotice, setShowNotice] = useState(false);

  const mounted = useRef(true);
  const inFlight = useRef(null);
  const activeController = useRef(null);

  const prepare = useCallback(() => {
    if (inFlight.current) {
      return inFlight.current;
    }

    const task = (async () => {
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
        // 1. Verificación rápida.
        const readyController = new AbortController();
        activeController.current = readyController;

        const readyTimer = window.setTimeout(
          () => readyController.abort(),
          QUICK_CHECK_TIMEOUT_MS
        );

        let readiness = null;

        try {
          readiness = await checkReadiness(
            readyController.signal
          );
        } catch {
          // Go puede estar despertando.
        } finally {
          window.clearTimeout(readyTimer);
        }

        if (readiness?.ready) {
          if (mounted.current) {
            setStatus('ready');
            setShowNotice(false);
          }

          return true;
        }

        if (
          readiness &&
          isTerminalClientError(readiness.status)
        ) {
          if (mounted.current) {
            setStatus('failed');
            setShowNotice(true);
          }

          return false;
        }

        // 2. Calentamiento controlado.
        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }

        const warmupController = new AbortController();
        activeController.current = warmupController;

        const warmupTimer = window.setTimeout(
          () => warmupController.abort(),
          WARMUP_TIMEOUT_MS
        );

        let warmup = null;

        try {
          warmup = await warmupServices(
            warmupController.signal
          );
        } catch {
          // El servicio puede exceder el tiempo habitual.
        } finally {
          window.clearTimeout(warmupTimer);
        }

        if (warmup?.ready) {
          if (mounted.current) {
            setStatus('ready');
            setShowNotice(false);
          }

          return true;
        }

        if (
          warmup &&
          isTerminalClientError(warmup.status)
        ) {
          if (mounted.current) {
            setStatus('failed');
            setShowNotice(true);
          }

          return false;
        }

        // No es un fallo definitivo: permite reintentar.
        if (mounted.current) {
          setStatus('delayed');
          setShowNotice(true);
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