import { ZodError } from 'zod';
import multer from 'multer';
import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found.' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Something went wrong. Please try again.';
  let details;

  if (err.isAppError) ({ status, message, details } = err);
  else if (err instanceof ZodError) {
    status = 400;
    message = err.issues[0]?.message || 'Invalid input.';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err instanceof multer.MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? `File is too large. Maximum is ${Math.round(env.maxFileBytes / 1048576)} MB.` : 'Invalid file upload.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'A record with these details already exists.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body.';
  }

  if (status >= 500) console.error('[error]', req.method, req.originalUrl, err.stack || err);
  res.status(status).json({ success: false, message, ...(details ? { details } : {}) });
}
