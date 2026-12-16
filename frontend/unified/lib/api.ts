const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');

export type PortalRole = 'STUDENT' | 'PARENT' | 'TEACHER' | 'ADMIN';
export const portalRoles: PortalRole[] = ['STUDENT', 'PARENT', 'TEACHER', 'ADMIN'];

export function rolePath(role: PortalRole) { return `/${role.toLowerCase()}`; }
export function loginPath(role: PortalRole) { return `/login/${role.toLowerCase()}`; }
export function roleLabel(role: PortalRole) { return role[0] + role.slice(1).toLowerCase(); }
export function roleFromSlug(slug: string): PortalRole | undefined {
  const role = slug.toUpperCase();
  return portalRoles.find((candidate) => candidate === role);
}

function currentPortalRole(): PortalRole | undefined {
  if (typeof window === 'undefined') return undefined;
  const parts = window.location.pathname.split('/').filter(Boolean);
  return roleFromSlug(parts[0] === 'login' ? parts[1] ?? '' : parts[0] ?? '');
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); this.name = 'ApiError'; }
}

function csrfToken(role?: PortalRole) {
  if (typeof document === 'undefined') return undefined;
  const cookies = document.cookie.split('; ');
  if (role) {
    const cookieName = `caresync.csrf.${role.toLowerCase()}`;
    const value = cookies.find((item) => item.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    if (value) return decodeURIComponent(value);
  }
  const legacy = cookies.find((item) => item.startsWith('caresync.csrf='))?.slice('caresync.csrf='.length);
  return legacy ? decodeURIComponent(legacy) : undefined;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const role = currentPortalRole();
  if (role) headers.set('X-CareSync-Portal', role);
  const method = (init.method || 'GET').toUpperCase();
  if (init.body && !headers.has('Content-Type') && !(typeof FormData !== 'undefined' && init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = csrfToken(role);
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

export async function downloadFile(path: string, filename: string) {
  const headers = new Headers();
  const role = currentPortalRole();
  if (role) headers.set('X-CareSync-Portal', role);
  let response: Response;
  try { response = await fetch(`${API_BASE}${path}`, { headers, credentials: 'include', cache: 'no-store' }); }
  catch { throw new ApiError(0, 'The school API is not reachable. Start the CareSync backend and try again.'); }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(response.status, payload.message || `Download failed (${response.status}).`);
  }
  const objectUrl = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
