import { forwardRef, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, BookOpen, ChevronLeft, ChevronRight, ChevronRight as Sep, ClipboardList, Clock, CheckCircle2, Inbox, Loader2, X, XCircle } from 'lucide-react';
import { cn, TYPE_LABEL } from '../../utils';

export function Button({ variant = 'primary', size = 'md', loading, className, children, as: As = 'button', ...p }) {
  const v = {
    primary: 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-400',
    secondary: 'border border-white/15 bg-white/5 text-slate-100 hover:bg-white/10',
    ghost: 'text-slate-300 hover:bg-white/5 hover:text-white',
    danger: 'bg-red-500/90 text-white hover:bg-red-500',
    success: 'bg-emerald-500/90 text-white hover:bg-emerald-500',
  }[variant];
  const s = { sm: 'px-3 py-1.5 text-xs', md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3.5 text-base' }[size];
  const extra = As === 'button' ? { disabled: p.disabled || loading, type: p.type || 'button' } : {};
  return (
    <As {...p} {...extra} className={cn('inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50', v, s, className)}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </As>
  );
}

export const Field = ({ label, error, children, hint, id }) => (
  <div>
    {label && <label htmlFor={id} className="label">{label}</label>}
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p role="alert" className="mt-1 text-xs text-red-400">{error}</p>}
  </div>
);
export const Input = forwardRef(function Input({ label, error, hint, id, className, ...p }, ref) {
  return <Field label={label} error={error} hint={hint} id={id}><input id={id} ref={ref} aria-invalid={!!error} className={cn('input', error && 'border-red-500/60', className)} {...p} /></Field>;
});
export const Select = forwardRef(function Select({ label, error, id, children, className, ...p }, ref) {
  return <Field label={label} error={error} id={id}><select id={id} ref={ref} className={cn('input', className)} {...p}>{children}</select></Field>;
});
export const Textarea = forwardRef(function Textarea({ label, error, id, hint, ...p }, ref) {
  return <Field label={label} error={error} hint={hint} id={id}><textarea id={id} ref={ref} rows={3} className="input resize-y" {...p} /></Field>;
});

export function TypeBadge({ type, className }) {
  const notes = type === 'notes';
  const Icon = notes ? BookOpen : ClipboardList;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide', notes ? 'border-sky-400/40 bg-sky-500/15 text-sky-300' : 'border-amber-400/40 bg-amber-500/15 text-amber-300', className)}>
      <Icon className="h-3 w-3" aria-hidden /> {TYPE_LABEL[type]}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    pending: ['Pending', Clock, 'border-amber-400/40 bg-amber-500/15 text-amber-300'],
    published: ['Published', CheckCircle2, 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'],
    rejected: ['Rejected', XCircle, 'border-red-400/40 bg-red-500/15 text-red-300'],
  };
  const [label, Icon, c] = map[status] || map.pending;
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', c)}><Icon className="h-3 w-3" aria-hidden />{label}</span>;
}

export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-xl bg-white/5', className)} />;
export const SkeletonGrid = ({ n = 6, className = 'h-40' }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading">{Array.from({ length: n }, (_, i) => <Skeleton key={i} className={className} />)}</div>
);
export const Spinner = ({ label = 'Loading…' }) => <div className="flex items-center justify-center gap-2 py-16 text-slate-400" role="status"><Loader2 className="h-5 w-5 animate-spin" />{label}</div>;

export const EmptyState = ({ title, text, action, icon: Icon = Inbox }) => (
  <div className="card flex flex-col items-center px-6 py-14 text-center">
    <div className="mb-4 rounded-2xl bg-white/5 p-4"><Icon className="h-8 w-8 text-slate-400" aria-hidden /></div>
    <h3 className="text-lg font-semibold text-white">{title}</h3>
    {text && <p className="mt-1 max-w-md text-sm text-slate-400">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="card flex flex-col items-center border-red-500/30 px-6 py-12 text-center" role="alert">
    <AlertTriangle className="mb-3 h-8 w-8 text-red-400" aria-hidden />
    <p className="font-medium text-white">{message || 'Something went wrong.'}</p>
    {onRetry && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
  </div>
);

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate-400">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <Sep className="h-3.5 w-3.5 text-slate-600" aria-hidden />}
            {it.to && i < items.length - 1 ? <Link to={it.to} className="rounded transition hover:text-white">{it.label}</Link> : <span className="font-medium text-slate-200" aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Modal({ open, onClose, title, children, wide, labelledBy = 'modal-title' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={labelledBy} initial={{ y: 40, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }}
            className={cn('card flex max-h-[94vh] w-full flex-col overflow-hidden bg-ink-800 shadow-2xl outline-none', wide ? 'max-w-6xl' : 'max-w-lg')}>
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
              <h2 id={labelledBy} className="text-lg font-bold text-white">{title}</h2>
              <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, loading, onConfirm, onClose, children }) {
  return (
    <Modal open={open} onClose={onClose} title={title} labelledBy="confirm-title">
      <p className="text-sm text-slate-300">{message}</p>
      {children}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="h-4 w-4" />Prev</Button>
      <span className="text-sm text-slate-400">Page {page} of {pages}</span>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
    </nav>
  );
}

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>{subtitle && <p className="mt-2 max-w-2xl text-slate-400">{subtitle}</p>}</div>
    {children}
  </div>
);

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
export const rise = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
