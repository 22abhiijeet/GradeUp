
import { Router } from 'express';
import mongoose from 'mongoose';

import Department from '../models/Department.js';
import Subject from '../models/Subject.js';
import Resource from '../models/Resource.js';

import {
  AppError,
  asyncHandler,
  ok,
} from '../utils/helpers.js';

import {
  listQuerySchema,
  typeEnum,
  slug as slugSchema,
} from '../validators/schemas.js';

import { visibilityFilter, runList } from '../services/resourceQuery.js';
import { publicResource } from '../services/serializers.js';
import { streamFile } from '../services/storage.js';

const router = Router();

// Resource.department, Resource.course and Resource.subject are Strings.
// Only contributor is an ObjectId reference in the Resource model.
const POP = [
  { path: 'contributor', select: 'name' },
];

const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const exactRegex = (value) =>
  new RegExp(`^${escapeRegex(String(value).trim())}$`, 'i');

const normalize = (value) =>
  String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();

const slugify = (value) =>
  normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const parseType = (value) =>
  value === undefined ? undefined : typeEnum.parse(value);

/**
 * Resolve a department route slug or department name.
 */
async function resolveDepartment(value) {
  if (!value) return null;

  const normalized = normalize(value);

  return Department.findOne({
    isActive: true,
    $or: [
      { slug: normalized },
      { name: exactRegex(value) },
    ],
  }).lean();
}

/**
 * Resolve a branch/course slug or name.
 *
 * Subject documents represent the available courses/branches.
 * Resource.course stores the corresponding course name as a String.
 */
async function resolveCourse(value, departmentId = null) {
  if (!value) return null;

  const normalized = normalize(value);

  const filter = {
    isActive: true,
    $or: [
      { slug: normalized },
      { name: exactRegex(value) },
    ],
  };

  if (departmentId) {
    filter.department = departmentId;
  }

  return Subject.findOne(filter)
    .populate('department', 'name slug')
    .lean();
}

/**
 * Build the public resource filter using the actual Resource schema.
 *
 * Resource fields:
 * department: String
 * course: String
 * subject: String
 *
 * Course means the branch, for example CSE.
 * Subject means the academic subject, for example DBMS.
 */
async function buildPublicFilter(params) {
  const and = [await visibilityFilter()];

  if (params.type) {
    and.push({ type: params.type });
  }

  if (params.q) {
    const searchRegex = new RegExp(
      escapeRegex(params.q.trim()).replace(/\s+/g, '.*'),
      'i'
    );

    and.push({
      $or: [
        { title: searchRegex },
        { description: searchRegex },
        { tags: searchRegex },
      ],
    });
  }

  let department = null;

  if (params.department) {
    department = await resolveDepartment(params.department);

    if (!department) {
      return null;
    }

    and.push({
      department: exactRegex(department.name),
    });
  }

  // Branch/course filter.
  // Resolve the branch slug from the Subject collection, then match
  // its name against Resource.course.
  if (params.course) {
    const course = await resolveCourse(
      params.course,
      department?._id || null
    );

    const courseName = course?.name ||
      String(params.course).trim().replace(/-/g, ' ');

    and.push({
      course: exactRegex(courseName),
    });
  }

  // Academic subject filter.
  // Backward compatibility: if the frontend sends an old branch slug
  // using the "subject" parameter, resolve it as a course.
  else if (params.subject) {
    const possibleCourse = await resolveCourse(
      params.subject,
      department?._id || null
    );

    if (possibleCourse) {
      and.push({
        course: exactRegex(possibleCourse.name),
      });
    } else {
      const subjectName = String(params.subject)
        .trim()
        .replace(/-/g, ' ');

      and.push({
        subject: exactRegex(subjectName),
      });
    }
  }

  if (params.semester) {
    and.push({ semester: params.semester });
  }

  if (params.academicYear) {
    and.push({ academicYear: params.academicYear });
  }

  if (params.fileType) {
    const fileType = String(params.fileType).toLowerCase();

    and.push({
      fileFormat: fileType === 'jpeg' ? 'jpg' : fileType,
    });
  }

  return { $and: and };
}

/**
 * Count published resources grouped by a stored string field.
 *
 * When includeDepartment is true, counts are grouped by both
 * the field value and department. This prevents branches with
 * the same name in different departments from sharing counts.
 */
