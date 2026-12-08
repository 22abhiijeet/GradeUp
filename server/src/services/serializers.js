const base = (r) => ({
  id: String(r._id), 
  title: r.title, 
  description: r.description || '', 
  type: r.type, 
  fileFormat: r.fileFormat,
  fileSize: r.fileSize, 
  department: r.department || '',
  course: r.course || '',
  subject: r.subject || '',
  semester: r.semester || null, 
  academicYear: r.academicYear || null, 
  tags: r.tags || [],
});

export const publicResource = (r) => ({ ...base(r), publishedAt: r.publishedAt, uploaderName: r.contributor?.name || 'Contributor' });

export const contributorResource = (r) => ({
  ...base(r), status: r.status, submittedAt: r.submittedAt, publishedAt: r.publishedAt,
  moderatedAt: r.moderatedAt, rejectionReason: r.status === 'rejected' ? r.rejectionReason || null : null,
});

export const adminResource = (r) => ({
  ...base(r), status: r.status, originalTitle: r.originalTitle, submittedAt: r.submittedAt, publishedAt: r.publishedAt,
  moderatedAt: r.moderatedAt, rejectionReason: r.rejectionReason || null,
  contributor: r.contributor?.name ? { id: String(r.contributor._id), name: r.contributor.name, email: r.contributor.email } : null,
  moderator: r.moderator?.name ? { id: String(r.moderator._id), name: r.moderator.name } : null,
});