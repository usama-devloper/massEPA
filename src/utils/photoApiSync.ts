import { apiRequest } from '../services/api';

/**
 * Uploads a photo to the backend API.
 * Returns the server's file URL.
 */
export async function uploadPhotoToAPI(
  file: File,
  scope: string,
  category: string,
  roomId?: string | null,
  floorKey?: string | null,
  auditId?: string | null
): Promise<string> {
  // 1. Resolve active audit id
  let targetAuditId = auditId || localStorage.getItem('active_audit_id') || localStorage.getItem('mepa_active_audit_id');

  // Try direct upload if auditId is known
  if (targetAuditId) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (scope) formData.append('scope', scope);
      if (category) formData.append('category', category);
      if (roomId) formData.append('room_id', roomId);
      if (floorKey) formData.append('floor_key', floorKey);

      const response = await apiRequest(`/api/audits/${targetAuditId}/photos`, {
        method: 'POST',
        body: formData,
      });
      if (response && response.file_url) {
        return response.file_url;
      }
    } catch (directErr) {
      console.warn('[uploadPhotoToAPI] Direct upload failed, falling back to audit search:', directErr);
    }
  }

  const audits = await apiRequest('/api/audits', { method: 'GET' });
  if (!Array.isArray(audits) || audits.length === 0) {
    throw new Error('No active audit found');
  }

  let activeAudit = null;

  if (targetAuditId) {
    activeAudit = audits.find((a: any) => a.id === targetAuditId);
  }

  if (!activeAudit) {
    let localAddress = '';
    try {
      const alg = localStorage.getItem('algemeenData');
      if (alg) {
        const parsed = JSON.parse(alg);
        localAddress = (parsed.street || parsed.address || parsed.city || '').toLowerCase().trim();
      }
    } catch { }

    if (localAddress) {
      activeAudit = audits.find((a: any) => {
        const addr = (a.building_details?.adres || a.client?.address || '').toLowerCase().trim();
        return addr.includes(localAddress) || localAddress.includes(addr);
      });
    }
  }

  if (!activeAudit) {
    activeAudit = audits[0];
  }
  if (activeAudit?.id) {
    localStorage.setItem('active_audit_id', activeAudit.id);
    localStorage.setItem('mepa_active_audit_id', activeAudit.id);
  }

  // 2. Prepare multipart form data
  const formData = new FormData();
  formData.append('file', file);
  if (scope) formData.append('scope', scope);
  if (category) formData.append('category', category);
  if (roomId) formData.append('room_id', roomId);
  if (floorKey) formData.append('floor_key', floorKey);

  // 3. Post to API
  const response = await apiRequest(`/api/audits/${activeAudit.id}/photos`, {
    method: 'POST',
    body: formData,
  });

  return response.file_url;
}

/**
 * Resolves the active audit ID using preferences, localStorage, or matching addresses.
 */
export async function resolveActiveAuditId(preferredAuditId?: string | null, fallbackAddress?: string | null): Promise<string | null> {
  let targetAuditId = preferredAuditId || localStorage.getItem('active_audit_id') || localStorage.getItem('mepa_active_audit_id');
  if (targetAuditId && !targetAuditId.startsWith('cli_') && targetAuditId !== 'default') {
    return targetAuditId;
  }
  try {
    const audits = await apiRequest('/api/audits', { method: 'GET' });
    if (Array.isArray(audits) && audits.length > 0) {
      if (fallbackAddress) {
        const clean = fallbackAddress.toLowerCase().trim();
        const matched = audits.find((a: any) => {
          const addr = (a.building_details?.adres || a.client?.address || '').toLowerCase().trim();
          return clean && addr && (addr.includes(clean) || clean.includes(addr));
        });
        if (matched) return matched.id;
      }
      return audits[0].id;
    }
  } catch (err) {
    console.warn('[resolveActiveAuditId] Failed to resolve audit ID:', err);
  }
  return null;
}

/**
 * Deletes a photo from the backend API using its URL or photo ID.
 */
