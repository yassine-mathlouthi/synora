import { useQuery } from '@tanstack/react-query';
import type {
  OpenAIUsageSummary,
  ResearchRequest,
  RunDetail,
  RunStatus,
  RunSummary,
} from './types';

const baseUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'
).replace(/\/$/, '');

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/research${path}`, {
      ...init,
      ...(init?.body && { headers: { 'Content-Type': 'application/json' } }),
    });
  } catch {
    throw new Error(
      'Research API is unreachable. Check that the backend is running.',
    );
  }
  if (!response.ok) {
    const body: { detail?: unknown } = await response.json().catch(() => ({}));
    const validation = Array.isArray(body.detail) ? body.detail[0] : null;
    throw new Error(
      typeof body.detail === 'string'
        ? body.detail
        : validation && typeof validation.msg === 'string'
          ? `${validation.loc?.at(-1) ?? 'Input'}: ${validation.msg}`
          : `Request failed (${response.status}).`,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const isActive = (status: RunStatus) =>
  status === 'queued' || status === 'running';
export const researchApi = {
  usage: () => api<OpenAIUsageSummary>('/usage'),
  list: (search = '', status = '', offset = 0) =>
    api<RunSummary[]>(
      `?${new URLSearchParams({ q: search, ...(status && { status }), offset: String(offset) })}`,
    ),
  get: (id: string) => api<RunDetail>(`/${encodeURIComponent(id)}`),
  create: (request: ResearchRequest) =>
    api<RunDetail>('', { method: 'POST', body: JSON.stringify(request) }),
  rename: (id: string, title: string) =>
    api<RunSummary>(`/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),
  cancel: (id: string) => api<void>(`/${id}/cancel`, { method: 'POST' }),
  rerun: (id: string) => api<RunDetail>(`/${id}/rerun`, { method: 'POST' }),
  remove: (id: string) => api<void>(`/${id}`, { method: 'DELETE' }),
  eventUrl: (id: string) =>
    `${baseUrl}/research/${encodeURIComponent(id)}/events`,
};

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await fetch(`${baseUrl}/health`, { cache: 'no-store' });
      if (!response.ok || (await response.json()).status !== 'ok')
        throw new Error('Database readiness check failed.');
      return true;
    },
    refetchInterval: 30000,
  });
}
