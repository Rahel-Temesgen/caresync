const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
const PORTAL_ROLE = 'TEACHER' as const;

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); this.name = 'ApiError'; }
}

function csrfToken() {
  if (typeof document === 'undefined') return undefined;
  const cookieName = `caresync.csrf.${PORTAL_ROLE.toLowerCase()}`;
  const value = document.cookie.split('; ').find((item) => item.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
    ?? document.cookie.split('; ').find((item) => item.startsWith('caresync.csrf='))?.slice('caresync.csrf='.length);
  return value ? decodeURIComponent(value) : undefined;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-CareSync-Portal', PORTAL_ROLE);
  const method = (init.method || 'GET').toUpperCase();
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = csrfToken();
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include', cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'The school API is not reachable. Start the CareSync backend and try again.');
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message = Array.isArray(payload.message) ? payload.message.join(', ') : payload.message;
    throw new ApiError(response.status, message || `Request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const apiBaseUrl = API_BASE;
export function portalUrl(role: string) {
  const target = role === 'PARENT' ? process.env.NEXT_PUBLIC_PARENT_URL : role === 'TEACHER' ? process.env.NEXT_PUBLIC_TEACHER_URL : role === 'ADMIN' ? process.env.NEXT_PUBLIC_ADMIN_URL : process.env.NEXT_PUBLIC_STUDENT_URL;
  const fallback = role === 'PARENT' ? 'http://localhost:3001' : role === 'TEACHER' ? 'http://localhost:3002' : role === 'ADMIN' ? 'http://localhost:3003' : 'http://localhost:3000';
  return target || fallback;
}
