/**
 * Helper functions for authentication checks
 */

import { getAuthToken } from './auth';
import { useRouter } from 'next/navigation';

/**
 * Check if user is authenticated (client-side)
 */
export function checkAuth(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  
  const token = getAuthToken();
  return token !== null;
}

/**
 * Sessão utilizável no client: existe token E ele ainda não expirou (claim
 * `exp`). Serve só para não renderizar a app com um token morto — a validação
 * de verdade continua sendo do backend.
 */
export function isSessionValid(): boolean {
  const token = getAuthToken();
  if (!token) {
    return false;
  }

  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return false;
    }

    const { exp } = JSON.parse(atob(payload));
    if (typeof exp !== 'number') {
      // Sem `exp`: deixa o backend decidir (o 401 é tratado no http.ts).
      return true;
    }

    return exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Decode JWT token to get user info (without verification - client-side only)
 * For proper verification, the backend should validate the token
 */
export function getUserFromToken(): { id: string; email: string } | null {
  const token = getAuthToken();
  if (!token) {
    return null;
  }

  try {
    // JWT token format: header.payload.signature
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }

    // Decode base64 payload
    const decoded = JSON.parse(atob(payload));
    
    return {
      id: decoded.sub || decoded.id,
      email: decoded.email,
    };
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
}

/**
 * Hook-like function to check auth and redirect if not authenticated
 */
export function useRequireAuth(redirectTo: string = '/auth/signin'): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const isAuthenticated = checkAuth();
  
  if (!isAuthenticated) {
    // Use window.location for redirect outside React component
    window.location.href = redirectTo;
    return false;
  }

  return true;
}
