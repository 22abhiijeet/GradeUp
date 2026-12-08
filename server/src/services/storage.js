import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from '../config/env.js';
import { AppError, safeFilename } from '../utils/helpers.js';
import { MIME_BY_FORMAT } from './fileValidation.js';

function client() {
  if (!isCloudinaryConfigured()) throw new AppError(503, 'File storage is not configured on the server (Cloudinary credentials missing).');
  cloudinary.config({ cloud_name: env.cloudinary.cloudName, api_key: env.cloudinary.apiKey, api_secret: env.cloudinary.apiSecret, secure: true });
  return cloudinary;
}

export function uploadBuffer(buffer, format) {
  const c = client();
  const resourceType = format === 'pdf' ? 'raw' : 'image';
  // For 'raw' files like PDFs, including the extension in public_id prevents download/streaming mismatches on Cloudinary
  const publicId = format === 'pdf' ? `${crypto.randomUUID()}.${format}` : crypto.randomUUID();

  return new Promise((resolve, reject) => {
    const stream = c.uploader.upload_stream(
      { folder: 'gradeup', public_id: publicId, type: 'private', resource_type: resourceType, overwrite: false },
      (err, result) => {
        if (err) {
          console.error('[Cloudinary Upload Error]', err);
          return reject(new AppError(502, 'File storage service failed. Please try again.'));
        }
        resolve(result);
      }
    );
    Readable.from(buffer).pipe(stream);
  });
}

export async function deleteAsset(publicId, resourceType = 'image') {
  const c = client();
  const r = await c.uploader.destroy(publicId, { resource_type: resourceType, type: 'private', invalidate: true });
  if (!['ok', 'not found'].includes(r.result)) throw new Error(`Cloudinary destroy returned ${r.result}`);
}

/** Streams a stored file to the HTTP response. Callers MUST have authorised the request first. */
export async function streamFile(resource, res, { download = false } = {}) {
  const c = client();
  const url = c.utils.private_download_url(resource.cloudinaryPublicId, resource.fileFormat === 'jpg' ? 'jpg' : resource.fileFormat, {
    resource_type: resource.cloudinaryResourceType, type: 'private', expires_at: Math.floor(Date.now() / 1000) + 300,
  });
  const upstream = await fetch(url);
  if (!upstream.ok || !upstream.body) throw new AppError(502, 'The file could not be retrieved from storage.');
  const filename = `${safeFilename(resource.title)}.${resource.fileFormat}`;
  res.setHeader('Content-Type', MIME_BY_FORMAT[resource.fileFormat] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${filename}"`);
  res.setHeader('Cache-Control', 'private, max-age=300');
  const len = upstream.headers.get('content-length');
  if (len) res.setHeader('Content-Length', len);
  Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
}