async function countsBy(field, type, { includeDepartment = false } = {}) {
  const match = {
    ...(await visibilityFilter()),
    ...(type ? { type } : {}),
  };

  const groupId = includeDepartment
    ? {
        value: `$${field}`,
        department: '$department',
      }
    : `$${field}`;

  const rows = await Resource.aggregate([
    { $match: match },
    {
      $group: {
        _id: groupId,
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map(
    rows
      .filter((row) => {
        if (includeDepartment) {
          return row._id?.value && row._id?.department;
        }

        return row._id;
      })
      .map((row) => {
        if (includeDepartment) {
          const key = `${normalize(row._id.value)}|${normalize(
            row._id.department
          )}`;

          return [key, row.count];
        }

        return [normalize(row._id), row.count];
      })
  );
}

// -------------------------
// DEPARTMENTS
// -------------------------

router.get(
  '/departments',
  asyncHandler(async (req, res) => {
    const type = parseType(req.query.type);

    const [departments, counts] = await Promise.all([
      Department.find({ isActive: true })
        .sort({ name: 1 })
        .lean(),

      countsBy('department', type),
    ]);

    return ok(
      res,
      departments.map((department) => ({
        id: String(department._id),
        name: department.name,
        slug: department.slug,
        description: department.description || '',
        resourceCount: counts.get(normalize(department.name)) || 0,
      }))
    );
  })
);

router.get(
  '/departments/:slug',
  asyncHandler(async (req, res) => {
    const departmentSlug = slugSchema.parse(req.params.slug);

    const department = await Department.findOne({
      slug: departmentSlug,
      isActive: true,
    }).lean();

    if (!department) {
      throw new AppError(404, 'Department not found.');
    }

    return ok(res, {
      id: String(department._id),
      name: department.name,
      slug: department.slug,
      description: department.description || '',
    });
  })
);

// -------------------------
// SUBJECTS / COURSES
// -------------------------

router.get(
  '/subjects',
  asyncHandler(async (req, res) => {
    const type = parseType(req.query.type);

    const filter = {
      isActive: true,
    };

    if (req.query.department !== undefined) {
      const departmentSlug = slugSchema.parse(
        req.query.department
      );

      const department = await Department.findOne({
        slug: departmentSlug,
        isActive: true,
      })
        .select('_id')
        .lean();

      if (!department) {
        return ok(res, []);
      }

      filter.department = department._id;
    } else {
      const activeDepartments = await Department.find({
        isActive: true,
      }).distinct('_id');

      filter.department = {
        $in: activeDepartments,
      };
    }

    const [subjects, counts] = await Promise.all([
      Subject.find(filter)
        .sort({ name: 1 })
        .populate('department', 'name slug')
        .lean(),

      // IMPORTANT:
      // Subject documents represent branches/courses.
      // Therefore, count Resource.course, NOT Resource.subject.
      countsBy('course', type, { includeDepartment: true }),
    ]);

    return ok(
      res,
      subjects
        .filter((subject) => subject.department)
        .map((subject) => {
          const countKey = `${normalize(subject.name)}|${normalize(
            subject.department.name
          )}`;

          return {
            id: String(subject._id),
            name: subject.name,
            slug: subject.slug,
            description: subject.description || '',

            department: {
              id: String(subject.department._id),
              name: subject.department.name,
              slug: subject.department.slug,
            },

            // Count resources belonging to this branch/course
            // within this specific department.
            resourceCount: counts.get(countKey) || 0,
          };
        })
    );
  })
);

router.get(
  '/subjects/:slug',
  asyncHandler(async (req, res) => {
    if (!req.query.department) {
      throw new AppError(
        400,
        'Department parameter is required.'
      );
    }

    const departmentSlug = slugSchema.parse(
      req.query.department
    );

    const subjectSlug = slugSchema.parse(
      req.params.slug
    );

    const department = await Department.findOne({
      slug: departmentSlug,
      isActive: true,
    })
      .select('_id name slug')
      .lean();

    if (!department) {
      throw new AppError(404, 'Department not found.');
    }

    const subject = await Subject.findOne({
      slug: subjectSlug,
      department: department._id,
      isActive: true,
    }).lean();

    if (!subject) {
      throw new AppError(404, 'Subject not found.');
    }

    return ok(res, {
      id: String(subject._id),
      name: subject.name,
      slug: subject.slug,
      description: subject.description || '',

      department: {
        id: String(department._id),
        name: department.name,
        slug: department.slug,
      },
    });
  })
);

// -------------------------
// RESOURCE STATISTICS
// -------------------------

router.get(
  '/resources/stats',
  asyncHandler(async (req, res) => {
    const activeDepartments = await Department.find({
      isActive: true,
    }).distinct('_id');

    const base = await visibilityFilter();

    const [
      notes,
      pyq,
      departments,
      subjects,
    ] = await Promise.all([
      Resource.countDocuments({
        ...base,
        type: 'notes',
      }),

      Resource.countDocuments({
        ...base,
        type: 'pyq',
      }),

      Department.countDocuments({
        isActive: true,
      }),

      Subject.countDocuments({
        isActive: true,
        department: { $in: activeDepartments },
      }),
    ]);

    return ok(res, {
      notes,
      pyq,
      departments,
      subjects,
    });
  })
);

// -------------------------
// POPULAR SUBJECTS
// -------------------------

router.get(
  '/resources/popular-subjects',
  asyncHandler(async (req, res) => {
    // Resource.subject and Resource.department are stored as names.
    const rows = await Resource.aggregate([
      {
        $match: await visibilityFilter(),
      },
      {
        $group: {
          _id: {
            subject: '$subject',
            department: '$department',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);

    if (!rows.length) {
      return ok(res, []);
    }

    const [subjects, departments] = await Promise.all([
      Subject.find({ isActive: true })
        .populate('department', 'name slug')
        .lean(),

      Department.find({ isActive: true }).lean(),
    ]);

    const departmentByName = new Map(
      departments.map((department) => [
        normalize(department.name),
        department,
      ])
    );

    const subjectByNameAndDepartment = new Map();

    for (const subject of subjects) {
      if (!subject.department) continue;

      const key = `${normalize(subject.name)}|${normalize(
        subject.department.name
      )}`;

      subjectByNameAndDepartment.set(key, subject);
    }

    const result = rows
      .map((row) => {
        const subjectName = row._id?.subject || '';
        const departmentName = row._id?.department || '';

        const key = `${normalize(subjectName)}|${normalize(
          departmentName
        )}`;

        const subject = subjectByNameAndDepartment.get(key);
        const department = departmentByName.get(
          normalize(departmentName)
        );

        if (!subject || !department) {
          return null;
        }

        return {
          id: String(subject._id),
          name: subject.name,
          slug: subject.slug,

          department: {
            name: department.name,
            slug: department.slug,
          },

          resourceCount: row.count,
        };
      })
      .filter(Boolean);

    return ok(res, result);
  })
);

// -------------------------
// RESOURCE LIST
// -------------------------

const listHandler = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new AppError(400, 'Invalid resource filters.');
  }

  // Preserve all supported filters, including department and course.
  const params = {
    ...parsed.data,
    department: req.query.department,
    course: req.query.course,
    subject: req.query.subject,
  };

  const filter = await buildPublicFilter(params);

  const { items, pagination } = await runList(
    filter,
    params,
    {
      populate: POP,
    }
  );

  return ok(
    res,
    items.map(publicResource),
    { pagination }
  );
});

router.get('/resources', listHandler);
router.get('/resources/search', listHandler);

// -------------------------
// RESOURCE DETAILS
// -------------------------

async function findPublished(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'Resource not found.');
  }

  const resource = await Resource.findOne({
    _id: id,
    status: 'published',
  }).populate(POP);

  if (!resource) {
    throw new AppError(404, 'Resource not found.');
  }

  // Do not populate department, course or subject:
  // these fields are Strings in the Resource schema.
  return resource;
}

router.get(
  '/resources/:id',
  asyncHandler(async (req, res) => {
    const resource = await findPublished(req.params.id);

    return ok(res, publicResource(resource));
  })
);

router.get(
  '/resources/:id/file',
  asyncHandler(async (req, res) => {
    const resource = await findPublished(req.params.id);

    await streamFile(resource, res, {
      download: req.query.download === '1',
    });
  })
);

export default router;
