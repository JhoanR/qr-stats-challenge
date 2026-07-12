const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
const rawNodeUrl = import.meta.env.VITE_NODE_URL?.trim();

if (!rawApiUrl) {
  throw new Error(
    'VITE_API_URL no está configurada. ' +
      'Revisa el entorno local o la configuración de Render.'
  );
}

if (!rawNodeUrl) {
  throw new Error(
    'VITE_NODE_URL no está configurada. ' +
      'Revisa el entorno local o la configuración de Render.'
  );
}

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');
export const NODE_BASE_URL = rawNodeUrl.replace(/\/+$/, '');