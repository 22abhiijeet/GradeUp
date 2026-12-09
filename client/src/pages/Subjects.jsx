import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Library } from 'lucide-react';
import Tile from '../components/resources/Tile';
import { Breadcrumbs, EmptyState, ErrorState, PageHeader, SkeletonGrid, Button, stagger } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { subjectIcon } from '../utils/icons';
import { TYPE_LABEL } from '../utils';

const VALID_COURSES = new Set([
  // UIE
  "Computer Science Engineering (CSE)", "CSE with AI & ML", "CSE with Data Science", "CSE with Cloud Computing", "CSE with Cyber Security", "Aerospace Engineering", "Automobile Engineering", "Chemical Engineering", "Civil Engineering", "Electrical Engineering", "Electronics & Communication Engineering (ECE)", "Information Technology (IT)", "Mechanical Engineering", "Mechatronics Engineering", "Biotechnology Engineering", "Food Technology Engineering", "M.E. Computer Science Engineering", "M.E. Automobile Engineering", "M.E. Electronics & Communication Engineering", "M.E. Electrical Engineering", "M.E. Mechanical Engineering", "M.E. Civil Engineering (Structural / Construction / Environment)",
  // UIC
  "Bachelor of Computer Applications (BCA)", "BCA Hons. with AR/VR", "BCA Hons. with UI/UX Design", "BCA Hons. with Data Science", "B.Sc. Hons. Computer Science", "Master of Computer Applications (MCA)", "MCA with AI & ML", "MCA with Cloud Computing & DevOps",
  // AIT
  "BBA Hons. Business Analytics (with IBM)", "BBA Hons. Digital Marketing", "BBA Hons. Strategic HR", "MBA Business Analytics (with IBM)", "MBA Data Science/AI (with SAS)", "MBA Banking & Financial Services", "MBA FinTech & AI", "MBA Logistics & Supply Chain Management", "MBA Healthcare & Pharmaceutical Management", "MBA Strategic HR",
  // USB
  "Bachelor of Business Administration (BBA)", "BBA Hons.", "BBA Family Business", "BBA Digital Marketing", "BBA Retail Management", "BBA Tourism & Travel Management", "BBA Banking & Finance", "MBA (Dual Specialization - Marketing, Finance, HR)", "MBA International Business", "MBA Entrepreneurship",
  // GSFA
  "B.Com (Hons.)", "B.Com Hons. with Research", "B.Com Hons. Forensic Accounting & Fraud Investigation (with Grant Thornton)", "B.Com Hons. Applied Finance & Analytics (with ACCA/NISM)", "Master of Commerce (M.Com)",
  // UIS
  "B.Sc. Hons. Physics", "B.Sc. Hons. Chemistry", "B.Sc. Hons. Mathematics", "B.Sc. Hons. Forensic Science", "B.Sc. Hons. Medical", "B.Sc. Hons. Non-Medical", "B.Sc. Hons. CSM (Chemistry, Software Development & Mathematics)", "M.Sc. Physics", "M.Sc. Chemistry", "M.Sc. Mathematics", "M.Sc. Industrial Chemistry", "M.Sc. Forensic Science", "M.Sc. Data Science", "Ph.D. in Sciences",
  // UIPS
  "Bachelor of Pharmacy (B.Pharm)", "Doctor of Pharmacy (Pharm.D)", "Pharm.D (Post Baccalaureate)", "M.Pharm Pharmacology", "M.Pharm Pharmaceutics", "M.Pharm Pharmaceutical Chemistry", "M.Pharm Industrial Pharmacy", "Ph.D. in Pharmaceutical Sciences",
  // UIB
  "B.Sc. Hons. Biotechnology", "B.Sc. Hons. Microbiology", "M.Sc. Biotechnology", "M.Sc. Microbiology", "M.Sc. Botany", "M.Sc. Zoology", "M.Sc. Bioinformatics",
  // UIAHS
  "Bachelor of Physiotherapy (BPT)", "Bachelor of Optometry (B.Optom)", "B.Sc. Hons. Medical Laboratory Technology (MLT)", "B.Sc. Hons. Nutrition & Dietetics", "B.Sc. Medical Radiology & Imaging Technology (MRIT)", "B.Sc. Operation Theatre Technology (OTT)", "M.Sc. Nutrition & Dietetics", "M.Sc. Medical Laboratory Technology", "Master of Optometry (M.Optom)",
  // UIA
  "Bachelor of Architecture (B.Arch)", "Master of Architecture (M.Arch)",
  // UID
  "Bachelor of Design (B.Des) Interior Design", "B.Des Fashion Design", "B.Des Product Design", "B.Des Industrial Design", "B.Sc. Fashion & Design", "Bachelor of Fine Arts (BFA)", "Master of Design (M.Des)",
  // UILAH
  "Bachelor of Arts (BA General)", "BA Hons. Liberal Arts", "BA Hons. Psychology", "BA Hons. Economics", "BA Hons. Sociology", "BA Hons. Social Work", "Master of Arts (MA) English", "MA Psychology", "MA Clinical Psychology", "MA Economics",
  // UIFVA
  "B.Sc. Hons. Animation, VFX & Gaming", "B.Sc. Digital Film Making", "M.Sc. Animation & Multimedia Technology",
  // UIMS
  "BA Hons. Journalism & Mass Communication (BJMC)", "MA Journalism & Mass Communication (MJMC)",
  // UILS
  "BA LLB (Hons.) - 5 Years Integrated", "B.Com LLB (Hons.) - 5 Years Integrated", "BBA LLB (Hons.) - 5 Years Integrated", "Bachelor of Laws (LLB) - 3 Years", "Master of Laws (LLM)",
  // UITHM
  "B.Sc. Hons. Hotel & Hospitality Management (H&HM)", "B.Sc. Hons. Airlines & Airport Management", "B.Sc. Hons. Travel & Tourism Management", "B.Sc. Hons. Culinary Sciences", "MBA in Tourism & Hospitality Management",
  // UITTR
  "BA + B.Ed Integrated (4 Years)", "B.Sc + B.Ed Integrated (4 Years)", "Bachelor of Physical Education (B.P.Ed)", "Master of Arts (MA) Education"
]);

