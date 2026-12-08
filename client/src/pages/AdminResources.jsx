import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { Button, EmptyState, ErrorState, PageHeader, Pagination, Skeleton, StatusBadge, TypeBadge } from '../components/common/ui';
import ReviewModal from '../components/admin/ReviewModal';
import { get } from '../services/api';
import { useDebounce, useFetch, useTitle } from '../hooks';
import { fmtDate, fmtSize } from '../utils';

/** Used for both "Pending approvals" (fixedStatus="pending") and "All resources". */
export default function AdminResources({ fixedStatus }) {
  useTitle(fixedStatus ? 'Pending approvals' : 'Resources');
  const [sp] = useSearchParams();
  const [f, setF] = useState({ q: '', contributor: '', type: '', status: fixedStatus || sp.get('status') || '', from: '', to: '', sort: 'newest' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const dq = useDebounce(f.q); const dc = useDebounce(f.contributor);
  useEffect(() => setPage(1), [dq, dc, f.type, f.status, f.from, f.to, f.sort]);

  const url = fixedStatus ? '/admin/resources/pending' : '/admin/resources';
  const { data, loading, error, reload } = useFetch((s) => get(url, { q: dq, contributor: dc, type: f.type, status: fixedStatus ? undefined : f.status, from: f.from, to: f.to, sort: f.sort, page }, s), [url, dq, dc, f.type, f.status, f.from, f.to, f.sort, page]);
  const items = data?.data || [];
  const up = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <>
      <PageHeader title={fixedStatus ? 'Pending approvals' : 'All resources'} subtitle={fixedStatus ? 'Review uploads, fix titles, then approve or reject.' : 'Search, edit, unpublish or delete resources.'} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="relative sm:col-span-2"><span className="sr-only">Search title, subject or department</span><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" aria-hidden /><input value={f.q} onChange={up('q')} placeholder="Search title, subject, department…" className="input pl-9" /></label>
        <input aria-label="Contributor name or email" value={f.contributor} onChange={up('contributor')} placeholder="Contributor name or email" className="input" />
        <select aria-label="Category" value={f.type} onChange={up('type')} className="input"><option value="">All categories</option><option value="notes">Notes</option><option value="pyq">PYQ</option></select>
        {!fixedStatus && <select aria-label="Status" value={f.status} onChange={up('status')} className="input"><option value="">Any status</option><option value="pending">Pending</option><option value="published">Published</option><option value="rejected">Rejected</option></select>}
        <input aria-label="Submitted from" type="date" value={f.from} onChange={up('from')} className="input" />
        <input aria-label="Submitted to" type="date" value={f.to} onChange={up('to')} className="input" />
        <select aria-label="Sort" value={f.sort} onChange={up('sort')} className="input"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title_asc">Title A–Z</option></select>
      </div>
      {loading ? <Skeleton className="h-72" /> : error ? <ErrorState message={error} onRetry={reload} />
        : items.length === 0 ? <EmptyState title={fixedStatus ? 'No pending submissions' : 'No resources match'} text={fixedStatus ? 'You are all caught up.' : 'Adjust the filters.'} />
        : <><div className="card overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-slate-400"><tr>{['Title', 'Contributor', 'Dept / Subject', 'Type', 'File', 'Submitted', 'Status', ''].map((h) => <th scope="col" key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">{items.map((r) => (
              <tr key={r.id} className="align-top hover:bg-white/[.03]">
                <td className="max-w-[240px] break-words px-4 py-3 font-medium text-white">{r.title}{r.originalTitle !== r.title && <span className="block text-xs font-normal text-slate-500">orig: {r.originalTitle}</span>}</td>
                <td className="px-4 py-3 text-slate-400">{r.contributor?.name || 'Unknown'}<span className="block text-xs">{r.contributor?.email}</span></td>
                <td className="px-4 py-3 text-slate-400">{r.department?.name || 'No Department'}<span className="block text-xs">{r.subject?.name || 'No Subject'}</span></td>
                <td className="px-4 py-3">
                  <TypeBadge type={r.type} />
                  {r.type === 'pyq' && r.examType && <span className="mt-1 block text-xs font-medium text-amber-300">{r.examType}</span>}
                </td>
                <td className="px-4 py-3 text-slate-400">{r.fileFormat?.toUpperCase()}<span className="block text-xs">{fmtSize(r.fileSize)}</span></td>
                <td className="px-4 py-3 text-slate-400">{fmtDate(r.submittedAt)}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 text-right"><Button size="sm" onClick={() => setOpen(r.id)}><Eye className="h-4 w-4" />Review</Button></td>
              </tr>))}</tbody></table></div>
            <Pagination pagination={data.pagination} onPage={setPage} /></>}
      {open && <ReviewModal id={open} onClose={() => setOpen(null)} onChanged={async () => reload()} />}
    </>
  );
}