export async function deletePhotoFromAPI(url: string): Promise<void> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return; // Ignore local/unsaved photos
  }
  try {
    let photoId = '';
    // Handle /api/photos/{id}/file or /api/photos/{id}
    if (url.includes('/api/photos/')) {
      const parts = url.split('/');
      const idx = parts.indexOf('photos');
      if (idx !== -1 && parts[idx + 1] && parts[idx + 1] !== 'file') {
        photoId = parts[idx + 1].split('?')[0];
      }
    }
    // Handle filename like /uploads/photos/folder/{id}.jpg
    if (!photoId) {
      const filename = url.split('/').pop() || '';
      photoId = filename.split('.')[0].split('?')[0];
    }
    if (photoId && photoId !== 'file') {
      await apiRequest(`/api/photos/${photoId}`, { method: 'DELETE' });
    }
  } catch (err) {
    console.error('Failed to delete photo from API:', err);
  }
}

/**
 * Resolves local Data URLs (Base64) or appends the API host to absolute server paths.
 */
export function getPhotoDisplayUrl(url: string): string {
  if (!url) return '';
  if (
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('http:') ||
    url.startsWith('https:')
  ) {
    return url;
  }

  const host = typeof window !== 'undefined' && window.location.hostname
    ? `${window.location.protocol}//${window.location.hostname}:8000`
    : 'http://localhost:8000';
  const isDevPort = typeof window !== 'undefined' && Boolean(
    window.location.port &&
    window.location.port !== '8000' &&
    window.location.port !== '80' &&
    window.location.port !== '443'
  );

  // If already a relative uploads or api path
  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    const clean = url.startsWith('/') ? url : `/${url}`;
    return isDevPort ? `${host}${clean}` : clean;
  }
  if (url.startsWith('/api/') || url.startsWith('api/')) {
    const clean = url.startsWith('/') ? url : `/${url}`;
    return isDevPort ? `${host}${clean}` : clean;
  }

  // Handle /api/photos/ID/file format
  if (url.includes('/api/photos/')) {
    const parts = url.split('/');
    const fileIdx = parts.indexOf('photos');
    if (fileIdx !== -1 && parts[fileIdx + 1]) {
      const photoId = parts[fileIdx + 1];
      const clean = `/api/photos/${photoId}/file`;
      return isDevPort ? `${host}${clean}` : clean;
    }
  }

  // Extract photo ID from relative URL
  const filename = url.split('/').pop() || '';
  const photoId = filename.split('.')[0];
  if (photoId && photoId !== 'file' && photoId.length > 5) {
    const clean = `/api/photos/${photoId}/file`;
    return isDevPort ? `${host}${clean}` : clean;
  }

  const clean = url.startsWith('/') ? url : `/${url}`;
  return isDevPort ? `${host}${clean}` : clean;
}

export async function urlToFile(url: string, filename: string): Promise<File | null> {
  if (!url || url.includes('/uploads/photos/')) return null;

  // 1. Data URL (Base64)
  if (url.startsWith('data:')) {
    try {
      const arr = url.split(',');
      if (arr.length < 2) return null;
      const mimeMatch = arr[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return new File([u8arr], filename, { type: mime });
    } catch (e) {
      console.error('Failed to convert base64 to File:', e);
      return null;
    }
  }

  // 2. Blob URL or Local HTTP/HTTPS URL
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const mime = blob.type || 'image/jpeg';
    return new File([blob], filename, { type: mime });
  } catch (e) {
    console.error('Failed to fetch blob URL to File:', e);
    return null;
  }
}

/**
 * Synchronizes unsaved offline IndexedDB/localStorage photos and house design room selections
 * from the mobile/browser client up to the backend server and PostgreSQL database.
 */
