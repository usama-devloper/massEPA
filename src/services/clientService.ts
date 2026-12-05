import { Client } from '../types';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const clientService = {
  /**
   * Fetch all clients (with optional search filter).
   */
  async getClients(search?: string): Promise<Client[]> {
    const url = search ? `/api/clients?search=${encodeURIComponent(search)}` : '/api/clients';
    const response = await fetch(url, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon de klantenlijst niet ophalen');
    }

    return response.json();
  },

  /**
   * Create a new client.
   */
  async createClient(data: Partial<Client>): Promise<Client> {
    const response = await fetch('/api/clients', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het opslaan van de klantgegevens');
    }

    return response.json();
  },

  /**
   * Update an existing client.
   */
  async updateClient(clientId: string, data: Partial<Client>): Promise<Client> {
    const response = await fetch(`/api/clients/${clientId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het bijwerken van de klantgegevens');
    }

    return response.json();
  },

  /**
   * Delete a client.
   */
  async deleteClient(clientId: string): Promise<void> {
    const response = await fetch(`/api/clients/${clientId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het verwijderen van de klant');
    }
  }
};
