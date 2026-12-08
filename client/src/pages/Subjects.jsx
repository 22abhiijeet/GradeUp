import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Library } from 'lucide-react';
import Tile from '../components/resources/Tile';
import { Breadcrumbs, EmptyState, ErrorState, PageHeader, SkeletonGrid, Button, stagger } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';
import { subjectIcon } from '../utils/icons';
import { TYPE_LABEL } from '../utils';

export default function Subjects() {
  const type = useLocation().pathname.split('/')[1];
  const { dept } = useParams();
  const d = useFetch((s) => get(`/departments/${dept}`, undefined, s), [dept]);
  const subs = useFetch((s) => get('/subjects', { department: dept, type }, s), [dept, type]);
  const name = d.data?.data?.name;
  useTitle(name);

  if (d.error) return <div className="container-page py-12"><ErrorState message={d.error === 'Department not found.' ? 'That department does not exist or is inactive.' : d.error} onRetry={d.reload} /><Button as={Link} to={`/${type}`} variant="secondary" className="mt-4">Back to departments</Button></div>;
  const list = subs.data?.data || [];
  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: TYPE_LABEL[type], to: `/${type}` }, { label: name || '…' }]} />
      <PageHeader title={name || 'Department'} subtitle={`Pick a subject to see its published ${TYPE_LABEL[type]}.`} />
      {subs.loading ? <SkeletonGrid n={6} className="h-44" /> : subs.error ? <ErrorState message={subs.error} onRetry={subs.reload} />
        : list.length === 0 ? <EmptyState icon={Library} title="No active subjects in this department" action={<Button as={Link} to={`/${type}`} variant="secondary">Choose another department</Button>} />
        : <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => <Tile key={s.id} to={`/${type}/${dept}/${s.slug}`} icon={subjectIcon(s.name)} title={s.name} text={s.description} count={s.resourceCount} countLabel={TYPE_LABEL[type]} />)}
          </motion.div>}
    </div>
  );
}
