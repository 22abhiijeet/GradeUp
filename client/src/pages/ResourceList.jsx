import { useEffect, useMemo, useState } from 'react';
import {
  useSearchParams,
  useParams,
  useLocation,
} from 'react-router-dom';
import { motion } from 'framer-motion';

import ResourceCard from '../components/resources/ResourceCard';

import {
  EmptyState,
  SkeletonGrid,
  ErrorState,
  stagger,
} from '../components/common/ui';

import { get, errMsg, isCancel } from '../services/api';
import { useTitle } from '../hooks';
import { cn } from '../utils';

const EXAM_FILTERS = [
  ['', 'All'],
  ['MST-1', 'MST-1'],
  ['MST-2', 'MST-2'],
  ['EST', 'EST'],
  ['Other', 'Other'],
];

export default function ResourceList({ type: propType }) {
  const { dept, subject } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const type =
    propType ||
    (location.pathname.split('/')[1] === 'pyq'
      ? 'pyq'
      : 'notes');

  useTitle(
    type === 'pyq'
      ? 'Previous Year Papers'
      : 'Study Notes'
  );

  const selectedDepartment =
    searchParams.get('department') ||
    dept ||
    '';

  const selectedSubject =
    searchParams.get('subject') ||
    subject ||
    '';

  const selectedCourse =
    searchParams.get('course') ||
    '';

  const examFilter =
    type === 'pyq'
      ? (searchParams.get('examType') || '')
      : '';

  const setExamFilter = (val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('examType', val);
    else next.delete('examType');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();

    async function fetchResources() {
      setLoading(true);
      setError('');

      try {
        const params = {
          type,
          page: 1,
          limit: 50,
          sort: 'newest',
        };

        if (selectedDepartment) {
          params.department = selectedDepartment;
        }

        if (selectedCourse) {
          params.course = selectedCourse;
        }

        if (selectedSubject) {
          params.subject = selectedSubject;
        }

        if (examFilter) {
          params.examType = examFilter;
        }

        const response = await get(
          '/resources',
          params,
          controller.signal
        );

        if (controller.signal.aborted) return;

        const data = response?.data;

        setResources(
          Array.isArray(data) ? data : []
        );
      } catch (err) {
        if (!isCancel(err)) {
          console.error(
            'Failed to fetch resources:',
            err
          );

          setError(errMsg(err));
          setResources([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchResources();

    return () => controller.abort();
  }, [
    type,
    selectedDepartment,
    selectedCourse,
    selectedSubject,
    examFilter,
    retryCount,
  ]);

  const filteredResources = useMemo(() => {
    if (type !== 'pyq' || !examFilter) return resources;
    return resources.filter((r) => {
      const current = (r.examType || 'Other').toUpperCase();
      return current === examFilter.toUpperCase();
    });
  }, [resources, type, examFilter]);

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  const heading =
    type === 'notes'
      ? 'Study Notes'
      : 'Question Papers';

  const description = selectedSubject
    ? 'Published materials for the selected subject.'
    : selectedCourse
      ? `${selectedCourse} Materials`
      : selectedDepartment
        ? 'Published materials for the selected department.'
        : 'All approved materials.';

  return (
    <div className="container-page py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white capitalize">
          Browse {heading}
        </h1>

        <p className="text-sm text-slate-400">
          {description}
        </p>
      </div>

      {type === 'pyq' && (
        <div
          role="group"
          aria-label="Filter PYQs by exam"
          className="flex flex-wrap gap-2"
        >
          {EXAM_FILTERS.map(([val, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={examFilter === val}
              onClick={() => setExamFilter(val)}
              className={cn(
                'rounded-xl border px-4 py-1.5 text-sm font-medium transition',
                examFilter === val
                  ? 'border-indigo-400 bg-indigo-500 text-white'
                  : 'border-white/10 bg-ink-800 text-slate-300 hover:border-white/20 hover:text-white'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <SkeletonGrid n={6} className="h-52" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={handleRetry}
        />
      ) : filteredResources.length === 0 ? (
        <EmptyState
          title="No materials found"
          text={
            examFilter
              ? `No ${examFilter} question papers found for this selection yet.`
              : 'There are no published materials available for this selection yet.'
          }
        />
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredResources.map((resource) => (
            <ResourceCard
              key={resource.id}
              r={resource}
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}