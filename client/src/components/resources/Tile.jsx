import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { rise } from '../common/ui';

/** Reusable card used for departments and subjects. */
export default function Tile({ to, icon: Icon, title, text, count, countLabel }) {
  return (
    <motion.div variants={rise} whileHover={{ y: -4 }}>
      <Link to={to} className="card card-hover group flex h-full flex-col p-5">
        <div className="mb-4 flex items-center justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500/15 text-indigo-300"><Icon className="h-5 w-5" aria-hidden /></span>
          <ArrowRight className="h-5 w-5 text-slate-600 transition group-hover:translate-x-1 group-hover:text-indigo-300" aria-hidden />
        </div>
        <h3 className="text-lg font-bold text-white">{title}</h3>
        {text && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{text}</p>}
        <p className="mt-auto pt-4 text-sm">
          {count > 0 ? <span className="font-semibold text-indigo-300">{count} {countLabel}{count === 1 ? '' : 's'}</span> : <span className="text-slate-500">No published {countLabel.toLowerCase()}s yet</span>}
        </p>
      </Link>
    </motion.div>
  );
}