export default function Subjects() {
  const type = useLocation().pathname.split('/')[1];
  const { dept } = useParams();
  const d = useFetch((s) => get(`/departments/${dept}`, undefined, s), [dept]);
  const subs = useFetch((s) => get('/subjects', { department: dept, type }, s), [dept, type]);
  const name = d.data?.data?.name;
  useTitle(name);

  if (d.error) {
    return (
      <div className="container-page py-12">
        <ErrorState
          message={d.error === 'Department not found.' ? 'That department does not exist or is inactive.' : d.error}
          onRetry={d.reload}
        />
        <Button as={Link} to={`/${type}`} variant="secondary" className="mt-4">Back to departments</Button>
      </div>
    );
  }

  const list = (subs.data?.data || []).filter((s) => VALID_COURSES.has(s.name?.trim()));

  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: TYPE_LABEL[type], to: `/${type}` }, { label: name || '…' }]} />
      <PageHeader title={name || 'Department'} subtitle={`Pick a course to see its published ${TYPE_LABEL[type]}.`} />
      {subs.loading ? (
        <SkeletonGrid n={6} className="h-44" />
      ) : subs.error ? (
        <ErrorState message={subs.error} onRetry={subs.reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No active courses in this department"
          action={<Button as={Link} to={`/${type}`} variant="secondary">Choose another department</Button>}
        />
      ) : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <Tile
              key={s.id}
              to={`/${type}/${dept}/${s.slug}`}
              icon={subjectIcon(s.name)}
              title={s.name}
              text={s.description}
              count={s.resourceCount}
              countLabel={TYPE_LABEL[type]}
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}