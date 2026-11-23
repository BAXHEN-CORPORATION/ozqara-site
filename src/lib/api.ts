import { useEffect, useState } from 'react';
export async function api<T>(
  url: string,
  data?: unknown,
  headers?: Record<string, string>
): Promise<T> {
  const response = await fetch(url, {
    method: data === undefined ? 'GET' : 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...headers },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(result.error || 'Não foi possível concluir. Tente novamente.');
  return result;
}
let session: Promise<{ csrf: string; demo: boolean }> | null = null;
export function operator<T>(url: string, data?: unknown): Promise<T> {
  session ??= api<{ csrf: string; demo: boolean }>('/api/operator/bootstrap');
  return session
    .then((value) => api<T>(url, data, { 'X-Ozqara-Csrf': value.csrf }))
    .catch((error) => {
      session = null;
      throw error;
    });
}
export function useResource<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!url) return;
    let active = true;
    setError('');
    api<T>(url)
      .then((value) => {
        if (active) setData(value);
      })
      .catch((failure: Error) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [url, version]);
  return { data, setData, error, refresh: () => setVersion((value) => value + 1) };
}
export function useQuery(key: string): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const explicit = url.searchParams.get(key);
    const parts = url.pathname.split('/').filter(Boolean);
    setValue(
      explicit ??
        ((key === 'id' && parts.length >= 2) || (key === 'assunto' && parts.length === 2)
          ? decodeURIComponent(parts.at(-1) ?? '')
          : '')
    );
  }, [key]);
  return value;
}
export const storyUrl = (id: string) => `/edicoes/edicao-01/${encodeURIComponent(id)}/`;
export const personUrl = (id: string) => `/pessoas/${encodeURIComponent(id)}/`;
