import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, ok } from '../utils/helpers.js';
import { registerSchema, loginSchema, googleSchema } from '../validators/schemas.js';
import { signToken, setAuthCookie, clearAuthCookie, resolveUser } from '../middleware/auth.js';
import { authLimiter } from '../middleware/limits.js';

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const session = (res, user) => { setAuthCookie(res, signToken(user._id)); return ok(res, user.toSafe()); };

router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists.');
  const role = env.adminBootstrapEmail && email === env.adminBootstrapEmail ? 'admin' : 'student';
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), provider: 'local', role });
  setAuthCookie(res, signToken(user._id));
  ok(res, user.toSafe(), {}, 201);
}));

router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !user.passwordHash || !valid) throw new AppError(401, 'Invalid email or password.');
  if (user.status !== 'active') throw new AppError(403, 'This account has been suspended.');
  if (env.adminBootstrapEmail && email === env.adminBootstrapEmail && user.role !== 'admin') {
    user.role = 'admin';
    await user.save();
  }
  session(res, user);
}));

router.post('/google', authLimiter, asyncHandler(async (req, res) => {
  if (!env.googleClientId) throw new AppError(503, 'Google sign-in is not configured on the server (GOOGLE_CLIENT_ID missing).');
  const { credential } = googleSchema.parse(req.body);
  let payload;
  try {
    // verifyIdToken checks signature, expiry, issuer and that the audience equals our client id
    const ticket = await new OAuth2Client(env.googleClientId).verifyIdToken({ idToken: credential, audience: env.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Google sign-in could not be verified.');
  }
  if (!payload?.email || !payload.email_verified) throw new AppError(401, 'Your Google email address is not verified.');
  const email = payload.email.toLowerCase();

  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] }).select('+passwordHash');
  const isBootstrapAdmin = Boolean(env.adminBootstrapEmail && email === env.adminBootstrapEmail);

  if (!user) {
    const role = isBootstrapAdmin ? 'admin' : 'student';
    user = await User.create({ name: (payload.name || email.split('@')[0]).slice(0, 80), email, provider: 'google', googleId: payload.sub, role });
  } else {
    let changed = false;
    if (!user.googleId) {
      // Link to the existing account. The password hash is cleared because a local signup never proved ownership of the
      // email, so a pre-registered attacker password must not survive linking.
      user.googleId = payload.sub;
      user.provider = 'google';
      user.passwordHash = undefined;
      changed = true;
    }
    if (isBootstrapAdmin && user.role !== 'admin') {
      user.role = 'admin';
      changed = true;
    }
    if (changed) await user.save();
  }
  if (user.status !== 'active') throw new AppError(403, 'This account has been suspended.');
  session(res, user);
}));

router.post('/logout', (req, res) => { clearAuthCookie(res); ok(res, null); });

router.get('/me', asyncHandler(async (req, res) => {
  const user = await resolveUser(req);
  ok(res, user ? user.toSafe() : null, { googleEnabled: Boolean(env.googleClientId) });
}));

export default router;