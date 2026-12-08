import { Router } from 'express';
import mongoose from 'mongoose';
import Resource from '../models/Resource.js';
import Department from '../models/Department.js';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import ModerationLog from '../models/ModerationLog.js';
import { AppError, asyncHandler, ok, escapeRegex, slugify } from '../utils/helpers.js';
import { requireAdmin } from '../middleware/auth.js';
import { adminEditSchema, adminListQuerySchema, departmentSchema, subjectSchema, rejectSchema } from '../validators/schemas.js';
import { buildFilter, runList } from '../services/resourceQuery.js';
import { adminResource } from '../services/serializers.js';
import { deleteAsset, streamFile } from '../services/storage.js';

const router = Router();
router.use(requireAdmin);

// Updated POP: department and subject are now strings, so only populate user references
const POP = [
  { path: 'contributor', select: 'name email' }, 
  { path: 'moderator', select: 'name' },
];

const log = (resource, moderator, action, extra = {}) =>
  ModerationLog.create({ resource: resource._id, resourceTitle: resource.title, moderator: moderator._id, action, ...extra });

async function loadResource(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Resource not found.');
  const r = await Resource.findById(id);
  if (!r) throw new AppError(404, 'Resource not found.');
  return r;
}
const fresh = async (id) => adminResource(await Resource.findById(id).populate(POP).lean());

// ---------- Dashboard ----------
router.get('/dashboard', asyncHandler(async (req, res) => {
  const [rows, departments, subjects, recent] = await Promise.all([
    Resource.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Department.countDocuments(), Subject.countDocuments(),
    ModerationLog.find().sort({ createdAt: -1 }).limit(8).populate('moderator', 'name').lean(),
  ]);
  const s = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  ok(res, {
    totalResources: rows.reduce((a, r) => a + r.n, 0), pending: s.pending || 0, published: s.published || 0, rejected: s.rejected || 0,
    departments, subjects,
    recentActivity: recent.map((l) => ({ id: String(l._id), action: l.action, resourceTitle: l.resourceTitle, moderator: l.moderator?.name || 'Unknown', reason: l.reason || null, createdAt: l.createdAt })),
  });
}));

