import crypto from 'crypto';

// Sesi admin: cookie httpOnly bertanda tangan HMAC, tanpa database.
// Kunci dari SESSION_SECRET bila ada, kalau tidak dari ADMIN_PASS yang
// memang sudah wajib terpasang supaya login bisa jalan.
const COOKIE = 'cms_session';
const MAX_AGE = 8 * 60 * 60; // 8 jam

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASS || '';
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function sessionCookie() {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const value = `${exp}.${sign(exp)}`;
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${MAX_AGE}`;
}

export function isAuthenticated(request) {
  if (!secret()) return false;
  const raw = request.headers.get('cookie') || '';
  const match = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!match) return false;
  const [exp, sig] = match[1].split('.');
  if (!exp || !sig) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  return safeEqual(sig, sign(exp));
}
