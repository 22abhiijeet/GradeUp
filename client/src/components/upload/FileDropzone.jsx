import { useEffect, useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { Button } from '../common/ui';
import { cn, fmtSize } from '../../utils';

export const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';
const OK = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 25; // client-side hint only; the server enforces MAX_FILE_SIZE_MB

export function checkFile(f) {
  if (!OK.includes(f.type)) return 'Unsupported file type. Use PDF, JPG, PNG or WEBP. Videos are not supported.';
  if (f.size > MAX_MB * 1048576) return `File is larger than ${MAX_MB} MB.`;
  return null;
}

export default function FileDropzone({ file, onChange, error, disabled }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (file?.type?.startsWith('image/')) { const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }
    setPreview(null);
    return undefined;
  }, [file]);

  const pick = (f) => { if (f) onChange(f); };
  if (file) {
    return (
      <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-ink-900 p-3">
        {preview ? <img src={preview} alt="Selected file preview" className="h-16 w-16 rounded-lg object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-lg bg-white/5"><FileText className="h-7 w-7 text-indigo-300" /></span>}
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{file.name}</p><p className="text-xs text-slate-400">{fmtSize(file.size)} · {file.type || 'unknown'}</p></div>
        <Button variant="ghost" size="sm" disabled={disabled} onClick={() => onChange(null)} aria-label="Remove file"><X className="h-4 w-4" />Replace</Button>
      </div>
    );
  }
  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        className={cn('flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition', drag ? 'border-indigo-400 bg-indigo-500/10' : 'border-white/15 bg-ink-900', error && 'border-red-500/60')}>
        <UploadCloud className="mb-3 h-9 w-9 text-indigo-300" aria-hidden />
        <p className="text-sm text-slate-200">Drag and drop your file here</p>
        <p className="mt-1 text-xs text-slate-500">PDF, JPG, PNG or WEBP · up to {MAX_MB} MB · videos are not supported</p>
        <Button variant="secondary" size="sm" className="mt-4" disabled={disabled} onClick={() => input.current?.click()}>Browse files</Button>
        <input ref={input} type="file" accept={ACCEPT} className="sr-only" aria-label="Choose a file to upload" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