// ---------- Resources ----------
const listHandler = (fixedStatus) => asyncHandler(async (req, res) => {
  const params = adminListQuerySchema.parse(req.query);
  let filter = await buildFilter(params, { publicOnly: false, status: fixedStatus || params.status });
  if (filter) {
    const extra = [];
    if (params.contributor) {
      const rx = new RegExp(escapeRegex(params.contributor), 'i');
      extra.push({ contributor: { $in: await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id') } });
    }
    if (params.from) extra.push({ submittedAt: { $gte: params.from } });
    if (params.to) extra.push({ submittedAt: { $lte: new Date(params.to.getTime() + 86399999) } });
    if (extra.length) filter = { $and: [filter, ...extra] };
  }
  const { items, pagination } = await runList(filter, params, { dateField: 'submittedAt', populate: POP });
  ok(res, items.map(adminResource), { pagination });
});
router.get('/resources', listHandler(null));
router.get('/resources/pending', listHandler('pending'));

router.get('/resources/:id', asyncHandler(async (req, res) => { await loadResource(req.params.id); ok(res, await fresh(req.params.id)); }));
router.get('/resources/:id/file', asyncHandler(async (req, res) => streamFile(await loadResource(req.params.id), res, { download: req.query.download === '1' })));
router.get('/resources/:id/history', asyncHandler(async (req, res) => {
  await loadResource(req.params.id);
  const logs = await ModerationLog.find({ resource: req.params.id }).sort({ createdAt: -1 }).limit(50).populate('moderator', 'name').lean();
  ok(res, logs.map((l) => ({ id: String(l._id), action: l.action, before: l.before, after: l.after, reason: l.reason || null, moderator: l.moderator?.name || 'Unknown', createdAt: l.createdAt })));
}));

router.patch('/resources/:id', asyncHandler(async (req, res) => {
  const edits = adminEditSchema.parse(req.body);                    // strict allowlist: unknown keys are rejected
  const r = await loadResource(req.params.id);
  
  const before = {}; const after = {};
  for (const [k, v] of Object.entries(edits)) {
    const value = v === '' ? undefined : v;
    const cur = r[k];
    if (JSON.stringify(cur ?? null) !== JSON.stringify(value ?? null)) { 
      before[k] = cur ?? null; 
      after[k] = value ?? null; 
      r.set(k, value); 
    }
  }
  if (!Object.keys(after).length) return ok(res, await fresh(r._id), { message: 'No changes.' });
  await r.save();
  await log(r, req.user, 'edit', { before, after });
  ok(res, await fresh(r._id), { message: 'Resource updated.' });
}));

async function transition(req, res, { from, to, action, set = {}, unset = {}, reason, message }) {
  await loadResource(req.params.id);
  const now = new Date();
  const updated = await Resource.findOneAndUpdate(
    { _id: req.params.id, status: from },                           // atomic: only one admin can win the transition
    { $set: { status: to, moderator: req.user._id, moderatedAt: now, ...set(now) }, $unset: unset },
    { new: true }
  );
  if (!updated) {
    const cur = await Resource.findById(req.params.id).select('status').lean();
    throw new AppError(409, `Only ${from} resources can be ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'unpublished'}. This one is ${cur?.status}.`);
  }
  await log(updated, req.user, action, { before: { status: from }, after: { status: to }, reason });
  ok(res, await fresh(updated._id), { message });
}

router.post('/resources/:id/approve', asyncHandler((req, res) =>
  transition(req, res, { from: 'pending', to: 'published', action: 'approve', set: (now) => ({ publishedAt: now }), unset: { rejectionReason: 1 }, message: 'Resource published.' })));

router.post('/resources/:id/reject', asyncHandler(async (req, res) => {
  const { reason } = rejectSchema.parse(req.body);
  await transition(req, res, { from: 'pending', to: 'rejected', action: 'reject', set: () => ({ rejectionReason: reason }), unset: { publishedAt: 1 }, reason, message: 'Resource rejected.' });
}));

router.post('/resources/:id/unpublish', asyncHandler((req, res) =>
  transition(req, res, { from: 'published', to: 'pending', action: 'unpublish', set: () => ({}), unset: { publishedAt: 1 }, reason: req.body?.reason?.toString().slice(0, 500), message: 'Resource unpublished and returned to pending.' })));

router.delete('/resources/:id', asyncHandler(async (req, res) => {
  const r = await loadResource(req.params.id);
  await Resource.deleteOne({ _id: r._id });                           // DB first, storage second
  let warning;
  try { await deleteAsset(r.cloudinaryPublicId, r.cloudinaryResourceType); }
  catch (e) { warning = 'Record deleted, but the stored file could not be removed. It was logged for manual cleanup.'; console.error('[cleanup]', r.cloudinaryPublicId, e.message); }
  await log(r, req.user, 'delete', { before: { status: r.status, publicId: r.cloudinaryPublicId }, reason: warning });
  ok(res, null, { message: warning || 'Resource permanently deleted.' });
}));

// ---------- Departments ----------
router.get('/departments', asyncHandler(async (req, res) => {
  const [depts, rows] = await Promise.all([Department.find().sort({ name: 1 }).lean(), Resource.aggregate([{ $group: { _id: '$department', n: { $sum: 1 } } }])]);
  const counts = new Map(rows.map((r) => [String(r._id), r.n]));
  ok(res, depts.map((d) => ({ id: String(d._id), name: d.name, slug: d.slug, description: d.description, isActive: d.isActive, resourceCount: counts.get(String(d._id)) || 0 })));
}));
router.post('/departments', asyncHandler(async (req, res) => {
  const b = departmentSchema.parse(req.body);
  const slug = b.slug || slugify(b.name);
  if (!slug) throw new AppError(400, 'Could not derive a slug from that name.');
  const d = await Department.create({ name: b.name, slug, description: b.description || '', isActive: b.isActive ?? true });
  ok(res, { id: String(d._id) }, { message: 'Department created.' }, 201);
}));
router.patch('/departments/:id', asyncHandler(async (req, res) => {
  const b = departmentSchema.partial().parse(req.body);
  const d = await Department.findById(req.params.id);
  if (!d) throw new AppError(404, 'Department not found.');
  for (const k of ['name', 'slug', 'description', 'isActive']) if (b[k] !== undefined) d.set(k, b[k]);
  await d.save();
  ok(res, { id: String(d._id) }, { message: 'Department updated.' });
}));

// ---------- Subjects ----------
router.get('/subjects', asyncHandler(async (req, res) => {
  const filter = req.query.department && mongoose.isValidObjectId(req.query.department) ? { department: req.query.department } : {};
  const [subs, rows] = await Promise.all([Subject.find(filter).sort({ name: 1 }).populate('department', 'name slug').lean(), Resource.aggregate([{ $group: { _id: '$subject', n: { $sum: 1 } } }])]);
  const counts = new Map(rows.map((r) => [String(r._id), r.n]));
  ok(res, subs.map((s) => ({ id: String(s._id), name: s.name, slug: s.slug, description: s.description, isActive: s.isActive, department: { id: String(s.department._id), name: s.department.name, slug: s.department.slug }, resourceCount: counts.get(String(s._id)) || 0 })));
}));
router.post('/subjects', asyncHandler(async (req, res) => {
  const b = subjectSchema.parse(req.body);
  if (!(await Department.exists({ _id: b.department }))) throw new AppError(400, 'Department not found.');
  const s = await Subject.create({ name: b.name, slug: b.slug || slugify(b.name), department: b.department, description: b.description || '', isActive: b.isActive ?? true });
  ok(res, { id: String(s._id) }, { message: 'Subject created.' }, 201);
}));
router.patch('/subjects/:id', asyncHandler(async (req, res) => {
  const b = subjectSchema.partial().parse(req.body);
  const s = await Subject.findById(req.params.id);
  if (!s) throw new AppError(404, 'Subject not found.');
  const moved = b.department && String(b.department) !== String(s.department);
  if (moved && !(await Department.exists({ _id: b.department }))) throw new AppError(400, 'Department not found.');
  for (const k of ['name', 'slug', 'description', 'isActive', 'department']) if (b[k] !== undefined) s.set(k, b[k]);
  await s.save();
  if (moved) await Resource.updateMany({ subject: s._id }, { $set: { department: b.department } });
  ok(res, { id: String(s._id) }, { message: moved ? 'Subject moved; its resources were moved with it.' : 'Subject updated.' });
}));

export default router;