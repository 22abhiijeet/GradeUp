import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, BookOpen, Calculator, CheckCircle2, Cpu, FlaskConical, Plus, RotateCcw, Target, Trash2 } from 'lucide-react';
import { Button } from '../components/common/ui';
import { useTitle } from '../hooks';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const GRADES = [
  { grade: 'A+', points: 10, min: 95 },
  { grade: 'A', points: 9, min: 90 },
  { grade: 'B+', points: 8, min: 80 },
  { grade: 'B', points: 7, min: 70 },
  { grade: 'C+', points: 6, min: 60 },
  { grade: 'C', points: 5, min: 50 },
  { grade: 'D', points: 4, min: 40 },
  { grade: 'F', points: 0, min: 0 },
];

function getGradeFromPercent(pct, scale = GRADES) {
  for (const row of scale) {
    if (pct >= row.min) return { grade: row.grade, points: row.points };
  }
  return { grade: 'F', points: 0 };
}

const THEORY_ITEMS = [
  { id: 'th_mst1', name: 'Mid-Semester Test-1', type: 'Internal', max: 20, weight: 10 },
  { id: 'th_mst2', name: 'Mid-Semester Test-2', type: 'Internal', max: 20, weight: 10 },
  { id: 'th_assign', name: 'Assignment / PBL', type: 'Internal', max: 10, weight: 10 },
  { id: 'th_quiz', name: 'Quiz', type: 'Internal', max: 4, weight: 4 },
  { id: 'th_surprise', name: 'Surprise Test', type: 'Internal', max: 12, weight: 4 },
  { id: 'th_att', name: 'Attendance Marks', type: 'Internal', max: 2, weight: 2 },
  { id: 'th_ext', name: 'External Theory', type: 'External', max: 60, weight: 60 },
];

const PRACTICAL_ITEMS = [
  ...Array.from({ length: 10 }, (_, idx) => ({
    id: `pr_exp_${idx + 1}`,
    name: `Experiment-${idx + 1}`,
    type: 'Practical',
    max: 30,
    weight: 4.5,
  })),
  { id: 'pr_mst', name: 'Mid-Term Test', type: 'Practical', max: 15, weight: 15 },
  { id: 'pr_viva', name: 'External Viva / Voce', type: 'External', max: 40, weight: 40 },
];

const HYBRID_ITEMS = [
  { id: 'hy_att', name: 'Attendance Marks', type: 'Internal', max: 2, weight: 2 },
  { id: 'hy_surprise', name: 'Surprise Test', type: 'Internal', max: 12, weight: 4 },
  { id: 'hy_pmst', name: 'Practical MST', type: 'Practical', max: 10, weight: 4 },
  ...Array.from({ length: 10 }, (_, idx) => ({
    id: `hy_ws_${idx + 1}`,
    name: `Worksheet ${idx + 1}`,
    fullName: `Practical Worksheet/Projects ${idx + 1}`,
    type: 'Practical',
    max: 30,
    weight: 2,
    isWorksheet: true,
  })),
  { id: 'hy_quiz', name: 'Quiz', type: 'Internal', max: 4, weight: 4 },
  { id: 'hy_assign', name: 'Assignment / PBL', type: 'Internal', max: 10, weight: 6 },
  { id: 'hy_mst1', name: 'MST-1 Hybrid', type: 'Internal', max: 20, weight: 5 },
  { id: 'hy_mst2', name: 'MST-2 Hybrid', type: 'Internal', max: 20, weight: 5 },
  { id: 'hy_ext_pr', name: 'External Practical', type: 'External Practical', max: 40, weight: 20 },
];

const DEFAULT_MODELS = {
  theory: { label: 'Theory Subject', icon: BookOpen, items: THEORY_ITEMS },
  practical: { label: 'Practical Subject', icon: FlaskConical, items: PRACTICAL_ITEMS },
  hybrid: { label: 'Hybrid Subject', icon: Cpu, items: HYBRID_ITEMS },
};

const INITIAL_SUBJECTS = [
  { id: 1, placeholder: 'Subject 1', name: '', credits: '', grade: 9 },
  { id: 2, placeholder: 'Subject 2', name: '', credits: '', grade: 8 },
  { id: 3, placeholder: 'Subject 3', name: '', credits: '', grade: 8 },
  { id: 4, placeholder: 'Lab / Practical', name: '', credits: '', grade: 10 },
];

