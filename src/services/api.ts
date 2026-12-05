/**
 * Safeguard: Prevent client (bewoner) user accounts from being overwritten by inspector entries.
 * Inspects outgoing audit updates to ensure inspector email/name are never sent in the client payload.
 */
function sanitizeAuditPayload(body: any): any {
  if (!body) return body;
  try {
    const isString = typeof body === 'string';
    const parsed = isString ? JSON.parse(body) : body;
    if (parsed && typeof parsed === 'object') {
      const client = parsed.client;
      const inspector = parsed.inspector;
      if (client && typeof client === 'object') {
        const clientEmail = (client.email || '').trim().toLowerCase();
        const clientName = (client.full_name || '').trim().toLowerCase();
        const inspectorEmail = (inspector?.email || '').trim().toLowerCase();
        const inspectorName = (inspector?.full_name || '').trim().toLowerCase();

        let loggedInEmail = '';
        try {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            const u = JSON.parse(userStr);
            if (u.role !== 'CLIENT') {
              loggedInEmail = (u.email || '').trim().toLowerCase();
            }
          }
        } catch {}

        if (clientEmail && (
          (inspectorEmail && clientEmail === inspectorEmail) ||
          (loggedInEmail && clientEmail === loggedInEmail) ||
          clientEmail.includes('inspector')
        )) {
          console.warn('[SAFEGUARD] Blocked attempt to overwrite client email with inspector identity:', client.email);
          delete client.email;
        }

        if (clientName && (
          (inspectorName && clientName === inspectorName) ||
          clientName.includes('inspector')
        )) {
          console.warn('[SAFEGUARD] Blocked attempt to overwrite client full_name with inspector name:', client.full_name);
          delete client.full_name;
        }
      }
      return isString ? JSON.stringify(parsed) : parsed;
    }
  } catch {}
  return body;
}

// src/services/api.ts

const API_BASE_URL = window.location.hostname ? `${window.location.protocol}//${window.location.hostname}:8000` : 'http://localhost:8000';

export function getAuthToken(): string | null {
  return localStorage.getItem('mass_epa_token');
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('mass_epa_token', token);
  } else {
    localStorage.removeItem('mass_epa_token');
  }
}

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Safeguard: sanitize audit payload before dispatching
  if (endpoint.startsWith('/api/audits') && options.body && (!options.method || ['PUT', 'PATCH', 'POST'].includes(options.method.toUpperCase()))) {
    options = {
      ...options,
      body: sanitizeAuditPayload(options.body),
    };
  }

  const authRole = localStorage.getItem('auth_role') || 'BACKOFFICE';
  headers.set('X-Active-Role', authRole);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson?.detail) {
        errorMessage = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch {
      // Use fallback error message
    }
    throw new Error(errorMessage);
  }

  // Handle empty or JSON responses
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

// Utility to persist selective fields of an installation (flags or photo_url)
export const updateInstallation = async (instId: string, payload: Partial<Record<string, any>>) => {
  // Assuming the backend supports PATCH on /api/installations/:id
  return apiRequest(`/api/installations/${instId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export function getPhotoDisplayUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  let url = rawUrl.replace(/\\/g, '/');
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  
  // Encode # and ? so the browser doesn't interpret them as URL fragments/queries
  // which causes the rest of the filename to be truncated.
  url = url.replace(/#/g, '%23').replace(/\?/g, '%3F').replace(/ /g, '%20');
  
  const pathPrefix = url.includes('/') ? (url.startsWith('/') ? '' : '/') : '/storage/photos/';
  return `${API_BASE_URL}${pathPrefix}${url}`;
}

