// @ts-nocheck
import * as crypto from 'crypto';

export const AUTH_ENABLED = true;
export const SESSIONS: Record<string, { id: string, username: string }> = {};
export const GUEST_SESSION = { id: 1, username: 'Guest' };

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach(part => {
    const pieces = part.split('=');
    if (pieces.length >= 2) {
      const k = pieces[0].trim();
      const v = pieces.slice(1).join('=').trim();
      cookies[k] = v;
    }
  });
  return cookies;
}

export function getAuthorizedUser(headers: any) {
  if (!AUTH_ENABLED) {
    return GUEST_SESSION;
  }
  const cookies = parseCookies(headers['cookie'] || '');
  const sessionId = cookies['session_id'];
  if (sessionId && SESSIONS[sessionId]) {
    return SESSIONS[sessionId];
  }
  return null;
}
