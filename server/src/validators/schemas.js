import { z } from 'zod';

const undef = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug').max(80);
export const typeEnum = z.enum(['notes', 'pyq']);
const semester = z.string().trim().regex(/^([1-9]|1[0-2])$/, 'Semester must be 1-12');
const academicYear = z.string().trim().regex(/^\d{4}(-\d{2,4})?$/, 'Use a format like 2025 or 2024-25');
const tags = z.preprocess(
  (v) => (typeof v === 'string' ? v.split(',').map((t) => t.trim()).filter(Boolean) : v),
  z.array(z.string().trim().min(1).max(30)).max(10)
);

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(254),
  password: z.string().min(8, 'At least 8 characters').max(72)
    .regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms' }) }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72),
});

export const googleSchema = z.object({ credential: z.string().min(20).max(4096) });

export const uploadSchema = z.object({
  title: z.string().trim().min(3, 'Title is too short').max(150),
  department: z.string().trim().min(1, 'Department is required'),
  course: z.string().trim().min(1, 'Course is required'),
  subject: z.string().trim().min(1, 'Subject is required'),
  type: typeEnum,
  semester: undef(semester),
  academicYear: undef(academicYear),
  description: undef(z.string().trim().max(1000)),
  tags: undef(tags),
});

export const adminEditSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  department: z.string().trim().min(1).optional(),
  course: z.string().trim().min(1).optional(),
  subject: z.string().trim().min(1).optional(),
  type: typeEnum.optional(),
  semester: z.union([semester, z.literal('')]).optional(),
  academicYear: z.union([academicYear, z.literal('')]).optional(),
  tags: tags.optional(),
}).strict();

export const rejectSchema = z.object({ reason: z.string().trim().min(3, 'Give a reason').max(500) });

export const SORTS = ['newest', 'oldest', 'title_asc', 'title_desc'];
const pageNum = z.preprocess((v) => (v === '' || v === undefined ? 1 : v), z.coerce.number().int().min(1).max(100000));
const limitNum = (def) => z.preprocess((v) => (v === '' || v === undefined ? def : v), z.coerce.number().int().min(1).max(50));

export const listQuerySchema = z.object({
  q: undef(z.string().trim().max(100)),
  type: undef(typeEnum),
  department: undef(z.string().trim()), // Flexible string to accept full names
  course: undef(z.string().trim()),     // Added course so Zod doesn't strip it out
  subject: undef(slug),
  semester: undef(semester),
  academicYear: undef(academicYear),
  fileType: undef(z.enum(['pdf', 'jpg', 'jpeg', 'png', 'webp'])),
  sort: undef(z.enum(SORTS)),
  page: pageNum,
  limit: limitNum(12),
});

export const adminListQuerySchema = listQuerySchema.extend({
  status: undef(z.enum(['pending', 'published', 'rejected'])),
  contributor: undef(z.string().trim().max(100)),
  from: undef(z.coerce.date()),
  to: undef(z.coerce.date()),
  limit: limitNum(15),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: undef(slug),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: undef(slug),
  department: objectId,
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
});