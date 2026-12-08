import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/helpers.js';

export const COOKIE_NAME = 'gradeup_token';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = () => ({ httpOnly: true, secure: env.isProd || env.cookieSameSite === 'none', sameSite: env.cookieSameSite, path: '/' });

export const signToken = (userId) => jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: '7d' });
export const setAuthCookie = (res, token) => res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SEVEN_DAYS });
export const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

/** Resolves the user from the cookie. Role/status always come from the database, never from the token. */
export async function resolveUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  if (!mongoose.isValidObjectId(payload.sub)) return null;
  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active') return null;
  return user;
}

export async function requireAuth(req, res, next) {
  try {
    const user = await resolveUser(req);
    if (!user) throw new AppError(401, 'Please log in to continue.');
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(401, 'Please log in to continue.'));
    if (req.user.role !== role) return next(new AppError(403, 'You do not have permission to do that.'));
    next();
  };
}

export const requireAdmin = [requireAuth, requireRole('admin')];

/** CSRF defence for cookie auth: state-changing requests must carry a custom header, which cross-site forms cannot set
 *  and which CORS only allows from allow-listed origins. */
export function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'gradeup') return next(new AppError(403, 'Missing CSRF header.'));
  next();
}
