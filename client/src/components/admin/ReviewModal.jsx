import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, EyeOff, Save, Trash2, XCircle } from 'lucide-react';
import { Button, ConfirmDialog, Input, Modal, Select, StatusBadge, Textarea, TypeBadge, Spinner } from '../common/ui';
import FileViewer from '../resources/FileViewer';
import { get, patch, post, del, errMsg, fileUrl } from '../../services/api';
import { fmtDate, fmtSize } from '../../utils';

const DEPARTMENT_COURSES = {
  "University Institute of Engineering (UIE)": [
    "Computer Science Engineering (CSE)", "CSE with AI & ML", "CSE with Data Science", "CSE with Cloud Computing", "CSE with Cyber Security", "Aerospace Engineering", "Automobile Engineering", "Chemical Engineering", "Civil Engineering", "Electrical Engineering", "Electronics & Communication Engineering (ECE)", "Information Technology (IT)", "Mechanical Engineering", "Mechatronics Engineering", "Biotechnology Engineering", "Food Technology Engineering", "M.E. Computer Science Engineering", "M.E. Automobile Engineering", "M.E. Electronics & Communication Engineering", "M.E. Electrical Engineering", "M.E. Mechanical Engineering", "M.E. Civil Engineering (Structural / Construction / Environment)"
  ],
  "University Institute of Computing (UIC)": [
    "Bachelor of Computer Applications (BCA)", "BCA Hons. with AR/VR", "BCA Hons. with UI/UX Design", "BCA Hons. with Data Science", "B.Sc. Hons. Computer Science", "Master of Computer Applications (MCA)", "MCA with AI & ML", "MCA with Cloud Computing & DevOps"
  ],
  "Apex Institute of Technology (AIT)": [
    "BBA Hons. Business Analytics (with IBM)", "BBA Hons. Digital Marketing", "BBA Hons. Strategic HR", "MBA Business Analytics (with IBM)", "MBA Data Science/AI (with SAS)", "MBA Banking & Financial Services", "MBA FinTech & AI", "MBA Logistics & Supply Chain Management", "MBA Healthcare & Pharmaceutical Management", "MBA Strategic HR"
  ],
  "University School of Business (USB)": [
    "Bachelor of Business Administration (BBA)", "BBA Hons.", "BBA Family Business", "BBA Digital Marketing", "BBA Retail Management", "BBA Tourism & Travel Management", "BBA Banking & Finance", "MBA (Dual Specialization - Marketing, Finance, HR)", "MBA International Business", "MBA Entrepreneurship"
  ],
  "Global School of Finance and Accounting (GSFA)": [
    "B.Com (Hons.)", "B.Com Hons. with Research", "B.Com Hons. Forensic Accounting & Fraud Investigation (with Grant Thornton)", "B.Com Hons. Applied Finance & Analytics (with ACCA/NISM)", "Master of Commerce (M.Com)"
  ],
  "University Institute of Sciences (UIS)": [
    "B.Sc. Hons. Physics", "B.Sc. Hons. Chemistry", "B.Sc. Hons. Mathematics", "B.Sc. Hons. Forensic Science", "B.Sc. Hons. Medical", "B.Sc. Hons. Non-Medical", "B.Sc. Hons. CSM (Chemistry, Software Development & Mathematics)", "M.Sc. Physics", "M.Sc. Chemistry", "M.Sc. Mathematics", "M.Sc. Industrial Chemistry", "M.Sc. Forensic Science", "M.Sc. Data Science", "Ph.D. in Sciences"
  ],
  "University Institute of Pharma Sciences (UIPS) & UIPSR": [
    "Bachelor of Pharmacy (B.Pharm)", "Doctor of Pharmacy (Pharm.D)", "Pharm.D (Post Baccalaureate)", "M.Pharm Pharmacology", "M.Pharm Pharmaceutics", "M.Pharm Pharmaceutical Chemistry", "M.Pharm Industrial Pharmacy", "Ph.D. in Pharmaceutical Sciences"
  ],
  "University Institute of Biotechnology (UIB)": [
    "B.Sc. Hons. Biotechnology", "B.Sc. Hons. Microbiology", "M.Sc. Biotechnology", "M.Sc. Microbiology", "M.Sc. Botany", "M.Sc. Zoology", "M.Sc. Bioinformatics"
  ],
  "University Institute of Allied Health Sciences (UIAHS)": [
    "Bachelor of Physiotherapy (BPT)", "Bachelor of Optometry (B.Optom)", "B.Sc. Hons. Medical Laboratory Technology (MLT)", "B.Sc. Hons. Nutrition & Dietetics", "B.Sc. Medical Radiology & Imaging Technology (MRIT)", "B.Sc. Operation Theatre Technology (OTT)", "M.Sc. Nutrition & Dietetics", "M.Sc. Medical Laboratory Technology", "Master of Optometry (M.Optom)"
  ],
  "University Institute of Architecture (UIA)": [
    "Bachelor of Architecture (B.Arch)", "Master of Architecture (M.Arch)"
  ],
  "University Institute of Design (UID)": [
    "Bachelor of Design (B.Des) Interior Design", "B.Des Fashion Design", "B.Des Product Design", "B.Des Industrial Design", "B.Sc. Fashion & Design", "Bachelor of Fine Arts (BFA)", "Master of Design (M.Des)"
  ],
  "University Institute of Liberal Arts & Humanities (UILAH)": [
    "Bachelor of Arts (BA General)", "BA Hons. Liberal Arts", "BA Hons. Psychology", "BA Hons. Economics", "BA Hons. Sociology", "BA Hons. Social Work", "Master of Arts (MA) English", "MA Psychology", "MA Clinical Psychology", "MA Economics"
  ],
  "University Institute of Film and Visual Arts (UIFVA)": [
    "B.Sc. Hons. Animation, VFX & Gaming", "B.Sc. Digital Film Making", "M.Sc. Animation & Multimedia Technology"
  ],
  "University Institute of Media Studies (UIMS)": [
    "BA Hons. Journalism & Mass Communication (BJMC)", "MA Journalism & Mass Communication (MJMC)"
  ],
  "University Institute of Legal Studies (UILS)": [
    "BA LLB (Hons.) - 5 Years Integrated", "B.Com LLB (Hons.) - 5 Years Integrated", "BBA LLB (Hons.) - 5 Years Integrated", "Bachelor of Laws (LLB) - 3 Years", "Master of Laws (LLM)"
  ],
  "University Institute of Tourism & Hospitality Management (UITHM)": [
    "B.Sc. Hons. Hotel & Hospitality Management (H&HM)", "B.Sc. Hons. Airlines & Airport Management", "B.Sc. Hons. Travel & Tourism Management", "B.Sc. Hons. Culinary Sciences", "MBA in Tourism & Hospitality Management"
  ],
  "University Institute of Teacher Training And Research (UITTR)": [
    "BA + B.Ed Integrated (4 Years)", "B.Sc + B.Ed Integrated (4 Years)", "Bachelor of Physical Education (B.P.Ed)", "Master of Arts (MA) Education"
  ]
};

