import { removeAuthToken } from '../auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005';

/** Evita que várias respostas 401 simultâneas disparem redirects concorrentes. */
let redirectingToSignIn = false;

/**
 * Token ausente/inválido/expirado: o backend respondeu 401. Sem isso o app fica
 * "logado" visualmente enquanto toda chamada de dados falha em silêncio.
 * Limpa a sessão e manda para o login sinalizando o motivo.
 */
function handleUnauthorized(): void {
  if (typeof window === 'undefined' || redirectingToSignIn) {
    return;
  }

  // Nas telas de auth o 401 é esperado (login inválido) — não redirecionar.
  if (window.location.pathname.startsWith('/auth')) {
    return;
  }

  redirectingToSignIn = true;
  removeAuthToken();
  // replace: a tela quebrada não deve voltar pelo botão "voltar".
  window.location.replace('/auth/signin?expired=1');
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return localStorage.getItem('auth_token');
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

export async function parseError(response: Response): Promise<Error> {
  try {
    const data = await response.json();
    return new Error(data.message || data.error || 'Request failed');
  } catch {
    const text = await response.text().catch(() => 'Request failed');
    return new Error(text || 'Request failed');
  }
}

export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    handleUnauthorized();
  }

  return response;
}
