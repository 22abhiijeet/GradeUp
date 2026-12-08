import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2 } from 'lucide-react';
import Tile from '../components/resources/Tile';
import SearchBar from '../components/resources/SearchBar';
import { Breadcrumbs, EmptyState, ErrorState, PageHeader, SkeletonGrid, stagger } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { deptIcon } from '../utils/icons';
import { TYPE_FULL, TYPE_LABEL } from '../utils';

export default function Departments() {
  const type = useLocation().pathname.split('/')[1];
  useTitle(TYPE_LABEL[type]);
  const { data, loading, error, reload } = useFetch((s) => get('/departments', { type }, s), [type]);
  const depts = data?.data || [];
  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: TYPE_LABEL[type] }]} />
      <PageHeader title={`${TYPE_LABEL[type]}: choose your department`} subtitle={`Browse published ${TYPE_FULL[type].toLowerCase()} by department.`} />
      <div className="mb-8 max-w-2xl"><SearchBar type={type} size="md" /></div>
      {loading ? <SkeletonGrid n={6} className="h-44" /> : error ? <ErrorState message={error} onRetry={reload} />
        : depts.length === 0 ? <EmptyState icon={Building2} title="No departments are configured yet" text="An administrator needs to add departments (or run the seed script)." />
        : <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {depts.map((d) => <Tile key={d.id} to={`/${type}/${d.slug}`} icon={deptIcon(d.slug)} title={d.name} text={d.description} count={d.resourceCount} countLabel={TYPE_LABEL[type]} />)}
          </motion.div>}
    </div>
  );
}
