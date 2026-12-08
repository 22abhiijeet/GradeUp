import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus } from 'lucide-react';
import { Button, EmptyState, ErrorState, Input, Modal, PageHeader, Select, Skeleton, Textarea } from '../components/common/ui';
import { get, patch, post, errMsg } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { cn } from '../utils';

const Active = ({ on }) => <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', on ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300' : 'border-slate-500/40 bg-slate-500/15 text-slate-300')}>{on ? '● Active' : '○ Inactive'}</span>;

function EditModal({ kind, item, depts, onClose, onSaved }) {
  const isSub = kind === 'subject';
  const [f, setF] = useState({ name: item?.name || '', slug: item?.slug || '', description: item?.description || '', isActive: item?.isActive ?? true, department: item?.department?.id || depts[0]?.id || '' });
  const [busy, setBusy] = useState(false);
  const up = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { name: f.name, slug: f.slug || undefined, description: f.description, isActive: f.isActive, ...(isSub ? { department: f.department } : {}) };
    try {
      const res = item ? await patch(`/admin/${kind}s/${item.id}`, body) : await post(`/admin/${kind}s`, body);
      toast.success(res.message); await onSaved(); onClose();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={`${item ? 'Edit' : 'New'} ${kind}`}>
      <form onSubmit={save} className="space-y-4">
        <Input id="n" label="Name" value={f.name} onChange={up('name')} required minLength={2} />
        <Input id="s" label="Slug" value={f.slug} onChange={up('slug')} hint="Used in URLs. Leave blank to generate from the name." />
        {isSub && <Select id="d" label="Department" value={f.department} onChange={up('department')} required>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>}
        <Textarea id="ds" label="Description" value={f.description} onChange={up('description')} maxLength={300} />
        <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" className="accent-indigo-500" checked={f.isActive} onChange={up('isActive')} />Active (visible to the public)</label>
        <div className="flex justify-end gap-3"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div>
      </form>
    </Modal>
  );
}

function Manager({ kind }) {
  const plural = `${kind}s`;
  useTitle(`Manage ${plural}`);
  const [edit, setEdit] = useState(null); // {item?}
  const [dep, setDep] = useState('');
  const depts = useFetch((s) => get('/admin/departments', undefined, s), []);
  const list = useFetch((s) => (kind === 'department' ? get('/admin/departments', undefined, s) : get('/admin/subjects', { department: dep || undefined }, s)), [kind, dep]);
  const rows = list.data?.data || [];
  const toggle = async (r) => { try { await patch(`/admin/${plural}/${r.id}`, { isActive: !r.isActive }); toast.success(r.isActive ? 'Deactivated (hidden publicly, data kept)' : 'Activated'); list.reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <>
      <PageHeader title={`${kind === 'department' ? 'Departments' : 'Subjects'}`} subtitle="Deactivating hides an item from the public without deleting any resources.">
        <div className="flex gap-2">
          {kind === 'subject' && <select aria-label="Filter by department" value={dep} onChange={(e) => setDep(e.target.value)} className="input !w-auto"><option value="">All departments</option>{(depts.data?.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
          <Button onClick={() => setEdit({})} disabled={kind === 'subject' && !depts.data?.data?.length}><Plus className="h-4 w-4" />Add {kind}</Button>
        </div>
      </PageHeader>
      {list.loading ? <Skeleton className="h-64" /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} />
        : rows.length === 0 ? <EmptyState title={`No ${plural} yet`} text={`Add one, or run "npm run seed" in the server folder.`} />
        : <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-slate-400"><tr>{['Name', 'Slug', kind === 'subject' ? 'Department' : 'Description', 'Resources', 'Status', ''].map((h) => <th scope="col" key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">{rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/[.03]">
                <td className="px-4 py-3 font-medium text-white">{r.name}</td><td className="px-4 py-3 font-mono text-xs text-slate-400">{r.slug}</td>
                <td className="px-4 py-3 text-slate-400">{kind === 'subject' ? r.department.name : r.description || '—'}</td><td className="px-4 py-3 text-slate-400">{r.resourceCount}</td>
                <td className="px-4 py-3"><Active on={r.isActive} /></td>
                <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setEdit({ item: r })}><Pencil className="h-4 w-4" />Edit</Button><Button size="sm" variant="secondary" onClick={() => toggle(r)}>{r.isActive ? 'Deactivate' : 'Activate'}</Button></td>
              </tr>))}</tbody></table></div>}
      {edit && <EditModal kind={kind} item={edit.item} depts={depts.data?.data || []} onClose={() => setEdit(null)} onSaved={async () => { list.reload(); depts.reload(); }} />}
    </>
  );
}
export const AdminDepartments = () => <Manager kind="department" />;
export const AdminSubjects = () => <Manager kind="subject" />;
