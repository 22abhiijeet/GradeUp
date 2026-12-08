import { Download } from 'lucide-react';
import { Button } from '../common/ui';

export default function FileViewer({ src, downloadSrc, format, title }) {
  if (format === 'pdf') {
    return (
      <div className="flex h-[75vh] min-h-[450px] w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-900 shadow-lg">
        <div className="flex items-center justify-between border-b border-white/10 bg-ink-950 px-4 py-2">
          <span className="text-xs text-slate-300 font-medium truncate max-w-[280px]">{title}</span>
          <Button as="a" href={downloadSrc} variant="secondary" size="sm">
            <Download className="h-3.5 w-3.5 mr-1" /> Download PDF
          </Button>
        </div>
        <div className="flex-1 w-full bg-white relative">
          <iframe
            src={`${src}#toolbar=0`}
            title={title}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-h-[75vh] flex-col items-center justify-center overflow-auto rounded-xl border border-white/10 bg-black/40 p-4">
      <div className="mb-3 w-full flex justify-end">
        <Button as="a" href={downloadSrc} variant="secondary" size="sm">
          <Download className="h-3.5 w-3.5 mr-1" /> Download Image
        </Button>
      </div>
      <img 
        src={src} 
        alt={title} 
        className="h-auto max-h-[68vh] w-auto max-w-full object-contain rounded" 
      />
    </div>
  );
}