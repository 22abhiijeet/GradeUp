import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import FileViewer from '../components/resources/FileViewer';
import { Breadcrumbs, Button, ErrorState, Skeleton, TypeBadge } from '../components/common/ui';
import { get, fileUrl } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { fmtDate, fmtSize, TYPE_LABEL } from '../utils';

export default function ResourcePreview() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch((s) => get(`/resources/${id}`, undefined, s), [id]);
  const r = data?.data;
  useTitle(r?.title);

  if (loading) return <div className="container-page py-12"><Skeleton className="mb-4 h-10 w-2/3" /><Skeleton className="h-[60vh]" /></div>;
  if (error || !r) return <div className="container-page py-12"><ErrorState message={error === 'Resource not found.' ? 'This resource is not available.' : error} onRetry={reload} /><Button variant="secondary" className="mt-4" onClick={() => nav(-1)}><ArrowLeft className="h-4 w-4" />Go back</Button></div>;

  const deptName = typeof r.department === 'string' ? r.department : r.department?.name;
  const deptSlug = typeof r.department === 'object' ? r.department?.slug : null;

  const crumbs = [
    { label: 'Home', to: '/' },
    { label: TYPE_LABEL[r.type] || r.type, to: `/${r.type}` },
    ...(deptName ? [{ label: deptName, ...(deptSlug ? { to: `/${r.type}/${deptSlug}` } : {}) }] : []),
    ...(r.course ? [{ label: r.course }] : []),
    { label: r.title },
  ];

  const metaLine = [
    r.course,
    deptName,
    r.type === 'pyq' && r.examType ? r.examType : null,
    r.semester ? `Semester ${r.semester}` : null,
    r.academicYear || null,
  ].filter(Boolean).join(' · ');

  return (
    <div className="container-page py-10">
      <Breadcrumbs items={crumbs} />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={r.type} />
            {r.type === 'pyq' && r.examType && (
              <span className="rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                {r.examType}
              </span>
            )}
          </div>
          <h1 className="mt-2 break-words text-2xl font-extrabold text-white sm:text-3xl">{r.title}</h1>
          {metaLine && <p className="mt-1 text-sm text-slate-400">{metaLine}</p>}
          <p className="mt-1 text-xs text-slate-500">{r.fileFormat.toUpperCase()} · {fmtSize(r.fileSize)} · Published {fmtDate(r.publishedAt)} · by {r.uploaderName}</p>
          {r.description && <p className="mt-3 max-w-3xl text-slate-300">{r.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => nav(-1)}><ArrowLeft className="h-4 w-4" />Back</Button>
          <Button as="a" href={fileUrl(r.id, { download: true })}><Download className="h-4 w-4" />Download</Button>
        </div>
      </div>
      <FileViewer src={fileUrl(r.id)} downloadSrc={fileUrl(r.id, { download: true })} format={r.fileFormat} title={r.title} />
      <p className="mt-3 text-xs text-slate-500">Problem with this document? <Link to="/privacy#report" className="text-indigo-300 hover:underline">Learn how to report content</Link>.</p>
    </div>
  );
}