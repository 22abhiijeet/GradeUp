import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, ClipboardList } from 'lucide-react';
import { Breadcrumbs, PageHeader, rise, stagger } from '../components/common/ui';
import { useTitle } from '../hooks';

const OPTIONS = [
  { to: '/notes', icon: BookOpen, title: 'Notes', text: 'Explore study notes by department and course for your preparation.', cta: 'Explore Notes', tone: 'from-sky-500/20 to-indigo-500/10 text-sky-300' },
  { to: '/pyq', icon: ClipboardList, title: 'Previous Year Questions', text: 'Practice previous year question papers and prepare for examinations.', cta: 'Explore PYQs', tone: 'from-amber-500/20 to-violet-500/10 text-amber-300' },
];

export default function ResourceTypes() {
  useTitle('Explore');
  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Explore' }]} />
      <PageHeader title="What are you looking for?" subtitle="Choose a resource type to start browsing by department and course." />
      <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2">
        {OPTIONS.map((o) => (
          <motion.div key={o.to} variants={rise} whileHover={{ y: -6 }}>
            <Link to={o.to} className="card card-hover group flex h-full flex-col p-8">
              <span className={`mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br ${o.tone}`}><o.icon className="h-8 w-8" aria-hidden /></span>
              <h2 className="text-2xl font-bold text-white">{o.title}</h2>
              <p className="mt-2 text-slate-400">{o.text}</p>
              <span className="mt-8 inline-flex items-center gap-2 font-semibold text-indigo-300">{o.cta}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}