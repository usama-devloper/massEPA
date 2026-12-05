import { InspectionData } from '../types';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

const toCamel = (s: string): string => {
  return s.replace(/([-_][a-z])/ig, ($1) => {
    return $1.toUpperCase().replace('-', '').replace('_', '');
  });
};

const toSnake = (s: string): string => {
  return s.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
};

const keysToCamel = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(v => keysToCamel(v));
  } else if (obj !== null && obj !== undefined && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => ({
      ...result,
      [toCamel(key)]: keysToCamel(obj[key]),
    }), {});
  }
  return obj;
};

const keysToSnake = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(v => keysToSnake(v));
  } else if (obj !== null && obj !== undefined && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => ({
      ...result,
      [toSnake(key)]: keysToSnake(obj[key]),
    }), {});
  }
  return obj;
};

export const auditService = {
  /**
   * Fetch all audits for current user (role-specific filter applied in backend).
   */
  async deleteAudit(auditId: string): Promise<void> {
    const response = await fetch(`/api/audits/${auditId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });
    if (!response.ok) {
      throw new Error('Failed to delete audit');
    }
  },

  async getAudits(): Promise<any[]> {
    const response = await fetch('/api/audits', {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon projectenlijst niet ophalen');
    }

    const data = await response.json();
    return keysToCamel(data);
  },

  /**
   * Retrieve full nested details for a specific audit.
   */
  async getAuditDetails(auditId: string): Promise<any> {
    const response = await fetch(`/api/audits/${auditId}`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon dossier details niet ophalen');
    }

    const data = await response.json();
    const camelData = keysToCamel(data);
    
    // Map backend nested lists to the expected InspectionData structure
    const mapped: InspectionData = {
      id: camelData.id,
      status: camelData.status,
      algemeen: {
        woning: camelData.buildingDetails || {},
        bewoner: {
          nummer: '1',
          persoon: camelData.client?.fullName || '',
          adres: camelData.client?.address || camelData.buildingDetails?.adres || '',
          postcode: camelData.buildingDetails?.postcode || '',
          plaats: camelData.buildingDetails?.plaats || '',
          telefoon: camelData.client?.phone || '',
          email: camelData.client?.email || ''
        },
        inspector: {
          adviseur: camelData.inspector?.fullName || '',
          adres: camelData.inspector?.companyAddress || '',
          postcode: camelData.inspector?.companyPostcode || '',
          plaats: camelData.inspector?.companyCity || '',
          telefoon: camelData.inspector?.phoneNumber || '',
          email: camelData.inspector?.email || '',
          certificaathouder: camelData.client?.certificaathouder || '',
          gebruiker: camelData.inspector?.email ? camelData.inspector.email.split('@')[0] : '',
          opnamedatum: camelData.inspectionDate?.split('T')[0] || '',
          invoerdatum: camelData.createdAt?.split('T')[0] || ''
        },
        technical: {
          gboTs: camelData.buildingDetails?.gboTs ? JSON.parse(camelData.buildingDetails.gboTs) : [''],
          leidingdoorvoeren: camelData.buildingDetails?.leitungdoorvoeren || '',
          aantal: '',
          avr: camelData.buildingDetails?.aantalAvr || ''
        },
        bidIntern: {
          fullName: camelData.bidIntern?.fullName || '',
          phoneNumber: camelData.bidIntern?.phoneNumber || '',
          email: camelData.bidIntern?.email || '',
          contactAddress: ''
        }
      },
      constructies: camelData.constructies || [],
      kozijnen: camelData.kozijnen || [],
      verwarming: camelData.verwarming || {},
      ventilatie: camelData.ventilatie || {},
      tapwater: camelData.tapwater || {},
      koeling: camelData.koeling || {},
      zonnepanelen: camelData.zonnepanelen || {},
      rooms: camelData.rooms || []
    };

    return mapped;
  },

  /**
   * Save the full nested dossier state.
   */
  async saveAuditDetails(auditId: string, data: InspectionData): Promise<any> {
    const payload = {
      building_details: {
        ...data.algemeen.woning,
        gbo_ts: JSON.stringify(data.algemeen.technical.gboTs),
        leitungdoorvoeren: data.algemeen.technical.leidingdoorvoeren,
        aantal_avr: parseInt(data.algemeen.technical.avr) || null
      },
      client: {
        full_name: data.algemeen.bewoner.persoon,
        email: data.algemeen.bewoner.email || undefined,
        phone: data.algemeen.bewoner.telefoon,
        address: data.algemeen.bewoner.adres,
        certificaathouder: data.algemeen.inspector.certificaathouder
      },
      inspector: {
        full_name: data.algemeen.inspector.adviseur,
        phone_number: data.algemeen.inspector.telefoon,
        email: data.algemeen.inspector.email || undefined
      },
      bid_intern: {
        full_name: data.algemeen.bidIntern.fullName,
        phone_number: data.algemeen.bidIntern.phoneNumber,
        email: data.algemeen.bidIntern.email || undefined,
        company_address: data.algemeen.bidIntern.contactAddress
      },
      constructies: data.constructies,
      kozijnen: data.kozijnen,
      verwarming: data.verwarming,
      ventilatie: data.ventilatie,
      tapwater: data.tapwater,
      koeling: data.koeling,
      zonnepanelen: data.zonnepanelen
    };

    const snakePayload = keysToSnake(payload);

    const response = await fetch(`/api/audits/${auditId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(snakePayload),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het opslaan van dossier');
    }

    const resData = await response.json();
    return keysToCamel(resData);
  },

  /**
   * Assign inspectors or checkers to an audit.
   */
  async assignAudit(auditId: string, inspectorId: string | null, bidInternId: string | null): Promise<any> {
    const payload: any = {};
    if (inspectorId) payload.inspector_id = inspectorId;
    if (bidInternId) payload.bid_intern_id = bidInternId;

    const response = await fetch(`/api/admin/audits/${auditId}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het toewijzen van dossier');
    }

    return response.json();
  },

  /**
   * Register a locked dossier with EP-Online (simulation).
   */
  async registerLabel(auditId: string): Promise<any> {
    const response = await fetch(`/api/admin/audits/${auditId}/register`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij de EP-Online registratie');
    }

    const data = await response.json();
    return keysToCamel(data);
  },

  /**
   * Retrieve QA reviews log for an audit.
   */
  async getReviews(auditId: string): Promise<any[]> {
    const response = await fetch(`/api/admin/audits/${auditId}/reviews`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon beoordelingsgeschiedenis niet ophalen');
    }

    return response.json();
  },

  /**
   * Submit review comments (approve or reject dossier).
   */
  async submitReview(auditId: string, status: 'APPROVED' | 'REJECTED', comments: string): Promise<any> {
    const response = await fetch(`/api/admin/audits/${auditId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status, comments }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het indienen van beoordeling');
    }

    return response.json();
  },

  /**
   * Fetch multi-level building details (master, owner, inspector, intern, backoffice) for an audit.
   */
  async getMultiLevelBuildingDetails(auditId: string): Promise<any> {
    const response = await fetch(`/api/audits/${auditId}/building-details`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon multi-level gebouwgegevens niet ophalen');
    }

    const data = await response.json();
    return keysToCamel(data);
  },

  /**
   * Update building details for a specific level.
   */
  async updateLevelBuildingDetails(auditId: string, level: string, data: any): Promise<any> {
    const snakeData = keysToSnake(data);
    const response = await fetch(`/api/audits/${auditId}/building-details/${level}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(snakeData),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Fout bij het opslaan van niveau: ${level}`);
    }

    const resData = await response.json();
    return keysToCamel(resData);
  },

  /**
   * Fetch the change logs history for building details.
   */
  async getBuildingDetailsLogs(auditId: string): Promise<any[]> {
    const response = await fetch(`/api/audits/${auditId}/building-details/logs`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon wijzigingslogbestanden niet ophalen');
    }

    const data = await response.json();
    return keysToCamel(data);
  },

  /**
   * Upload floor plan file to server for a level.
   */
  async uploadFloorPlan(auditId: string, level: string, file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`/api/audits/${auditId}/building-details/${level}/upload`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij uploaden van plattegrond');
    }

    return response.json();
  },

  /**
   * Delete floor plan file from server for a level.
   */
  async deleteFloorPlan(auditId: string, level: string): Promise<any> {
    const response = await fetch(`/api/audits/${auditId}/building-details/${level}/file`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij verwijderen van plattegrond');
    }

    return response.json();
  },

  /**
   * Get file URL on the server.
   */
  getFloorPlanFileUrl(auditId: string, level: string): string {
    return `/api/audits/${auditId}/building-details/${level}/file`;
  },

  /**
   * Fetch the file blob from the server.
   */
  async getFloorPlanFileBlob(auditId: string, level: string): Promise<Blob> {
    const response = await fetch(`/api/audits/${auditId}/building-details/${level}/file`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Fout bij ophalen van bestand');
    }

    return response.blob();
  }
};

