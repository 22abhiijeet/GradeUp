import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, ClipboardList, FileText, GraduationCap, Layers, Library, Upload } from 'lucide-react';
import SearchBar from '../components/resources/SearchBar';
import ResourceCard from '../components/resources/ResourceCard';
import { Button, EmptyState, SkeletonGrid, stagger } from '../components/common/ui';
import { get } from '../services/api';
import { useFetch, useTitle } from '../hooks';

const up = (d = 0) => ({ initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] } });

function Stat({ icon: Icon, label, value, loading, to }) {
  const content = (
    <>
      <Icon className="mb-2 h-5 w-5 text-indigo-300" aria-hidden />
      <div className="truncate text-2xl font-extrabold text-white">{loading ? '…' : value ?? '—'}</div>
      <div className="truncate text-xs text-slate-400">{label}</div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="card card-hover block min-w-0 px-3.5 py-4 text-left sm:px-5">
        {content}
      </Link>
    );
  }

  return (
    <div className="card min-w-0 px-3.5 py-4 text-left sm:px-5">
      {content}
    </div>
  );
}

function HeroVisual({ reduce }) {
  const float = (d) => (reduce ? {} : { animate: { y: [0, -12, 0] }, transition: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay: d } });
  return (
    <div className="relative mx-auto hidden h-[360px] w-full max-w-md lg:block" aria-hidden="true">
      <div className="absolute inset-8 rounded-full bg-indigo-600/25 blur-3xl" />
      <motion.div {...float(0)} className="card absolute left-4 top-6 w-56 rotate-[-6deg] p-4 shadow-glow"><FileText className="mb-3 h-7 w-7 text-sky-300" /><div className="h-2 w-32 rounded bg-white/20" /><div className="mt-2 h-2 w-24 rounded bg-white/10" /><span className="mt-4 inline-block rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">NOTES</span></motion.div>
      <motion.div {...float(1.2)} className="card absolute right-2 top-28 w-56 rotate-[5deg] p-4 shadow-glow"><ClipboardList className="mb-3 h-7 w-7 text-amber-300" /><div className="h-2 w-36 rounded bg-white/20" /><div className="mt-2 h-2 w-20 rounded bg-white/10" /><span className="mt-4 inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">PYQ</span></motion.div>
      <motion.div {...float(2.2)} className="card absolute bottom-2 left-20 flex items-center gap-3 p-4"><span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500"><GraduationCap className="h-6 w-6 text-white" /></span><div><div className="h-2 w-24 rounded bg-white/20" /><div className="mt-2 h-2 w-14 rounded bg-white/10" /></div></motion.div>
    </div>
  );
}

export default function Home() {
  useTitle('');
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const stats = useFetch((s) => get('/resources/stats', undefined, s), []);
  const recent = useFetch((s) => get('/resources', { sort: 'newest', limit: 6 }, s), []);
  const pyqs = useFetch((s) => get('/resources', { type: 'pyq', sort: 'newest', limit: 3 }, s), []);
  const popular = useFetch((s) => get('/resources/popular-subjects', undefined, s), []);
  const st = stats.data?.data;

  return (
    <>
      <section className="relative -mt-16 overflow-hidden pt-16">
        <div className="grid-bg absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-600/25 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute right-0 top-40 h-72 w-72 rounded-full bg-violet-600/15 blur-[100px]" aria-hidden="true" />
        <div className="container-page relative grid min-w-0 items-center gap-10 py-14 sm:py-24 lg:grid-cols-[1.25fr_1fr]">
          <div className="min-w-0">
            <motion.p {...up(0)} className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
              <Library className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">Free notes & question papers for university students</span>
            </motion.p>

            <motion.h1 {...up(0.08)} className="flex flex-col tracking-tight text-white">
              <span className="text-2xl font-semibold text-slate-200 sm:text-3xl xl:text-4xl">Welcome to</span>
              <span className="mt-1.5 text-5xl font-black gradient-text sm:text-7xl xl:text-8xl">GradeUp</span>
            </motion.h1>

            <motion.p {...up(0.16)} className="mt-5 text-xl font-semibold text-slate-200 sm:text-2xl">
              Learn Smarter. Prepare Better. <span className="gradient-text">GradeUp.</span>
            </motion.p>
            <motion.p {...up(0.22)} className="mt-4 max-w-xl text-slate-400">
              Your university study hub for organized notes, previous year question papers, and smarter exam preparation.
            </motion.p>
            <motion.div {...up(0.3)} className="mt-8 max-w-xl">
              <SearchBar />
            </motion.div>
            <motion.div {...up(0.38)} className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => nav('/explore')}>Explore Resources <ArrowRight className="h-5 w-5" /></Button>
              <Button size="lg" variant="secondary" as={Link} to="/upload"><Upload className="h-5 w-5" />Upload Material</Button>
            </motion.div>
            <motion.div {...up(0.46)} className="mt-10 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat icon={BookOpen} label="Published Notes" value={st?.notes} loading={stats.loading} to="/notes" />
              <Stat icon={ClipboardList} label="Published PYQs" value={st?.pyq} loading={stats.loading} to="/pyq" />
              <Stat icon={Layers} label="Departments" value={st?.departments} loading={stats.loading} to="/notes" />
              <Stat icon={Library} label="Subjects" value={st?.subjects} loading={stats.loading} to="/search" />
            </motion.div>
          </div>
          <HeroVisual reduce={reduce} />
        </div>
      </section>

      <div className="container-page space-y-16">
        <Section title="Recently added materials" to="/search" cta="Browse all" state={recent} empty="No published materials yet. Be the first to upload one!" />
        <Section title="Recently published PYQs" to="/search?type=pyq" cta="All PYQs" state={pyqs} empty="No question papers have been published yet." />

        {popular.data?.data?.length > 0 && (
          <section aria-labelledby="pop">
            <h2 id="pop" className="mb-5 text-2xl font-bold text-white">Subjects with the most resources</h2>
            <div className="flex flex-wrap gap-3">
              {popular.data.data.map((s) => (
                <Link key={s.id} to={`/search?subject=${s.slug}&department=${s.department.slug}`} className="card card-hover max-w-full truncate px-4 py-2.5 text-sm">
                  <span className="font-semibold text-white">{s.name}</span> <span className="text-slate-400">· {s.resourceCount} resource{s.resourceCount === 1 ? '' : 's'}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function Section({ title, to, cta, state, empty }) {
  const items = state.data?.data || [];
  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white sm:text-2xl">{title}</h2>
        {items.length > 0 && <Link to={to} className="shrink-0 text-sm font-medium text-indigo-300 hover:text-indigo-200">{cta} →</Link>}
      </div>
      {state.loading ? (
        <SkeletonGrid n={3} className="h-52" />
      ) : state.error ? (
        <p className="text-sm text-red-400">{state.error}</p>
      ) : items.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((r) => <ResourceCard key={r.id} r={r} />)}
        </motion.div>
      )}
    </section>
  );
}