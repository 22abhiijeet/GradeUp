import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Search, X } from 'lucide-react';
import { get, isCancel } from '../../services/api';
import { useDebounce } from '../../hooks';
import { TypeBadge } from '../common/ui';

const pickName = (val) => (typeof val === 'string' ? val : val?.name) || '';

/** Search with debounced suggestions, Enter-to-search, clear button and arrow-key navigation. */
export default function SearchBar({ initial = '', type, onSubmit, autoFocus, size = 'lg' }) {
  const nav = useNavigate();
  const [q, setQ] = useState(initial);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(q.trim(), 300);
  const box = useRef(null);

  useEffect(() => setQ(initial), [initial]);

  useEffect(() => {
    if (debounced.length < 2) { setItems([]); return undefined; }
    const ctrl = new AbortController();
    setLoading(true);
    get('/resources/search', { q: debounced, type, limit: 5 }, ctrl.signal)
      .then((r) => { setItems(r.data); setActive(-1); })
      .catch((e) => { if (!isCancel(e)) setItems([]); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [debounced, type]);

  useEffect(() => {
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e?.preventDefault();
    const term = q.trim();
    setOpen(false);
    if (onSubmit) onSubmit(term);
    else nav(`/search?${new URLSearchParams({ ...(term && { q: term }), ...(type && { type }) })}`);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Enter' && active >= 0 && items[active]) { e.preventDefault(); nav(`/resource/${items[active].id}`); }
  };

  return (
    <div ref={box} className="relative w-full max-w-full">
      <form onSubmit={submit} role="search" className="flex w-full min-w-0 items-center gap-1.5 rounded-2xl border border-white/15 bg-ink-800/90 p-1.5 shadow-glow backdrop-blur focus-within:border-indigo-400 sm:gap-2">
        <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400 sm:ml-3 sm:h-5 sm:w-5" aria-hidden />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          maxLength={100}
          aria-label="Search notes and question papers"
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-autocomplete="list"
          aria-controls="search-suggestions"
          placeholder="Search Java, DBMS, OS…"
          className={`min-w-0 flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none ${size === 'lg' ? 'py-2.5 text-sm sm:py-3 sm:text-base' : 'py-2 text-sm'}`}
        />
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-label="Searching" />}
        {q && (
          <button
            type="button"
            onClick={() => { setQ(''); setItems([]); if (onSubmit) onSubmit(''); }}
            aria-label="Clear search"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3.5 py-2 text-xs font-semibold text-white hover:from-indigo-400 hover:to-violet-400 sm:px-5 sm:py-2.5 sm:text-sm"
        >
          Search
        </button>
      </form>
      {open && debounced.length >= 2 && (items.length > 0 || !loading) && (
        <ul id="search-suggestions" role="listbox" className="card absolute z-30 mt-2 w-full overflow-hidden bg-ink-800 p-1 text-left shadow-2xl">
          {items.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">No matches for “{debounced}”.</li>}
          {items.map((r, i) => {
            const dept = pickName(r.department);
            const branch = pickName(r.branch) || r.course || '';
            const subject = pickName(r.subject);
            const sem = r.semester ? `Sem ${r.semester}` : '';
            const meta = [dept, branch, subject, sem].filter(Boolean).join(' · ');

            return (
              <li key={r.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={() => nav(`/resource/${r.id}`)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left ${i === active ? 'bg-white/10' : 'hover:bg-white/5'}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">{r.title}</span>
                    {meta && <span className="block truncate text-xs text-slate-400">{meta}</span>}
                  </span>
                  <TypeBadge type={r.type} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}