import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  checkReadiness,
  wakeNodeService,
} from '../api.js';

const NOTICE_AFTER_MS = 2_000;
const INITIAL_CHECK_TIMEOUT_MS = 5_000;
const READY_CHECK_TIMEOUT_MS = 10_000;
const RETRY_INTERVAL_MS = 5_000;
const DELAYED_AFTER_MS = 180_000;

const sleep = (milliseconds) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });

function isTerminalClientError(status) {
  return (
    status >= 400 &&
    status < 500 &&
    ![408, 429].includes(status)
  );
}

async function checkWithTimeout(timeoutMs, controllerRef) {
  const controller = new AbortController();
  controllerRef.current = controller;

  const timer = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await checkReadiness(controller.signal);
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
  const readyController = useRef(null);
  const nodeWakeController = useRef(null);

  const prepare = useCallback(() => {
    // Evita iniciar varias preparaciones al mismo tiempo.
    if (inFlight.current) {
      return inFlight.current;
    }

    const task = (async () => {
      const startedAt = Date.now();

      if (mounted.current) {
        setStatus('checking');
        setShowNotice(false);
      }

      // El aviso solo aparece si la comprobación tarda más de 2 segundos.
      const noticeTimer = window.setTimeout(() => {
        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }
      }, NOTICE_AFTER_MS);

      try {
        /*
         * 1. Comprobación inicial.
         *
         * Si Go y Node ya están despiertos, /ready responde 200.
         * En ese caso terminamos inmediatamente y no llamamos
         * directamente al /health de Node.
         */
        let initialReadiness = null;

        try {
          initialReadiness = await checkWithTimeout(
            INITIAL_CHECK_TIMEOUT_MS,
            readyController
          );
        } catch {
          // Go puede estar suspendido o iniciando.
        }

        if (initialReadiness?.ready) {
          if (mounted.current) {
            setStatus('ready');
            setShowNotice(false);
          }

          return true;
        }

        if (
          initialReadiness &&
          isTerminalClientError(initialReadiness.status)
        ) {
          if (mounted.current) {
            setStatus('failed');
            setShowNotice(true);
          }

          return false;
        }

        /*
         * 2. Los servicios no están listos.
         *
         * Se muestra el aviso y el navegador envía directamente
         * una solicitud al /health público de Node para despertarlo.
         */
        if (mounted.current) {
          setStatus('warming');
          setShowNotice(true);
        }

        const wakeController = new AbortController();
        nodeWakeController.current = wakeController;

        // No usamos esta respuesta para decidir si está listo.
        // /ready de Go seguirá siendo la fuente de verdad.
        void wakeNodeService(wakeController.signal);

        /*
         * 3. Consultar /ready periódicamente.
         *
         * Estas llamadas también mantienen o despiertan Go.
         * Cuando Go confirma que Node responde, devuelve ready.
         */
        while (mounted.current) {
          let readiness = null;

          try {
            readiness = await checkWithTimeout(
              READY_CHECK_TIMEOUT_MS,
              readyController
            );
          } catch {
            // El backend todavía puede estar iniciando.
          }

          if (readiness?.ready) {
            if (mounted.current) {
              setStatus('ready');
              setShowNotice(false);
            }

            nodeWakeController.current?.abort();
            nodeWakeController.current = null;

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

            nodeWakeController.current?.abort();
            nodeWakeController.current = null;

            return false;
          }

          /*
           * Después de tres minutos deja de consultar automáticamente.
           * No se muestra como error técnico; queda disponible Reintentar.
           */
          if (
            Date.now() - startedAt >= DELAYED_AFTER_MS
          ) {
            if (mounted.current) {
              setStatus('delayed');
              setShowNotice(true);
            }

            nodeWakeController.current?.abort();
            nodeWakeController.current = null;

            return false;
          }

          await sleep(RETRY_INTERVAL_MS);
        }

        return false;
      } finally {
        window.clearTimeout(noticeTimer);

        readyController.current?.abort();
        readyController.current = null;

        nodeWakeController.current?.abort();
        nodeWakeController.current = null;

        inFlight.current = null;
      }
    })();

    inFlight.current = task;
    return task;
  }, []);

  useEffect(() => {
    mounted.current = true;

    // Se ejecuta automáticamente al abrir o recargar la aplicación.
    prepare();

    return () => {
      mounted.current = false;
      readyController.current?.abort();
      nodeWakeController.current?.abort();
    };
  }, [prepare]);

  return {
    status,
    showNotice,
    prepare,
  };
}