export default function ReviewModal({ id, onClose, onChanged }) {
  const [r, setR] = useState(null);
  const [form, setForm] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState('');

  const load = async () => {
    const [a, h] = await Promise.all([get(`/admin/resources/${id}`), get(`/admin/resources/${id}/history`)]);
    setR(a.data); 
    setHistory(h.data);
    const x = a.data;

    let matchedDept = '';
    if (x.department) {
      const cleanDept = x.department.trim().toLowerCase();
      const foundKey = Object.keys(DEPARTMENT_COURSES).find((k) => {
        const keyLower = k.toLowerCase();
        return keyLower === cleanDept || keyLower.includes(cleanDept) || cleanDept.includes(keyLower);
      });
      matchedDept = foundKey || x.department;
    }

    setForm({ 
      title: x.title || '', 
      type: x.type || 'notes', 
      department: matchedDept, 
      course: x.course || '', 
      subject: x.subject || '', 
      semester: x.semester ? String(x.semester) : '', 
      academicYear: x.academicYear || '', 
      description: x.description || '', 
      tags: (x.tags || []).join(', ') 
    });
  };

  useEffect(() => { 
    load().catch((e) => { toast.error(errMsg(e)); onClose(); }); 
  }, [id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k === 'department' ? { course: '' } : {}) }));
  
  const run = async (key, fn, doneMsg, close) => {
    setBusy(key);
    try { 
      const res = await fn(); 
      toast.success(res?.message || doneMsg); 
      await onChanged(); 
      if (close) onClose(); 
      else await load(); 
      setConfirm(null); 
      setReason(''); 
    } catch (e) { 
      toast.error(errMsg(e)); 
    } finally { 
      setBusy(''); 
    }
  };

  const save = () => run('save', () => patch(`/admin/resources/${id}`, { ...form, tags: form.tags }), 'Saved');
  const approve = () => run('approve', async () => { await patch(`/admin/resources/${id}`, form); return post(`/admin/resources/${id}/approve`); }, 'Published', true);

  const availableCourses = form?.department ? DEPARTMENT_COURSES[form.department] || [] : [];

  return (
    <>
      <Modal open onClose={onClose} title={r ? `Review: ${r.originalTitle}` : 'Loading…'} wide>
        {!r || !form ? <Spinner /> : (
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div><FileViewer src={fileUrl(id, { scope: 'admin' })} downloadSrc={fileUrl(id, { scope: 'admin', download: true })} format={r.fileFormat} title={r.title} /></div>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2"><StatusBadge status={r.status} /><TypeBadge type={r.type} /></div>
              <p className="text-xs text-slate-400">By {r.contributor?.name} ({r.contributor?.email}) · {fmtDate(r.submittedAt)} · {r.fileFormat.toUpperCase()} · {fmtSize(r.fileSize)}</p>
              {r.rejectionReason && <p className="rounded-lg bg-red-500/10 p-2 text-xs text-red-300">Rejected: {r.rejectionReason}</p>}
              
              <Input id="rt" label="Title (shown publicly)" value={form.title} onChange={set('title')} maxLength={150} />
              
              <div className="grid grid-cols-2 gap-3">
                <Select id="rty" label="Category" value={form.type} onChange={set('type')}><option value="notes">Notes</option><option value="pyq">PYQ</option></Select>
                <Select id="rsem" label="Semester" value={form.semester} onChange={set('semester')}><option value="">—</option>{Array.from({ length: 8 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</Select>
              </div>

              <Select id="rd" label="Department" value={form.department} onChange={set('department')}>
                <option value="">Select department</option>
                {Object.keys(DEPARTMENT_COURSES).map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>

              <Select id="rc" label="Course / Branch" value={form.course} onChange={set('course')} disabled={!form.department}>
                <option value="">{form.department ? 'Select course' : 'Choose department first'}</option>
                {availableCourses.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>

              <Input id="rs" label="Subject Name" value={form.subject} onChange={set('subject')} placeholder="e.g. Data Structures" />

              <Input id="ry" label="Academic year" value={form.academicYear} onChange={set('academicYear')} placeholder="2024-25" />
              <Input id="rtag" label="Tags" value={form.tags} onChange={set('tags')} />
              <Textarea id="rdesc" label="Description" value={form.description} onChange={set('description')} maxLength={1000} />
              
              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                <Button variant="secondary" size="sm" loading={busy === 'save'} onClick={save}><Save className="h-4 w-4" />Save changes</Button>
                {r.status === 'pending' && <><Button variant="success" size="sm" loading={busy === 'approve'} onClick={approve}><CheckCircle2 className="h-4 w-4" />Approve & publish</Button><Button variant="danger" size="sm" onClick={() => setConfirm('reject')}><XCircle className="h-4 w-4" />Reject</Button></>}
                {r.status === 'published' && <Button variant="secondary" size="sm" onClick={() => setConfirm('unpublish')}><EyeOff className="h-4 w-4" />Unpublish</Button>}
                <Button variant="ghost" size="sm" onClick={() => setConfirm('delete')} className="ml-auto text-red-300"><Trash2 className="h-4 w-4" />Delete</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirm === 'reject'} title="Reject submission" message="The contributor will see this reason." confirmLabel="Reject" danger loading={busy === 'reject'} onClose={() => setConfirm(null)}
        onConfirm={() => !reason.trim() ? toast.error('Please enter a reason.') : run('reject', () => post(`/admin/resources/${id}/reject`, { reason }), 'Rejected', true)}>
        <Textarea id="reason" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
      </ConfirmDialog>
      <ConfirmDialog open={confirm === 'unpublish'} title="Unpublish resource" message="It will disappear from public browsing." confirmLabel="Unpublish" loading={busy === 'unpublish'} onClose={() => setConfirm(null)} onConfirm={() => run('unpublish', () => post(`/admin/resources/${id}/unpublish`, {}), 'Unpublished', true)} />
      <ConfirmDialog open={confirm === 'delete'} title="Permanently delete" message="This removes the record and stored file." confirmLabel="Delete forever" danger loading={busy === 'delete'} onClose={() => setConfirm(null)} onConfirm={() => run('delete', () => del(`/admin/resources/${id}`), 'Deleted', true)} />
    </>
  );
}