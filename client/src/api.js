import { useEffect, useState, useCallback } from 'react';

export function getToken() {
  return localStorage.getItem('sonatur_admin_token') || '';
}

export function setToken(token) {
  if (token) localStorage.setItem('sonatur_admin_token', token);
  else localStorage.removeItem('sonatur_admin_token');
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, token, isForm = false, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Impossible de joindre le serveur. Verifiez votre connexion.', 0);
  }
  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken('');
      window.dispatchEvent(new Event('sonatur:unauthorized'));
    }
    throw new ApiError(data?.error || `Erreur du serveur (${res.status}).`, res.status);
  }
  return data;
}

export function adminApi(path, options = {}) {
  return api(`/api/admin${path}`, { ...options, token: getToken() });
}

export function useFetch(path) {
  const [state, setState] = useState({ data: null, loading: Boolean(path), error: null });
  const load = useCallback(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: controller.signal })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ data: null, loading: false, error: err.message });
      });
    return () => controller.abort();
  }, [path]);
  useEffect(() => load(), [load]);
  return { ...state, reload: load };
}
