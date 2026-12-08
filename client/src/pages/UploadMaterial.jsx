import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Breadcrumbs, Button, Input, PageHeader, Select, Textarea } from '../components/common/ui';
import FileDropzone, { checkFile } from '../components/upload/FileDropzone';
import { post, errMsg } from '../services/api';
import { useTitle } from '../hooks';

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

const schema = z.object({
  title: z.string().trim().min(3, 'Title is too short').max(150),
  type: z.enum(['notes', 'pyq'], { errorMap: () => ({ message: 'Choose Notes or PYQ' }) }),
  examType: z.string().optional(),
  department: z.string().min(1, 'Choose a department'),
  course: z.string().min(1, 'Choose a course/branch'),
  subject: z.string().min(1, 'Enter a subject name'),
  semester: z.string().optional(),
  academicYear: z.string().trim().regex(/^(\d{4}(-\d{2,4})?)?$/, 'Use a format like 2025 or 2024-25').optional(),
  description: z.string().max(1000).optional(),
  tags: z.string().max(300).optional(),
});

export default function UploadMaterial() {
  useTitle('Upload Material');
  const nav = useNavigate();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [progress, setProgress] = useState(null);

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { type: 'notes', examType: '' }
  });

  const selectedType = watch('type');
  const dept = watch('department');
  const availableCourses = dept ? DEPARTMENT_COURSES[dept] || [] : [];

  const pick = (f) => {
    if (!f) { setFile(null); return; }
    const e = checkFile(f);
    setFileError(e || '');
    setFile(e ? null : f);
  };

  const submit = async (v) => {
    if (!file) { setFileError('Please choose a file to upload.'); return; }
    const fd = new FormData();
    Object.entries(v).forEach(([k, val]) => {
      if (k === 'examType' && v.type !== 'pyq') return;
      if (val) fd.append(k, val);
    });
    fd.append('file', file);
    try {
      setProgress(0);
      await post('/contributor/resources', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100))
      });
      toast.success('Uploaded! It is now pending admin approval.');
      nav('/dashboard');
    } catch (e) {
      toast.error(errMsg(e));
      setProgress(null);
    }
  };

  return (
    <div className="container-page max-w-3xl py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Upload Material' }]} />
      <PageHeader
        title="Upload Study Material"
        subtitle="Share notes or question papers. Submissions are reviewed by an admin before they appear publicly."
      />
      <form onSubmit={handleSubmit(submit)} className="card space-y-5 p-6" noValidate>
        <Input
          id="title"
          label="Title *"
          placeholder="e.g. Java Programming Unit 2 Notes"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            id="type"
            label="Category *"
            error={errors.type?.message}
            {...register('type', {
              onChange: (e) => {
                if (e.target.value !== 'pyq') setValue('examType', '');
              }
            })}
          >
            <option value="notes">Notes</option>
            <option value="pyq">PYQ (Previous Year Questions)</option>
          </Select>

          {selectedType === 'pyq' && (
            <Select id="examType" label="Exam Type" error={errors.examType?.message} {...register('examType')}>
              <option value="">Select exam (MST-1 / MST-2 / EST)</option>
              {EXAM_TYPES.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </Select>
          )}

          <Select
            id="department"
            label="Department / Institute *"
            error={errors.department?.message}
            {...register('department', {
              onChange: () => {
                setValue('course', '');
              }
            })}
          >
            <option value="">Select department</option>
            {Object.keys(DEPARTMENT_COURSES).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>

          <Select
            id="course"
            label="Course / Branch *"
            disabled={!dept}
            error={errors.course?.message}
            {...register('course')}
          >
            <option value="">{dept ? 'Select course / branch' : 'Choose a department first'}</option>
            {availableCourses.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>

          <Input
            id="subject"
            label="Subject Name *"
            placeholder="e.g. Data Structures"
            error={errors.subject?.message}
            {...register('subject')}
          />

          <Select id="semester" label="Semester" {...register('semester')}>
            <option value="">Not specified</option>
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i} value={i + 1}>Semester {i + 1}</option>
            ))}
          </Select>

          <Input
            id="academicYear"
            label="Academic year"
            placeholder="2024-25"
            error={errors.academicYear?.message}
            {...register('academicYear')}
          />
        </div>

        <Input
          id="tags"
          label="Tags"
          placeholder="unit 2, inheritance"
          hint="Comma separated, up to 10"
          error={errors.tags?.message}
          {...register('tags')}
        />

        <Textarea id="description" label="Short description" maxLength={1000} {...register('description')} />

        <div>
          <span className="label">File *</span>
          <FileDropzone file={file} onChange={pick} error={fileError} disabled={isSubmitting} />
        </div>

        {progress !== null && (
          <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button as={Link} to="/dashboard" variant="ghost" aria-disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting && progress !== null ? `Uploading ${progress}%` : 'Submit for review'}
          </Button>
        </div>
      </form>
    </div>
  );
}