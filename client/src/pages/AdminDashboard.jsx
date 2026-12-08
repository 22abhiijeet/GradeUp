import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Clock, FileStack, Layers, XCircle } from 'lucide-react';
import { ErrorState, PageHeader, Skeleton } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { fmtDate } from '../utils';

export default function AdminDashboard() {
  useTitle('Admin');
  const { data, loading, error, reload } = useFetch((s) => get('/admin/dashboard', undefined, s), []);
  const d = data?.data;
  const cards = d && [
    ['Total resources', d.totalResources, FileStack, '/admin/resources'], ['Pending', d.pending, Clock, '/admin/pending'], ['Published', d.published, CheckCircle2, '/admin/resources?status=published'],
    ['Rejected', d.rejected, XCircle, '/admin/resources?status=rejected'], ['Departments', d.departments, Building2, '/admin/departments'], ['Subjects', d.subjects, Layers, '/admin/subjects'],
  ];
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Live figures from the database." />
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            {loading ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />) : cards.map(([l, v, Icon, to]) => (
              <Link key={l} to={to} className="card card-hover p-5"><Icon className="mb-3 h-5 w-5 text-indigo-300" aria-hidden /><div className="text-3xl font-extrabold text-white">{v}</div><div className="text-sm text-slate-400">{l}</div></Link>
            ))}
          </div>
          <h2 className="mb-3 mt-10 text-lg font-bold text-white">Recent moderation activity</h2>
          {d && d.recentActivity.length === 0 ? <p className="text-sm text-slate-500">No moderation activity yet.</p> : (
            <ul className="card divide-y divide-white/5">{d?.recentActivity.map((a) => <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"><span><b className="capitalize text-white">{a.action}</b> <span className="text-slate-300">“{a.resourceTitle}”</span> <span className="text-slate-500">by {a.moderator}</span></span><span className="text-xs text-slate-500">{fmtDate(a.createdAt)}</span></li>)}</ul>
          )}
        </>
      )}
    </>
  );
}
