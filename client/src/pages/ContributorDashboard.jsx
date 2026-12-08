import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileUp, Upload } from 'lucide-react';
import { Breadcrumbs, Button, EmptyState, ErrorState, Modal, PageHeader, Pagination, Skeleton, StatusBadge, TypeBadge } from '../components/common/ui';
import FileViewer from '../components/resources/FileViewer';
import { useAuth } from '../context/AuthContext';
import { get, fileUrl } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { fmtDate } from '../utils';

export default function ContributorDashboard() {
  useTitle('My Uploads');
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [view, setView] = useState(null);
  const sum = useFetch((s) => get('/contributor/summary', undefined, s), []);
  const list = useFetch((s) => get('/contributor/resources', { page, limit: 10 }, s), [page]);
  const s = sum.data?.data;
  const items = list.data?.data || [];
  const cards = [['Total submissions', s?.total], ['Pending', s?.pending], ['Approved', s?.published], ['Rejected', s?.rejected]];

  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My Uploads' }]} />
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Track the status of everything you've submitted."><Button as={Link} to="/upload"><Upload className="h-4 w-4" />New upload</Button></PageHeader>
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([l, v]) => <div key={l} className="card p-5"><div className="text-3xl font-extrabold text-white">{sum.loading ? <Skeleton className="h-9 w-12" /> : v ?? 0}</div><div className="text-sm text-slate-400">{l}</div></div>)}
      </div>
      {list.loading ? <Skeleton className="h-64" /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} />
        : items.length === 0 ? <EmptyState icon={FileUp} title="You haven't uploaded anything yet" text="Share notes or question papers to help other students." action={<Button as={Link} to="/upload">Upload material</Button>} />
        : <><div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-slate-400"><tr>{['Title', 'Department / Subject', 'Type', 'Submitted', 'Status', ''].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-white/5">
                {items.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-white/[.03]">
                    <td className="max-w-xs break-words px-4 py-3 font-medium text-white">{r.title}{r.status === 'rejected' && r.rejectionReason && <p className="mt-1 text-xs font-normal text-red-300">Reason: {r.rejectionReason}</p>}</td>
                    <td className="px-4 py-3 text-slate-400">{r.department?.name}<br /><span className="text-xs">{r.subject?.name}</span></td>
                    <td className="px-4 py-3"><TypeBadge type={r.type} /></td>
                    <td className="px-4 py-3 text-slate-400">{fmtDate(r.submittedAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setView(r)} aria-label={`View ${r.title}`}><Eye className="h-4 w-4" />View</Button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <Pagination pagination={list.data.pagination} onPage={setPage} /></>}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.title || ''} wide>
        {view && <><div className="mb-4 flex flex-wrap items-center gap-3"><TypeBadge type={view.type} /><StatusBadge status={view.status} />{view.rejectionReason && <span className="text-sm text-red-300">Reason: {view.rejectionReason}</span>}</div>
          <FileViewer src={fileUrl(view.id, { scope: 'own' })} downloadSrc={fileUrl(view.id, { scope: 'own', download: true })} format={view.fileFormat} title={view.title} /></>}
      </Modal>
    </div>
  );
}
