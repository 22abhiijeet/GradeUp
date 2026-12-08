import dotenv from 'dotenv';
dotenv.config();

const e = process.env;
export const env = {
  get nodeEnv() { return e.NODE_ENV || 'development'; },
  get isProd() { return (e.NODE_ENV || 'development') === 'production'; },
  get port() { return Number(e.PORT) || 5000; },
  get clientUrls() { return (e.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean); },
  get mongoUri() { return e.MONGODB_URI; },
  get jwtSecret() { return e.JWT_SECRET; },
  get cookieSameSite() { return e.COOKIE_SAMESITE || (this.isProd ? 'none' : 'lax'); },
  get googleClientId() { return e.GOOGLE_CLIENT_ID || ''; },
  get adminBootstrapEmail() { return (e.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase(); },
  get maxFileBytes() { return (Number(e.MAX_FILE_SIZE_MB) || 15) * 1024 * 1024; },
  cloudinary: {
    get cloudName() { return e.CLOUDINARY_CLOUD_NAME; },
    get apiKey() { return e.CLOUDINARY_API_KEY; },
    get apiSecret() { return e.CLOUDINARY_API_SECRET; },
  },
};

export function isCloudinaryConfigured() {
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}

export function validateEnv() {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter((k) => !e[k]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Copy server/.env.example to server/.env and fill them in.`);
  }
  if (e.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters long.');
  if (!isCloudinaryConfigured()) console.warn('[config] Cloudinary credentials missing: uploads and file delivery return 503 until set.');
  if (!env.googleClientId) console.warn('[config] GOOGLE_CLIENT_ID not set: Google sign-in is disabled.');
}
