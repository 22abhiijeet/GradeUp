export const cn = (...c) => c.filter(Boolean).join(' ');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
export const fmtSize = (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`);
export const TYPE_LABEL = { notes: 'Notes', pyq: 'PYQ' };
export const TYPE_FULL = { notes: 'Notes', pyq: 'Previous Year Question Papers' };
export const isType = (t) => t === 'notes' || t === 'pyq';
