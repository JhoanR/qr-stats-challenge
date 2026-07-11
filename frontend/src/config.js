const rawApiUrl = import.meta.env.VITE_API_URL?.trim();

if (!rawApiUrl) {
  throw new Error(
    'VITE_API_URL no está configurada. ' +
    'En local crea frontend/.env.development.local; ' +
    'en producción revisa la configuración de Render.'
  );
}

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');