function computeMarksSnapshot(modelItems, marksObj, scale) {
  let totalMaxWeight = 0;
  let totalWeightedScored = 0;
  let internalWeighted = 0;
  let practicalWeighted = 0;
  let externalWeighted = 0;
  let anyEntered = false;

  const rows = modelItems.map((item) => {
    totalMaxWeight += item.weight;
    const raw = marksObj[item.id];
    const hasValue = raw !== '' && raw !== undefined;
    if (hasValue) anyEntered = true;
    const obtained = hasValue ? Number(raw) : 0;
    const weighted = hasValue && item.max > 0 ? (obtained / item.max) * item.weight : 0;

    totalWeightedScored += weighted;
    const typeLower = item.type.toLowerCase();
    if (typeLower.includes('internal')) internalWeighted += weighted;
    if (typeLower.includes('practical') && !typeLower.includes('external')) practicalWeighted += weighted;
    if (typeLower.includes('external')) externalWeighted += weighted;

    return { ...item, raw: raw ?? '', hasValue, obtained, weighted };
  });

  const percentScored = totalMaxWeight > 0 ? (totalWeightedScored / totalMaxWeight) * 100 : 0;
  const predictedGrade = getGradeFromPercent(percentScored, scale);

  return {
    rows,
    totalMaxWeight,
    totalWeightedScored,
    anyEntered,
    percentScored,
    predictedGrade,
    internalWeighted,
    practicalWeighted,
    externalWeighted,
  };
}

function computeSgpaSnapshot(list) {
  const totalCredits = list.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  const totalGradePoints = list.reduce(
    (sum, s) => sum + (Number(s.credits) || 0) * (Number(s.grade) || 0),
    0
  );
  const sgpa = totalCredits > 0 ? totalGradePoints / totalCredits : 0;
  return { totalCredits, totalGradePoints, sgpa };
}

function computeCgpaSnapshot({ currCgpa, completedSems, thisSemSgpa, targetCgpa }) {
  const cCgpa = parseFloat(currCgpa) || 0;
  const semsDone = Math.max(0, parseInt(completedSems, 10) || 0);
  const semSgpa = parseFloat(thisSemSgpa) || 0;
  const updatedCgpa = (cCgpa * semsDone + semSgpa) / (semsDone + 1);

  const tCgpa = parseFloat(targetCgpa) || 0;
  const totalSemsAfterCurrent = semsDone + 1;
  const reqNextSgpa = tCgpa * (totalSemsAfterCurrent + 1) - updatedCgpa * totalSemsAfterCurrent;

  return {
    semsDone,
    tCgpa,
    updatedCgpa,
    reqNextSgpa,
    nextSemNum: totalSemsAfterCurrent + 1,
  };
}

function buildInitialMarks(items) {
  return Object.fromEntries(items.map((item) => [item.id, '']));
}

