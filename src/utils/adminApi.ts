let inMemoryCsrfToken: string | null = null;
let cachedSession: AdminSessionResponse | null = null;
let cachedSessionAt = 0;
const SESSION_CACHE_TTL_MS = 60_000;
let unauthorizedHandler: (() => void) | null = null;

export function setAdminCsrfToken(token: string | null) {
  inMemoryCsrfToken = token;
}

export function getAdminCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function setCachedAdminSession(session: AdminSessionResponse | null) {
  cachedSession = session;
  cachedSessionAt = session ? Date.now() : 0;
  setAdminCsrfToken(session?.csrfToken || null);
}

export function getCachedAdminSession(): AdminSessionResponse | null {
  if (!cachedSession) return null;
  if (Date.now() - cachedSessionAt > SESSION_CACHE_TTL_MS) {
    cachedSession = null;
    cachedSessionAt = 0;
    return null;
  }
  return cachedSession;
}

export function clearAdminSessionCache() {
  cachedSession = null;
  cachedSessionAt = 0;
  inMemoryCsrfToken = null;
}

export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

export interface AdminSessionResponse {
  authenticated: boolean;
  envConfigured: boolean;
  needsSetup: boolean;
  user: { email: string } | null;
  csrfToken: string | null;
  expiresAt: number | null;
}

export async function adminFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  config?: { skipAuthRedirect?: boolean }
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (isMutation && inMemoryCsrfToken) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api/admin${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  let payload: Record<string, unknown> | null = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = (await res.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }
  }

  if (res.status === 401 && !config?.skipAuthRedirect) {
    clearAdminSessionCache();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  if (!res.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      (res.status === 404
        ? 'Admin login API not found (404). Please redeploy the full project (including api/ and vercel.json) so the backend is active.'
        : `Request failed (${res.status})`);
    throw new AdminApiError(message, res.status);
  }

  return (payload || {}) as T;
}

export async function fetchAdminSession(): Promise<AdminSessionResponse> {
  const data = await adminFetch<AdminSessionResponse>('/auth/session', { method: 'GET' }, { skipAuthRedirect: true });
  setCachedAdminSession(data);
  return data;
}

export async function uploadAdminImage(file: File): Promise<{
  media: {
    id: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    url: string;
    createdAt: string;
  };
}> {
  const formData = new FormData();
  formData.append('file', file);
  return adminFetch('/upload', {
    method: 'POST',
    body: formData,
  });
}
