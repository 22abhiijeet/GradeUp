
import Resource from '../models/Resource.js';
import Department from '../models/Department.js';
import Subject from '../models/Subject.js';
import { paginate } from '../utils/helpers.js';

export async function visibilityFilter() {
  return { status: 'published' };
}

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function normalizeSlug(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function exactTextRegex(value) {
  const normalized = String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');

  return new RegExp(`^${escapeRegex(normalized)}$`, 'i');
}

function makeSearchRegex(value) {
  const escaped = escapeRegex(value)
    .trim()
    .replace(/\s+/g, '.*');

  return new RegExp(escaped, 'i');
}

async function resolveDepartment(value) {
  if (!value) return null;

  const input = String(value).trim();
  const slug = normalizeSlug(input);

  return Department.findOne({
    isActive: true,
    $or: [
      { slug },
      { name: exactTextRegex(input) },
    ],
  })
    .select('_id name slug')
    .lean();
}

/**
 * Subject documents represent branches/courses.
 * Resolve a course slug or course name using this collection.
 */
async function resolveCourse(value, departmentId) {
  if (!value) return null;

  const input = String(value).trim();
  const slug = normalizeSlug(input);

  const filter = {
    isActive: true,
    $or: [
      { slug },
      { name: exactTextRegex(input) },
    ],
  };

  if (departmentId) {
    filter.department = departmentId;
  }

  return Subject.findOne(filter)
    .select('_id name slug department')
    .lean();
}

export async function buildFilter(
  params,
  { publicOnly = true, status } = {}
) {
  const and = [];

  if (publicOnly) {
    and.push(await visibilityFilter());
  } else if (status) {
    and.push({ status });
  }

  if (params.type) {
    and.push({ type: params.type });
  }

  if (params.q) {
    const regex = makeSearchRegex(params.q);

    and.push({
      $or: [
        { title: regex },
        { description: regex },
        { tags: regex },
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
      department: exactTextRegex(department.name),
    });
  }

  // Correct course filtering:
  // branch/course name is matched against Resource.course.
  if (params.course) {
    const course = await resolveCourse(
      params.course,
      department?._id || null
    );

    const courseName = course?.name ||
      String(params.course).trim().replace(/-/g, ' ');

    and.push({
      course: exactTextRegex(courseName),
    });
  }

  // Academic subject filtering:
  // Resource.subject stores academic subject names.
  //
  // Backward compatibility:
  // if an older frontend sends a branch slug through "subject",
  // resolve it as a course and match Resource.course.
  else if (params.subject) {
    const possibleCourse = await resolveCourse(
      params.subject,
      department?._id || null
    );

    if (possibleCourse) {
      and.push({
        course: exactTextRegex(possibleCourse.name),
      });
    } else {
      const subjectName = String(params.subject)
        .trim()
        .replace(/-/g, ' ');

      and.push({
        subject: exactTextRegex(subjectName),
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

  return and.length ? { $and: and } : {};
}

const sortFor = (sort, dateField) => ({
  newest: { [dateField]: -1, _id: -1 },
  oldest: { [dateField]: 1, _id: 1 },
  title_asc: { title: 1 },
  title_desc: { title: -1 },
})[sort || 'newest'];

function getSafePopulatePaths(populate = []) {
  return populate.filter((entry) => {
    const path = typeof entry === 'string' ? entry : entry?.path;

    if (!path) return false;

    const schemaPath = Resource.schema.path(path);

    return Boolean(schemaPath?.options?.ref);
  });
}

export async function runList(
  filter,
  params,
  { dateField = 'publishedAt', populate = [] } = {}
) {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 12));
  const sort = params.sort || 'newest';

  if (filter === null) {
    return {
      items: [],
      pagination: paginate(page, limit, 0),
    };
  }

  let query = Resource.find(filter)
    .populate(getSafePopulatePaths(populate))
    .sort(sortFor(sort, dateField))
    .skip((page - 1) * limit)
    .limit(limit);

  if (sort.startsWith('title')) {
    query = query.collation({
      locale: 'en',
      strength: 2,
    });
  }

  const [items, total] = await Promise.all([
    query.lean(),
    Resource.countDocuments(filter),
  ]);

  return {
    items,
    pagination: paginate(page, limit, total),
  };
}