export default function MarksChecker() {
  useTitle('Marks, SGPA & CGPA Checker');

  const [mainTab, setMainTab] = useState('marks');
  const [subjectMode, setSubjectMode] = useState('hybrid');
  const [models, setModels] = useState(DEFAULT_MODELS);
  const [gradingScale, setGradingScale] = useState(GRADES);

  const [marksByMode, setMarksByMode] = useState({
    theory: buildInitialMarks(THEORY_ITEMS),
    practical: buildInitialMarks(PRACTICAL_ITEMS),
    hybrid: buildInitialMarks(HYBRID_ITEMS),
  });

  const [marksResult, setMarksResult] = useState(() =>
    computeMarksSnapshot(HYBRID_ITEMS, buildInitialMarks(HYBRID_ITEMS), GRADES)
  );

  // --- SGPA State ---
  const [subjects, setSubjects] = useState(INITIAL_SUBJECTS);
  const [sgpaResult, setSgpaResult] = useState(null);

  // --- CGPA State ---
  const [currCgpa, setCurrCgpa] = useState('');
  const [completedSems, setCompletedSems] = useState('');
  const [thisSemSgpa, setThisSemSgpa] = useState('');
  const [targetCgpa, setTargetCgpa] = useState('');
  const [cgpaResult, setCgpaResult] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${API_BASE}/calculator/config`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res?.data) return;
        const { models: apiModels, gradingScale: apiScale } = res.data;
        if (apiModels) {
          setModels((prev) => ({
            theory: { ...prev.theory, ...(apiModels.theory || {}) },
            practical: { ...prev.practical, ...(apiModels.practical || {}) },
            hybrid: { ...prev.hybrid, ...(apiModels.hybrid || {}) },
          }));
        }
        if (Array.isArray(apiScale) && apiScale.length > 0) {
          setGradingScale(apiScale);
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const activeModel = models[subjectMode] || DEFAULT_MODELS[subjectMode];
  const currentMarks = marksByMode[subjectMode] || {};

  const handleModeSwitch = (key) => {
    setSubjectMode(key);
    const nextItems = (models[key] || DEFAULT_MODELS[key]).items;
    setMarksResult(computeMarksSnapshot(nextItems, marksByMode[key] || {}, gradingScale));
  };

  const syncWithBackend = async (nextMode, nextMarks, nextSubjects, nextCgpaInput) => {
    try {
      const r = await fetch(`${API_BASE}/calculator/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mode: nextMode,
          marks: nextMarks,
          subjects: nextSubjects,
          cgpaInput: nextCgpaInput,
        }),
      });
      if (!r.ok) return null;
      const res = await r.json();
      return res?.data || null;
    } catch {
      return null;
    }
  };

  const handleCalculateMarks = async () => {
    const snap = computeMarksSnapshot(activeModel.items, currentMarks, gradingScale);
    setMarksResult(snap);
    const apiData = await syncWithBackend(subjectMode, currentMarks, subjects, {
      currCgpa,
      completedSems,
      thisSemSgpa,
      targetCgpa,
    });
    if (apiData?.marksSummary) {
      const ms = apiData.marksSummary;
      setMarksResult((prev) => ({
        ...prev,
        totalMaxWeight: Number(ms.totalMaxWeight ?? prev.totalMaxWeight),
        totalWeightedScored: Number(ms.totalWeighted ?? prev.totalWeightedScored),
        percentScored: Number(ms.percentage ?? prev.percentScored),
        predictedGrade: ms.expectedGrade ?? prev.predictedGrade,
        internalWeighted: Number(ms.internalWeighted ?? prev.internalWeighted),
        practicalWeighted: Number(ms.practicalWeighted ?? prev.practicalWeighted),
        externalWeighted: Number(ms.externalWeighted ?? prev.externalWeighted),
      }));
    }
  };

  const handleCalculateSgpa = async () => {
    const snap = computeSgpaSnapshot(subjects);
    setSgpaResult(snap);
    const apiData = await syncWithBackend(subjectMode, currentMarks, subjects, {
      currCgpa,
      completedSems,
      thisSemSgpa,
      targetCgpa,
    });
    if (apiData?.sgpaSummary) {
      setSgpaResult({
        totalCredits: apiData.sgpaSummary.totalCredits,
        totalGradePoints: apiData.sgpaSummary.totalGradePoints,
        sgpa: Number(apiData.sgpaSummary.sgpa),
      });
    }
  };

  const handleCalculateCgpa = async (e) => {
    e?.preventDefault();
    const snap = computeCgpaSnapshot({
      currCgpa,
      completedSems,
      thisSemSgpa,
      targetCgpa,
    });
    setCgpaResult(snap);
    const apiData = await syncWithBackend(subjectMode, currentMarks, subjects, {
      currCgpa,
      completedSems,
      thisSemSgpa,
      targetCgpa,
    });
    if (apiData?.cgpaSummary) {
      setCgpaResult((prev) => ({
        ...prev,
        updatedCgpa: Number(apiData.cgpaSummary.updatedCgpa),
        reqNextSgpa: Number(apiData.cgpaSummary.reqNextSgpa),
        nextSemNum: Number(apiData.cgpaSummary.nextSemNumber),
      }));
    }
  };

  const handleMarkChange = (id, max, rawVal) => {
    if (rawVal === '') {
      setMarksByMode((prev) => ({
        ...prev,
        [subjectMode]: { ...prev[subjectMode], [id]: '' },
      }));
      return;
    }
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    const clamped = Math.max(0, Math.min(max, num));
    setMarksByMode((prev) => ({
      ...prev,
      [subjectMode]: { ...prev[subjectMode], [id]: String(clamped) },
    }));
  };

  const resetCurrentMode = () => {
    const items = (models[subjectMode] || DEFAULT_MODELS[subjectMode]).items;
    const empty = buildInitialMarks(items);
    setMarksByMode((prev) => ({
      ...prev,
      [subjectMode]: empty,
    }));
    setMarksResult(computeMarksSnapshot(items, empty, gradingScale));
  };

  const liveRows = activeModel.items.map((item) => {
    const raw = currentMarks[item.id];
    const hasValue = raw !== '' && raw !== undefined;
    const obtained = hasValue ? Number(raw) : 0;
    const weighted = hasValue && item.max > 0 ? (obtained / item.max) * item.weight : 0;
    return { ...item, raw: raw ?? '', hasValue, obtained, weighted };
  });

  const worksheetRows = liveRows.filter((r) => r.isWorksheet);
  const standardRows = liveRows.filter((r) => !r.isWorksheet);

  const addSubject = () => {
    setSubjects((prev) => [
      ...prev,
      {
        id: Date.now(),
        placeholder: `Subject ${prev.length + 1}`,
        name: '',
        credits: '',
        grade: 8,
      },
    ]);
  };

  const removeSubject = (id) => {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSubject = (id, field, value) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const resetSgpa = () => {
    setSubjects(INITIAL_SUBJECTS);
    setSgpaResult(null);
  };

  const renderAssessmentTile = (row) => (
    <div
      key={row.id}
      title={row.fullName || row.name}
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-indigo-400/40"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{row.name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            <span className="rounded bg-white/5 px-1.5 py-0.5">{row.type}</span>
            <span>Max: {row.max}</span>
            <span>·</span>
            <span>Wt: {row.weight}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[10px] uppercase text-slate-500">Weighted</div>
          <div className="text-sm font-bold text-indigo-300">
            {row.hasValue ? row.weighted.toFixed(2) : '—'}
          </div>
        </div>
      </div>

      <input
        type="number"
        min={0}
        max={row.max}
        step="any"
        value={row.raw}
        onChange={(e) => handleMarkChange(row.id, row.max, e.target.value)}
        placeholder={`Enter marks (0 - ${row.max})`}
        aria-label={`${row.fullName || row.name} obtained marks`}
        className="w-full rounded-lg border border-white/15 bg-slate-900/80 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
      />
    </div>
  );

  return (
    <div className="container-page py-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
          <Award className="h-3.5 w-3.5 text-indigo-300" />
          <span>GradeUp Academic Calculator</span>
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Marks, SGPA & <span className="gradient-text">CGPA Checker</span>
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          Horizontal view for Theory, Practical, and Hybrid subjects — plus SGPA & CGPA.
        </p>
      </motion.div>

      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMainTab('marks')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            mainTab === 'marks'
              ? 'bg-indigo-600 text-white shadow-glow'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Calculator className="h-4 w-4" />
          Subject Marks Calculator
        </button>
        <button
          type="button"
          onClick={() => setMainTab('sgpa-cgpa')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            mainTab === 'sgpa-cgpa'
              ? 'bg-indigo-600 text-white shadow-glow'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Target className="h-4 w-4" />
          SGPA & CGPA Calculator
        </button>
      </div>

      {mainTab === 'marks' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex flex-wrap gap-2">
              {Object.entries(DEFAULT_MODELS).map(([key, { label, icon: Icon }]) => {
                const active = subjectMode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleModeSwitch(key)}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={resetCurrentMode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Marks
            </button>
          </div>

          <div className="card grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Weighted</div>
              <div className="mt-1 text-2xl font-black gradient-text">
                {marksResult.anyEntered ? Number(marksResult.totalWeightedScored).toFixed(2) : '0.00'}
                <span className="ml-1 text-xs font-semibold text-slate-400">/ {marksResult.totalMaxWeight}</span>
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Percentage</div>
              <div className="mt-1 text-2xl font-extrabold text-white">
                {Number(marksResult.percentScored).toFixed(1)}%
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Expected Grade</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-300">
                {marksResult.anyEntered
                  ? `${marksResult.predictedGrade.grade} (${marksResult.predictedGrade.points})`
                  : '—'}
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Internal Wt.</div>
              <div className="mt-1 text-xl font-bold text-indigo-300">
                {Number(marksResult.internalWeighted).toFixed(2)}
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                {subjectMode === 'theory' ? 'External Wt.' : 'Practical Wt.'}
              </div>
              <div className="mt-1 text-xl font-bold text-indigo-300">
                {subjectMode === 'theory'
                  ? Number(marksResult.externalWeighted).toFixed(2)
                  : Number(marksResult.practicalWeighted).toFixed(2)}
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.03] p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                {subjectMode === 'theory' ? 'Formula' : 'External Wt.'}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-200">
                {subjectMode === 'theory'
                  ? '(Obt÷Max)×Wt'
                  : Number(marksResult.externalWeighted).toFixed(2)}
              </div>
            </div>
          </div>

          <div className="card space-y-5 p-5">
            <div>
              <h2 className="text-lg font-bold text-white">{activeModel.label} Components</h2>
              <p className="text-xs text-slate-400">
                Formula: Weighted = (Obtained ÷ Max) × Weight
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {standardRows.map(renderAssessmentTile)}
            </div>

            {worksheetRows.length > 0 && (
              <div className="border-t border-white/10 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-indigo-200">
                    Practical Worksheets / Projects (1 – 10)
                  </h3>
                  <span className="text-xs text-slate-400">Max: 30 · Weight: 2 each</span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {worksheetRows.map(renderAssessmentTile)}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Grading Scale:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">95+: <strong className="text-white">A+</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">90+: <strong className="text-white">A</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">80+: <strong className="text-white">B+</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">70+: <strong className="text-white">B</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">60+: <strong className="text-white">C+</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">50+: <strong className="text-white">C</strong></span>
                  <span className="rounded bg-white/5 px-2 py-0.5 text-slate-300">40+: <strong className="text-white">D</strong></span>
                </div>
              </div>

              <Button size="sm" onClick={handleCalculateMarks}>
                <Calculator className="h-4 w-4" /> Calculate Marks
              </Button>
            </div>
          </div>
        </div>
      )}

      {mainTab === 'sgpa-cgpa' && (
        <div className="space-y-5">
          {/* SGPA Calculator */}
          <div className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">SGPA Calculator</h2>
                <p className="text-xs text-slate-400">
                  A+ · A · B+ · B · C+ · C · D · F
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={addSubject}>
                  <Plus className="h-4 w-4" /> Add Subject
                </Button>
                <button
                  type="button"
                  onClick={resetSgpa}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => updateSubject(sub.id, 'name', e.target.value)}
                      placeholder={sub.placeholder}
                      className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-sm font-semibold text-white placeholder:font-normal placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeSubject(sub.id)}
                      disabled={subjects.length <= 1}
                      aria-label="Remove subject"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Credits</label>
                      <input
                        type="number"
                        min="0.5"
                        max="20"
                        step="0.5"
                        value={sub.credits}
                        onChange={(e) => updateSubject(sub.id, 'credits', e.target.value)}
                        placeholder="0"
                        aria-label="Credits"
                        className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">Grade</label>
                      <select
                        value={sub.grade}
                        onChange={(e) => updateSubject(sub.id, 'grade', Number(e.target.value))}
                        aria-label="Grade"
                        className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-2 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                      >
                        {gradingScale.map((g) => (
                          <option key={g.grade} value={g.points}>
                            {g.grade}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button className="w-full" onClick={handleCalculateSgpa}>
              <Calculator className="h-4 w-4" /> Calculate SGPA
            </Button>

            {sgpaResult && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-indigo-300">SGPA</div>
                  <div className="mt-0.5 text-2xl font-black text-white">
                    {Number(sgpaResult.sgpa).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Credits</div>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {sgpaResult.totalCredits}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">Grade Points</div>
                  <div className="mt-0.5 text-xl font-bold text-emerald-300">
                    {sgpaResult.totalGradePoints}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* CGPA Calculator */}
          <form onSubmit={handleCalculateCgpa} className="card space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold text-white">CGPA Calculator</h2>
              <p className="text-xs text-slate-400">
                Enter Current CGPA, Completed Semesters, This Semester SGPA, and Target CGPA.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Current CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={currCgpa}
                  onChange={(e) => setCurrCgpa(e.target.value)}
                  placeholder="6.12"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Completed Semesters</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={completedSems}
                  onChange={(e) => setCompletedSems(e.target.value)}
                  placeholder="6"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">This Semester SGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={thisSemSgpa}
                  onChange={(e) => setThisSemSgpa(e.target.value)}
                  placeholder="8.50"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">Target Overall CGPA</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="10"
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(e.target.value)}
                  placeholder="7.00"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <Button type="submit" className="w-full">
              <Calculator className="h-4 w-4" /> Calculate CGPA
            </Button>

            {cgpaResult && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 sm:grid-cols-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-indigo-300">
                    New CGPA (Sem {cgpaResult.semsDone + 1})
                  </div>
                  <div className="mt-0.5 text-2xl font-black text-white">
                    {Number(cgpaResult.updatedCgpa).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Required SGPA (Sem {cgpaResult.nextSemNum})
                  </div>
                  <div className="mt-0.5 text-2xl font-bold text-emerald-300">
                    {Number(cgpaResult.reqNextSgpa).toFixed(2)}
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}