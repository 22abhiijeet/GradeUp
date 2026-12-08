import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../utils/helpers.js';

const ALLOWED = {
  'application/pdf': { format: 'pdf', exts: ['pdf'] },
  'image/jpeg': { format: 'jpg', exts: ['jpg', 'jpeg'] },
  'image/png': { format: 'png', exts: ['png'] },
  'image/webp': { format: 'webp', exts: ['webp'] },
};
export const MIME_BY_FORMAT = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Validates the real file signature (magic bytes) and checks the extension agrees with it. */
export async function validateFile(file) {
  if (!file?.buffer?.length) throw new AppError(400, 'Please attach a file.');
  const detected = await fileTypeFromBuffer(file.buffer);
  const rule = detected && ALLOWED[detected.mime];
  if (!rule) throw new AppError(415, 'Unsupported file. Only PDF, JPG, PNG and WEBP are accepted (videos are not supported).');
  const ext = (file.originalname.split('.').pop() || '').toLowerCase();
  if (!rule.exts.includes(ext)) throw new AppError(415, 'The file extension does not match its actual content.');
  return { format: rule.format, mime: detected.mime };
}
