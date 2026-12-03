export interface AdminSession {
  token: string;
  username: string;
  displayName: string;
  role: 'super_admin';
  mode: 'DEMO';
  issuedAt: string;
}

const SESSION_KEY = 'thvizn_admin_session_v1';

/**
 * DEMO AUTHENTICATION ONLY.
 *
 * Production deployment must replace this with server-side authentication:
 * - POST /api/admin/auth/login verifying bcrypt/argon2 password hashes in DB
 * - HttpOnly + Secure + SameSite=Strict session cookie or signed JWT
 * - Server middleware validating role-based access control on every /api/admin/* route
 */
export function loginAdminDemo(
  username: string,
  password: string
): { ok: true; session: AdminSession } | { ok: false; error: string } {
  const cleanUser = username.trim();
  const cleanPass = password;

  if (cleanUser === 'admin' && cleanPass === 'admin') {
    const session: AdminSession = {
      token: `demo_sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      username: 'admin',
      displayName: 'THVIZN Studio Admin',
      role: 'super_admin',
      mode: 'DEMO',
      issuedAt: new Date().toISOString(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  return {
    ok: false,
    error: 'Invalid credentials. In Demo Mode, use username "admin" and password "admin".',
  };
}

export function getAdminSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (!parsed?.token || parsed.role !== 'super_admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function logoutAdminDemo(): void {
  sessionStorage.removeItem(SESSION_KEY);
}
