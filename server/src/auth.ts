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

/**
 * Five wrong PINs lock that phone for five minutes, so a guess elsewhere cannot lock Mum out.
 * Thirty wrong PINs from all phones together lock everyone, which stops spread-out guessing.
 */
export function createPinGate(perClient = 5, overall = 30, lockMs = 5 * 60_000) {
  const gate = (limit: number) => {
    let fails = 0;
    let lockedUntil = 0;
    return {
      locked: (now: number) => now < lockedUntil,
      record(ok: boolean, now: number) {
        if (ok) fails = 0;
        else if (++fails >= limit) {
          lockedUntil = now + lockMs;
          fails = 0;
        }
      },
    };
  };
  const everyone = gate(overall);
  const clients = new Map<string, ReturnType<typeof gate>>();
  const of = (client: string) => clients.get(client) ?? clients.set(client, gate(perClient)).get(client)!;
  return {
    locked: (client: string, now = Date.now()) => everyone.locked(now) || of(client).locked(now),
    record(client: string, ok: boolean, now = Date.now()) {
      of(client).record(ok, now);
      // One right PIN must not reset the count of wrong ones from elsewhere.
      if (!ok) everyone.record(false, now);
    },
  };
}

/** Allows `limit` calls in any minute. */
export function createLimit(limit: number, windowMs = 60_000) {
  let recent: number[] = [];
  return (now = Date.now()) => {
    recent = recent.filter((t) => now - t < windowMs);
    if (recent.length >= limit) return false;
    recent.push(now);
    return true;
  };
}
