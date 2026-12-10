import { Router } from 'express';

const router = Router();

const GRADING_SCALE = [
  { grade: 'A+', points: 10, min: 95 },
  { grade: 'A', points: 9, min: 90 },
  { grade: 'B+', points: 8, min: 80 },
  { grade: 'B', points: 7, min: 70 },
  { grade: 'C+', points: 6, min: 60 },
  { grade: 'C', points: 5, min: 50 },
  { grade: 'D', points: 4, min: 40 },
  { grade: 'F', points: 0, min: 0 },
];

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

const MODELS = {
  theory: { label: 'Theory Subject', items: THEORY_ITEMS },
  practical: { label: 'Practical Subject', items: PRACTICAL_ITEMS },
  hybrid: { label: 'Hybrid Subject', items: HYBRID_ITEMS },
};

function getGradeFromPercent(pct) {
  for (const row of GRADING_SCALE) {
    if (pct >= row.min) return { grade: row.grade, points: row.points };
  }
  return { grade: 'F', points: 0 };
}

function getPerformanceTier(score) {
  const val = Number(score) || 0;
  if (val >= 9.0) return 'Excellent';
  if (val >= 8.0) return 'Very Good';
  if (val >= 7.0) return 'Good';
  if (val >= 5.5) return 'Average';
  return 'Below Average';
}

// GET /api/calculator/config
router.get('/config', (_req, res) => {
  res.json({
    success: true,
    data: {
      models: MODELS,
      gradingScale: GRADING_SCALE,
    },
  });
});

// POST /api/calculator/calculate
router.post('/calculate', (req, res) => {
  const { mode = 'hybrid', marks = {}, subjects = [], cgpaInput = {} } = req.body || {};
  const model = MODELS[mode] || MODELS.hybrid;

  let totalMaxWeight = 0;
  let totalWeighted = 0;
  let internalWeighted = 0;
  let practicalWeighted = 0;
  let externalWeighted = 0;

  const breakdown = model.items.map((item) => {
    totalMaxWeight += item.weight;
    const raw = marks[item.id];
    const hasValue = raw !== '' && raw !== null && raw !== undefined && !Number.isNaN(Number(raw));
    const obtained = hasValue ? Math.max(0, Math.min(item.max, Number(raw))) : 0;
    const weighted = hasValue && item.max > 0 ? (obtained / item.max) * item.weight : 0;

    totalWeighted += weighted;
    const typeLower = item.type.toLowerCase();
    if (typeLower.includes('internal')) internalWeighted += weighted;
    if (typeLower.includes('practical') && !typeLower.includes('external')) practicalWeighted += weighted;
    if (typeLower.includes('external')) externalWeighted += weighted;

    return {
      id: item.id,
      obtained: hasValue ? obtained : null,
      weighted: Number(weighted.toFixed(2)),
    };
  });

  const percentage = totalMaxWeight > 0 ? (totalWeighted / totalMaxWeight) * 100 : 0;
  const expectedGrade = getGradeFromPercent(percentage);

  let totalCredits = 0;
  let totalGradePoints = 0;
  for (const sub of Array.isArray(subjects) ? subjects : []) {
    const cr = Math.max(0, Number(sub.credits) || 0);
    const gp = Math.max(0, Number(sub.grade) || 0);
    totalCredits += cr;
    totalGradePoints += cr * gp;
  }

  const sgpa = totalCredits > 0 ? totalGradePoints / totalCredits : 0;
  const currCgpa = Math.max(0, Number(cgpaInput.currCgpa) || 0);
  const completedSems = Math.max(0, parseInt(cgpaInput.completedSems, 10) || 0);
  const thisSemSgpa = Math.max(0, Number(cgpaInput.thisSemSgpa) || 0);

  const updatedCgpa = (currCgpa * completedSems + thisSemSgpa) / (completedSems + 1);
  const nextSemNumber = completedSems + 2;

  res.json({
    success: true,
    data: {
      marksSummary: {
        totalWeighted: Number(totalWeighted.toFixed(2)),
        totalMaxWeight,
        percentage: Number(percentage.toFixed(2)),
        expectedGrade,
        internalWeighted: Number(internalWeighted.toFixed(2)),
        practicalWeighted: Number(practicalWeighted.toFixed(2)),
        externalWeighted: Number(externalWeighted.toFixed(2)),
        breakdown,
      },
      sgpaSummary: {
        sgpa: Number(sgpa.toFixed(2)),
        totalCredits,
        totalGradePoints: Number(totalGradePoints.toFixed(2)),
        approxPercentage: Number((sgpa * 9.5).toFixed(2)),
        performance: getPerformanceTier(sgpa),
      },
      cgpaSummary: {
        updatedCgpa: Number(updatedCgpa.toFixed(2)),
        approxPercentage: Number((updatedCgpa * 9.5).toFixed(2)),
        nextSemNumber,
        performance: getPerformanceTier(updatedCgpa),
      },
    },
  });
});

export default router;