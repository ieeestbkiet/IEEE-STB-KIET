import crypto from 'crypto';

export const DEVELOPER_ACCESS_EMAIL = 'developer.access@admin';
export const FACULTY_SUPERADMIN_EMAIL = 'nitin.saxena@kiet.edu';

export const ALLOWED_SUPER_ADMIN_EMAILS: readonly string[] = [
  FACULTY_SUPERADMIN_EMAIL,
  DEVELOPER_ACCESS_EMAIL,
];

const DEV_TOKEN_PREFIX = 'adm1.';
const DEV_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Checks whether an email address belongs to the authorized Super Admin allowlist.
 */
export const isAllowedSuperAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return ALLOWED_SUPER_ADMIN_EMAILS.includes(email.toLowerCase().trim());
};

const getTokenSecret = (): string => {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.MONGODB_URI ||
    'ieee-stb-kiet-stb11398-admin-session-key'
  );
};

const sha256Buffer = (value: string): Buffer => {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
};

/**
 * Verifies the developer Super Admin email & password in constant time.
 */
export const verifyDeveloperAccessCredentials = (email: unknown, password: unknown): boolean => {
  if (typeof email !== 'string' || typeof password !== 'string') return false;
  const normalizedEmail = email.toLowerCase().trim();
  if (normalizedEmail !== DEVELOPER_ACCESS_EMAIL) return false;

  const expectedPassword = process.env.DEVELOPER_ACCESS_PASSWORD || 'STB11398';
  const actualDigest = sha256Buffer(password);
  const expectedDigest = sha256Buffer(expectedPassword);
  return crypto.timingSafeEqual(actualDigest, expectedDigest);
};

/**
 * Issues a short-lived HMAC-signed bearer token for the verified developer Super Admin session.
 */
export const signDeveloperAdminToken = (email: string): string => {
  const payload = {
    sub: email.toLowerCase().trim(),
    iat: Date.now(),
    exp: Date.now() + DEV_TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${DEV_TOKEN_PREFIX}${payloadB64}.${sig}`;
};

/**
 * Verifies an HMAC-signed developer Super Admin token and returns its email if valid and unexpired.
 */
export const verifyDeveloperAdminToken = (token: string): { email: string } | null => {
  if (!token || !token.startsWith(DEV_TOKEN_PREFIX)) return null;

  const body = token.slice(DEV_TOKEN_PREFIX.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(payloadB64)
    .digest('base64url');

  const actualBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      decoded?.sub !== DEVELOPER_ACCESS_EMAIL ||
      typeof decoded?.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return { email: decoded.sub };
  } catch {
    return null;
  }
};
