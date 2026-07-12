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
const WARMUP_RETRY_DELAY_MS = 3_000;
const MAX_WARMUP_ATTEMPTS = 2;

const sleep = (milliseconds) =>
  new Promise((resolve) =>
    window.setTimeout(resolve, milliseconds)
  );

function isTerminalClientError(status) {
  return (
    status >= 400 &&
    status < 500 &&
    ![408, 429].includes(status)
  );
}

async function executeWithTimeout(
  operation,
  timeoutMs,
  controllerRef
) {
  const controller = new AbortController();
  controllerRef.current = controller;

  const timer = window.setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    return await operation(controller.signal);
  } finally {
    window.clearTimeout(timer);

    if (controllerRef.current === controller) {
      controllerRef.current = null;
    }
  }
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
        // Comprobación rápida: si ambos servicios están activos,
        // la aplicación se habilita sin mostrar el aviso.
        let readiness = null;

        try {
          readiness = await executeWithTimeout(
            checkReadiness,
            QUICK_CHECK_TIMEOUT_MS,
            activeController
          );
        } catch {
          // Go puede estar despertando.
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

        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }

        // Hasta dos intentos automáticos de calentamiento.
        for (
          let attempt = 1;
          attempt <= MAX_WARMUP_ATTEMPTS;
          attempt += 1
        ) {
          if (!mounted.current) {
            return false;
          }

          if (attempt > 1) {
            await sleep(WARMUP_RETRY_DELAY_MS);
          }

          let warmup = null;

          try {
            warmup = await executeWithTimeout(
              warmupServices,
              WARMUP_TIMEOUT_MS,
              activeController
            );
          } catch {
            // Timeout o error de red transitorio.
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
        }

        // Los dos intentos terminaron sin un error definitivo.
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