/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Role } from '../types';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const roleService = {
  /**
   * Retrieve list of all roles.
   */
  async getRoles(): Promise<Role[]> {
    const response = await fetch('/api/roles', {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon rollenlijst niet ophalen');
    }

    return response.json();
  },

  /**
   * Create a new role.
   */
  async createRole(roleData: { name: string; description?: string }): Promise<Role> {
    const response = await fetch('/api/roles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(roleData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon rol niet aanmaken');
    }

    return response.json();
  },

  /**
   * Update an existing role.
   */
  async updateRole(roleId: string, roleData: { description?: string }): Promise<Role> {
    const response = await fetch(`/api/roles/${roleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(roleData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon rol niet bewerken');
    }

    return response.json();
  },

  /**
   * Delete a role.
   */
  async deleteRole(roleId: string): Promise<void> {
    const response = await fetch(`/api/roles/${roleId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon rol niet verwijderen');
    }
  },
};