export async function syncLocalDataToServer(): Promise<void> {
  try {
    const audits = await apiRequest('/api/audits', { method: 'GET' });
    if (!Array.isArray(audits) || audits.length === 0) return;

    const targetAuditId = localStorage.getItem('active_audit_id');
    let activeAudit = null;

    if (targetAuditId) {
      activeAudit = audits.find((a: any) => a.id === targetAuditId);
    }

    if (!activeAudit) {
      let localAddress = '';
      try {
        const alg = localStorage.getItem('algemeenData');
        if (alg) {
          const parsed = JSON.parse(alg);
          localAddress = (parsed.street || parsed.address || parsed.city || '').toLowerCase().trim();
        }
      } catch { }

      if (localAddress) {
        activeAudit = audits.find((a: any) => {
          const addr = (a.building_details?.adres || a.client?.address || '').toLowerCase().trim();
          return addr.includes(localAddress) || localAddress.includes(addr);
        });
      }
    }

    if (!activeAudit) {
      activeAudit = audits[0];
    }

    // 1. Sync House Design Room Selections from localStorage
    const rawRoomsMeta = localStorage.getItem('houseDesignPageMeta');
    if (rawRoomsMeta) {
      try {
        const meta = JSON.parse(rawRoomsMeta);
        if (meta && (meta.selectedRooms || meta.selectedCustomRooms)) {
          await apiRequest(`/api/audits/${activeAudit.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              house_design: {
                selectedRooms: meta.selectedRooms || {},
                customRooms: meta.customRooms || {},
                selectedCustomRooms: meta.selectedCustomRooms || {},
                suppressedStandardRooms: meta.suppressedStandardRooms || {}
              }
            })
          });
        }
      } catch (err) {
        console.error('Failed to sync local rooms to API:', err);
      }
    }

    // 2. Sync Offline Base64/Blob Photos from Photo Storage to Server Uploads
    const { loadPhotoCaptureFromStorage, savePhotoCaptureToStorage } = await import('../storage/photoCaptureData');
    const localPhotos = await loadPhotoCaptureFromStorage(activeAudit.id);
    let hasChanges = false;

    // Exterior photos sync
    if (localPhotos && localPhotos.exterior) {
      for (const key of ['voor', 'achter', 'links', 'rechts'] as const) {
        const urlList = localPhotos.exterior[key] || [];
        const newUrlList: string[] = [];
        for (let i = 0; i < urlList.length; i++) {
          const url = urlList[i];
          if (url && !url.includes('/uploads/photos/')) {
            const file = await urlToFile(url, `exterior_${key}_${i + 1}.jpg`);
            if (file) {
              try {
                const serverUrl = await uploadPhotoToAPI(file, 'exterior', key, null, null);
                newUrlList.push(serverUrl);
                hasChanges = true;
                continue;
              } catch (e) {
                console.error(`Failed to upload exterior photo ${key}:`, e);
              }
            }
          }
          newUrlList.push(url);
        }
        localPhotos.exterior[key] = newUrlList;
      }
    }

    // Interior photos sync
    if (localPhotos && localPhotos.interior) {
      for (const roomId of Object.keys(localPhotos.interior)) {
        const roomObj = localPhotos.interior[roomId] || {};
        for (const cat of Object.keys(roomObj)) {
          const urlList = roomObj[cat] || [];
          const newUrlList: string[] = [];
          const floorKey = roomId.split('_')[0];
          for (let i = 0; i < urlList.length; i++) {
            const url = urlList[i];
            if (url && !url.includes('/uploads/photos/')) {
              const file = await urlToFile(url, `interior_${roomId}_${cat}_${i + 1}.jpg`);
              if (file) {
                try {
                  const serverUrl = await uploadPhotoToAPI(file, 'interior', cat, roomId, floorKey);
                  newUrlList.push(serverUrl);
                  hasChanges = true;
                  continue;
                } catch (e) {
                  console.error(`Failed to upload interior photo ${roomId} ${cat}:`, e);
                }
              }
            }
            newUrlList.push(url);
          }
          roomObj[cat] = newUrlList;
        }
      }
    }

    if (hasChanges) {
      await savePhotoCaptureToStorage(localPhotos, activeAudit.id);
    }
  } catch (err) {
    console.error('Failed to sync IndexedDB local data to server:', err);
  }
}
