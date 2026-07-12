import { API_BASE_URL } from './config.js';

export class ApiError extends Error {
  constructor(message, status = 0, cause = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.cause = cause;
  }
}

async function readJson(response) {
  return response.json().catch(() => ({}));
}

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch (cause) {
    throw new ApiError(
      'No se pudo establecer comunicación con el servicio.',
      0,
      cause
    );
  }

  const data = await readJson(response);

  if (!response.ok) {
    throw new ApiError(
      data.error || `El servicio respondió con estado ${response.status}.`,
      response.status
    );
  }

  return data;
}

export function login(username, password) {
  return request('/api/v1/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });
}

export function factorize(token, matrix, mode) {
  return request('/api/v1/qr', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ matrix, mode }),
  });
}

export async function checkReadiness(signal) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/ready`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });
  } catch (cause) {
    throw new ApiError(
      'Los servicios todavía no están disponibles.',
      0,
      cause
    );
  }

  const data = await readJson(response);

  return {
    ready: response.ok && data.status === 'ready',
    status: response.status,
    data,
  };
}

export async function warmupServices(signal) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/warmup`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });
  } catch (cause) {
    throw new ApiError(
      'No se pudo completar la preparación de los servicios.',
      0,
      cause
    );
  }

  const data = await readJson(response);

  return {
    ready: response.ok && data.status === 'ready',
    status: response.status,
    data,
  };
}

export function isTransientServiceError(error) {
  return (
    error instanceof ApiError &&
    [0, 502, 503, 504].includes(error.status)
  );
}