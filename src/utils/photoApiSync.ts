import { apiRequest, getPhotoDisplayUrl } from '../services/api';

export { getPhotoDisplayUrl };

export async function uploadPhotoToAPI(
  file: File,
  category: string,
  tag?: string,
  section?: string,
  subKey?: string,
  auditId?: string
): Promise<string> {
  const targetAuditId =
    auditId ||
    (typeof window !== 'undefined'
      ? localStorage.getItem('active_audit_id') || localStorage.getItem('mepa_active_audit_id')
      : null);

  if (!targetAuditId) {
    return URL.createObjectURL(file);
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category);
  if (tag) formData.append('tag', tag);
  if (section) formData.append('section', section);
  if (subKey) formData.append('sub_key', subKey);

  const result = await apiRequest<{ file_url?: string; url?: string }>(
    `/api/audits/${targetAuditId}/photos`,
    {
      method: 'POST',
      body: formData,
    }
  );

  return result?.file_url || result?.url || URL.createObjectURL(file);
}

