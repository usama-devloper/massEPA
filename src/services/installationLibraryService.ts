const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const installationLibraryService = {
  /**
   * Fetch all items for a given installation category.
   */
  async getLibraryItems(category: 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen'): Promise<any[]> {
    const response = await fetch(`/api/installation-library/${category}`, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error(`Kon de ${category}-bibliotheek niet ophalen`);
    }

    return response.json();
  },

  /**
   * Create a new library item.
   */
  async createLibraryItem(category: 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen', data: any): Promise<any> {
    const response = await fetch(`/api/installation-library/${category}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het opslaan van het bibliotheek item');
    }

    return response.json();
  },

  /**
   * Update an existing library item.
   */
  async updateLibraryItem(category: 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen', itemId: string, data: any): Promise<any> {
    const response = await fetch(`/api/installation-library/${category}/${itemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Fout bij het bijwerken van het bibliotheek item');
    }

    return response.json();
  },

  /**
   * Delete a library item.
   */
  async deleteLibraryItem(category: 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen', itemId: string): Promise<void> {
    const response = await fetch(`/api/installation-library/${category}/${itemId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Fout bij het verwijderen van het bibliotheek item');
    }
  }
};
