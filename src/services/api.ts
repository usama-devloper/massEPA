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

export function getPhotoDisplayUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

