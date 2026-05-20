import { BACKEND_URL } from '@/library/auth/AuthContext';

export async function backendRequest<T>(path: string, options: RequestInit & { token?: string | null } = {}) {
  const { token, headers, ...requestOptions } = options;
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...requestOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new Error(data?.error ?? `Request failed with status ${response.status}`);
  }

  return data as T;
}
