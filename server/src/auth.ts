import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
}

export function checkPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  return safeEqual(scryptSync(pin, salt, 32).toString('hex'), hash);
}

export const sign = (value: string, secret: string) => createHmac('sha256', secret).update(value).digest('base64url');

export const SESSION_MS = 15 * 60_000;

export function issueToken(secret: string, now = Date.now()) {
  const expiresAt = now + SESSION_MS;
  return { token: `${expiresAt}.${sign(`session:${expiresAt}`, secret)}`, expiresAt };
}

export function validToken(token: string, secret: string, now = Date.now()): boolean {
  const [expires, mac] = token.split('.');
  if (!expires || !mac || !(Number(expires) > now)) return false;
  return safeEqual(mac, sign(`session:${expires}`, secret));
}

/** Five wrong PINs lock entry for five minutes. */
export function createPinGate(limit = 5, lockMs = 5 * 60_000) {
  let fails = 0;
  let lockedUntil = 0;
  return {
    locked: (now = Date.now()) => now < lockedUntil,
    record(ok: boolean, now = Date.now()) {
      if (ok) fails = 0;
      else if (++fails >= limit) {
        lockedUntil = now + lockMs;
        fails = 0;
      }
    },
  };
}
