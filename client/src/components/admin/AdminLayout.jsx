import { NavLink, Outlet } from 'react-router-dom';
import { Building2, ClipboardCheck, Clock, Layers, LayoutDashboard } from 'lucide-react';
import { cn } from '../../utils';

const items = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true }, { to: '/admin/pending', label: 'Pending approvals', icon: Clock },
  { to: '/admin/resources', label: 'All resources', icon: ClipboardCheck }, { to: '/admin/departments', label: 'Departments', icon: Building2 }, { to: '/admin/subjects', label: 'Subjects', icon: Layers },
];
const cls = ({ isActive }) => cn('flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition', isActive ? 'bg-indigo-500/20 text-indigo-200' : 'text-slate-400 hover:bg-white/5 hover:text-white');

export default function AdminLayout() {
  return (
    <div className="container-page flex flex-col gap-6 py-8 lg:flex-row">
      <aside className="lg:w-60 lg:shrink-0">
        <nav aria-label="Admin" className="card flex gap-1 overflow-x-auto p-2 lg:sticky lg:top-24 lg:flex-col">
          {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={cls}><i.icon className="h-4 w-4" aria-hidden />{i.label}</NavLink>)}
        </nav>
      </aside>
      <section className="min-w-0 flex-1"><Outlet /></section>
    </div>
  );
}
