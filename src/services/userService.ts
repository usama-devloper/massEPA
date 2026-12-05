/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../types';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const userService = {
  /**
   * Log in a user and return token details.
   */
  async login(email: string, password: string): Promise<{ access_token: string; role: string; email: string }> {
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Fout bij het inloggen. Controleer uw e-mail en wachtwoord.');
    }

    const data = await response.json();
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('user_role', data.role);
    localStorage.setItem('user_email', data.email);
    return data;
  },

  /**
   * Log out current user and clear local storage.
   */
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_email');
  },

  /**
   * Get current user's profile details.
   */
  async getProfile(): Promise<User> {
    const response = await fetch('/api/auth/profile', {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Kon profiel niet ophalen');
    }

    return response.json();
  },

  /**
   * Retrieve list of all users. Required role: BACK_OFFICE.
   */
  async getUsers(): Promise<User[]> {
    const response = await fetch('/api/users', {
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon gebruikerslijst niet ophalen');
    }

    return response.json();
  },

  /**
   * Create a new user. Required role: BACK_OFFICE.
   */
  async createUser(userData: any): Promise<User> {
    const response = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon gebruiker niet aanmaken');
    }

    return response.json();
  },

  /**
   * Update an existing user. Required role: BACK_OFFICE.
   */
  async updateUser(userId: string, userData: any): Promise<User> {
    const response = await fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon gebruiker niet bijwerken');
    }

    return response.json();
  },

  /**
   * Delete a user. Required role: BACK_OFFICE.
   */
  async deleteUser(userId: string): Promise<void> {
    const response = await fetch(`/api/users/${userId}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Kon gebruiker niet verwijderen');
    }
  },

  /**
   * Request password reset token.
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Fout bij het aanvragen van wachtwoordherstel');
    }

    return response.json();
  },

  /**
   * Reset password using token.
   */
  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, new_password: newPassword }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Fout bij het opnieuw instellen van het wachtwoord');
    }

    return response.json();
  },
};

