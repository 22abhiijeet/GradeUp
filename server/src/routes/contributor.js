
import { Router } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

import Resource from '../models/Resource.js';
import Department from '../models/Department.js';
import Subject from '../models/Subject.js';

import {
  AppError,
  asyncHandler,
  ok,
  paginate,
} from '../utils/helpers.js';

import { requireAuth } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/limits.js';
import { uploadSingle } from '../middleware/upload.js';

import { uploadSchema } from '../validators/schemas.js';
import { validateFile } from '../services/fileValidation.js';
import {
  uploadBuffer,
  deleteAsset,
  streamFile,
} from '../services/storage.js';

import { isCloudinaryConfigured } from '../config/env.js';
import { contributorResource } from '../services/serializers.js';

const router = Router();

router.use(requireAuth);

const toSlug = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const escapeRx = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function ensureSubjectForDept(departmentName, subjectName) {
  const cleanSubject = String(subjectName || '')
    .trim()
    .replace(/\s+/g, ' ');

  if (!cleanSubject || !departmentName) return;

  const department = await Department.findOne({
    isActive: true,
    name: new RegExp(
      `^${escapeRx(departmentName.trim())}$`,
      'i'
    ),
  })
    .select('_id')
    .lean();

  if (!department) return;

  const slug = toSlug(cleanSubject);

  if (!slug) return;

  await Subject.findOneAndUpdate(
    {
      department: department._id,
      slug,
    },
    {
      $setOnInsert: {
        name: cleanSubject,
        slug,
        department: department._id,
        isActive: true,
      },
    },
    {
      upsert: true,
      new: true,
    }
  );
}

// ----------------------------------------
// SUBMIT RESOURCE
// ----------------------------------------

router.post(
  '/resources',
  uploadLimiter,
  uploadSingle,
  asyncHandler(async (req, res) => {
    if (!isCloudinaryConfigured()) {
      throw new AppError(
        503,
        'File storage is not configured on the server.'
      );
    }

    if (!req.file) {
      throw new AppError(400, 'Please select a file to upload.');
    }

    const body = uploadSchema.parse(req.body);

    const { format } = await validateFile(req.file);

    const contentHash = crypto
      .createHash('sha256')
      .update(req.file.buffer)
      .digest('hex');

    // Prevent an already-uploaded file from being submitted again.
    const existingResource = await Resource.exists({
      contributor: req.user._id,
      contentHash,
    });

    if (existingResource) {
      throw new AppError(
        409,
        'You have already uploaded this file.'
      );
    }

    // IMPORTANT:
    // Pass the detected format so PDFs are stored as Cloudinary raw files.
    const asset = await uploadBuffer(
      req.file.buffer,
      format
    );

    try {
      const doc = await Resource.create({
        title: body.title,
        originalTitle: body.title,
        description: body.description || '',

        department: body.department,
        course: body.course,
        subject: body.subject,

        type: body.type,
        fileFormat: format,

        cloudinaryPublicId: asset.public_id,
        cloudinaryResourceType:
          asset.resource_type || (format === 'pdf' ? 'raw' : 'image'),

        fileSize: req.file.size,
        contentHash,

        contributor: req.user._id,
        status: 'pending',

        semester: body.semester,
        academicYear: body.academicYear,
        tags: body.tags || [],

        submittedAt: new Date(),
      });

      // Taxonomy synchronization must not fail the upload.
      await ensureSubjectForDept(
        body.department,
        body.subject
      ).catch((error) => {
        console.error(
          '[subject sync]',
          error.message
        );
      });

      return ok(
        res,
        {
          id: String(doc._id),
          status: doc.status,
        },
        {
          message: 'Submitted for review.',
        },
        201
      );
    } catch (error) {
      // Remove the uploaded Cloudinary asset if database creation fails.
      await deleteAsset(
        asset.public_id,
        asset.resource_type || (format === 'pdf' ? 'raw' : 'image')
      ).catch((cleanupError) => {
        console.error(
          '[orphan] cleanup failed',
          asset.public_id,
          cleanupError.message
        );
      });

      // A concurrent request may have inserted the same unique content hash.
      if (error?.code === 11000) {
        throw new AppError(
          409,
          'You have already uploaded this file.'
        );
      }

      throw error;
    }
  })
);

// ----------------------------------------
// CONTRIBUTOR SUMMARY
// ----------------------------------------

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const rows = await Resource.aggregate([
      {
        $match: {
          contributor: req.user._id,
        },
      },
      {
        $group: {
          _id: '$status',
          n: {
            $sum: 1,
          },
        },
      },
    ]);

    const stats = Object.fromEntries(
      rows.map((row) => [row._id, row.n])
    );

    const total = rows.reduce(
      (sum, row) => sum + row.n,
      0
    );

    return ok(res, {
      total,
      pending: stats.pending || 0,
      published: stats.published || 0,
      rejected: stats.rejected || 0,
    });
  })
);

// ----------------------------------------
// LIST OWN RESOURCES
// ----------------------------------------

router.get(
  '/resources',
  asyncHandler(async (req, res) => {
    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        parseInt(req.query.limit, 10) || 10
      )
    );

    const filter = {
      contributor: req.user._id,
    };

    const [items, total] = await Promise.all([
      Resource.find(filter)
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Resource.countDocuments(filter),
    ]);

    return ok(
      res,
      items.map(contributorResource),
      {
        pagination: paginate(page, limit, total),
      }
    );
  })
);

// ----------------------------------------
// FIND OWN RESOURCE
// ----------------------------------------

async function findOwn(req) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError(
      404,
      'Submission not found.'
    );
  }

  const resource = await Resource.findOne({
    _id: req.params.id,
    contributor: req.user._id,
  });

  if (!resource) {
    throw new AppError(
      404,
      'Submission not found.'
    );
  }

  return resource;
}

// ----------------------------------------
// GET SINGLE RESOURCE
// ----------------------------------------

router.get(
  '/resources/:id',
  asyncHandler(async (req, res) => {
    const resource = await findOwn(req);

    return ok(
      res,
      contributorResource(resource)
    );
  })
);

// ----------------------------------------
// STREAM OWN RESOURCE FILE
// ----------------------------------------

router.get(
  '/resources/:id/file',
  asyncHandler(async (req, res) => {
    const resource = await findOwn(req);

    return streamFile(
      resource,
      res,
      {
        download: req.query.download === '1',
      }
    );
  })
);

export default router;
