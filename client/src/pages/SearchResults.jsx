import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SearchX, X } from 'lucide-react';
import SearchBar from '../components/resources/SearchBar';
import ResourceCard from '../components/resources/ResourceCard';
import { Breadcrumbs, Button, EmptyState, ErrorState, PageHeader, Pagination, SkeletonGrid, stagger } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { cn } from '../utils';

const TYPES = [['', 'All'], ['notes', 'Notes'], ['pyq', 'PYQ']];
const EXAM_TYPES = ['MST-1', 'MST-2', 'EST', 'Other'];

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

export default function SearchResults() {
  useTitle('Search');
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const type = ['notes', 'pyq'].includes(sp.get('type')) ? sp.get('type') : '';
  const examType = sp.get('examType') || '';
  const department = sp.get('department') || '';
  const course = sp.get('course') || '';
  const semester = sp.get('semester') || '';
  const page = Math.max(1, parseInt(sp.get('page'), 10) || 1);

  const [depts, setDepts] = useState([]);
  useEffect(() => { get('/departments').then((r) => setDepts(r.data)).catch(() => {}); }, []);

  const selectedDeptObj = depts.find(d => d.slug === department);
  const availableCourses = selectedDeptObj ? DEPARTMENT_COURSES[selectedDeptObj.name] || [] : [];

  const { data, loading, error, reload } = useFetch(
    (s) => get('/resources/search', { q, type, examType, department, course, semester, page, limit: 9 }, s),
    [q, type, examType, department, course, semester, page]
  );

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    if (k !== 'page') n.delete('page');
    if (k === 'department') n.delete('course');
    if (k === 'type' && v === 'notes') n.delete('examType');
    setSp(n, { replace: k === 'page' ? false : true });
  };

  const items = data?.data || [];
  const active = q || type || examType || department || course || semester;

  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
      <PageHeader title={q ? `Results for “${q}”` : 'Search resources'} subtitle={data ? `${data.pagination.total} published resource${data.pagination.total === 1 ? '' : 's'} found` : 'Search notes and previous year question papers.'} />
      <div className="mb-5 max-w-3xl"><SearchBar initial={q} type={type || undefined} onSubmit={(t) => set('q', t)} autoFocus={!q} /></div>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Resource type" className="inline-flex rounded-xl border border-white/10 bg-ink-800 p-1">
          {TYPES.map(([v, l]) => <button key={l} aria-pressed={type === v} onClick={() => set('type', v)} className={cn('rounded-lg px-4 py-1.5 text-sm font-medium transition', type === v ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white')}>{l}</button>)}
        </div>

        {type !== 'notes' && (
          <select aria-label="Exam type" value={examType} onChange={(e) => set('examType', e.target.value)} className="input !w-auto">
            <option value="">Any exam (MST / EST)</option>
            {EXAM_TYPES.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>
        )}

        <select aria-label="Department" value={department} onChange={(e) => set('department', e.target.value)} className="input !w-auto">
          <option value="">All departments</option>
          {depts.map((d) => <option key={d.id} value={d.slug}>{d.name}</option>)}
        </select>

        <select aria-label="Course" value={course} onChange={(e) => set('course', e.target.value)} disabled={!department} className="input !w-auto">
          <option value="">{department ? 'All courses / branches' : 'Pick a department first'}</option>
          {availableCourses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select aria-label="Semester" value={semester} onChange={(e) => set('semester', e.target.value)} className="input !w-auto">
          <option value="">Any semester</option>
          {Array.from({ length: 8 }, (_, i) => <option key={i} value={i + 1}>Semester {i + 1}</option>)}
        </select>

        {active && <Button variant="ghost" size="sm" onClick={() => setSp({}, { replace: true })}><X className="h-4 w-4" />Clear all</Button>}
      </div>

      {loading ? <SkeletonGrid n={6} className="h-56" /> : error ? <ErrorState message={error} onRetry={reload} />
        : items.length === 0 ? <EmptyState icon={SearchX} title={active ? 'No matching resources' : 'Nothing published yet'} text={q ? `We couldn't find anything for “${q}”. Check the spelling or clear some filters.` : 'Try a search term or change the filters.'} action={<Button as={Link} to="/explore" variant="secondary">Browse by department</Button>} />
        : <><motion.div key={`${q}${type}${examType}${department}${course}${semester}${page}`} variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((r) => <ResourceCard key={r.id} r={r} />)}</motion.div>
            <Pagination pagination={data.pagination} onPage={(p) => set('page', String(p))} /></>}
    </div>
  );
}