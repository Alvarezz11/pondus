import { getLang, t } from './i18n.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(method, url, body) {
  let res;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    res = await fetch('/api' + url, {
      signal: ctrl.signal,
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json', 'X-Pondus': '1', 'X-Lang': getLang() } : { 'X-Pondus': '1', 'X-Lang': getLang() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ApiError(0, t(e?.name === 'AbortError'
      ? 'El servidor ha tardado demasiado en responder. Inténtalo de nuevo.'
      : 'Sin conexión con el servidor. Revisa tu conexión a Internet.'));
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try { data = await res.json(); } catch { /* vacío */ }
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) window.dispatchEvent(new Event('pondus:unauthorized'));
    throw new ApiError(res.status, data?.error ? t(data.error) : `Error ${res.status}`);
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b = {}) => request('POST', u, b),
  put: (u, b = {}) => request('PUT', u, b),
  patch: (u, b = {}) => request('PATCH', u, b),
  del: (u, b) => request('DELETE', u, b),
};
