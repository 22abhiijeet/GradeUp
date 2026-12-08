import multer from 'multer';
import { env } from '../config/env.js';

// Memory storage: the buffer is content-validated before anything is sent to Cloudinary.
export const uploadSingle = (req, res, next) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: env.maxFileBytes, files: 1, fields: 12 } }).single('file')(req, res, next);
