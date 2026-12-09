import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Download, Eye, FileText, Image as ImageIcon } from 'lucide-react';
import { Button, TypeBadge, rise } from '../common/ui';
import { fileUrl } from '../../services/api';
import { fmtDate, fmtSize } from '../../utils';

export default function ResourceCard({ r, scope = 'public' }) {
  const Icon = r.fileFormat === 'pdf' ? FileText : ImageIcon;
  const deptName = typeof r.department === 'string' ? r.department : r.department?.name;

  return (
    <motion.article variants={rise} className="card card-hover flex flex-col p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <TypeBadge type={r.type} />
          {r.type === 'pyq' && r.examType && (
            <span className="rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
              {r.examType}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-xs font-semibold uppercase text-slate-300"><Icon className="h-3 w-3" aria-hidden />{r.fileFormat}</span>
      </div>
      <h3 className="break-words text-lg font-bold leading-snug text-white">{r.title}</h3>
      {(deptName || r.course) && (
        <p className="mt-1 text-sm text-slate-400">
          {[r.course, deptName].filter(Boolean).join(' · ')}
        </p>
      )}
      {r.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{r.description}</p>}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" aria-hidden />{fmtDate(r.publishedAt)}</span>
        {r.semester && <span>Sem {r.semester}</span>}
        {r.academicYear && <span>{r.academicYear}</span>}
        <span>{fmtSize(r.fileSize)}</span>
        <span>by {r.uploaderName}</span>
      </div>
      <div className="mt-auto flex gap-2 pt-5">
        <Button as={Link} to={`/resource/${r.id}`} size="sm" className="flex-1"><Eye className="h-4 w-4" />Preview</Button>
        <Button as="a" href={fileUrl(r.id, { download: true, scope })} variant="secondary" size="sm" className="flex-1" aria-label={`Download ${r.title}`}><Download className="h-4 w-4" />Download</Button>
      </div>
    </motion.article>
  );
}