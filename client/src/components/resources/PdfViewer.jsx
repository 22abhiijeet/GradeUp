import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import { Button, Spinner } from '../common/ui';

// Unpkg worker setup with exact matching version to prevent loading loops/blinking
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export default function PdfViewer({ src, onError }) {
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(600);
  const wrap = useRef(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-ink-900 px-3 py-2">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-sm text-slate-300" aria-live="polite">Page {page} / {pages || '…'}</span>
        <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
        <span className="mx-2 h-5 w-px bg-white/10" />
        <Button variant="ghost" size="sm" disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></Button>
        <span className="w-12 text-center text-sm text-slate-300">{Math.round(zoom * 100)}%</span>
        <Button variant="ghost" size="sm" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></Button>
      </div>
      <div ref={wrap} className="flex-1 overflow-auto bg-black/40 p-3 flex justify-center items-center">
        <div className="mx-auto w-fit">
          <Document 
            file={{ url: src, withCredentials: true }} 
            loading={<Spinner label="PDF load ho rahi hai..." />} 
            onLoadSuccess={({ numPages }) => { setPages(numPages); setPage(1); }} 
            onLoadError={(err) => { console.error(err); onError?.(); }} 
            error={<p className="text-red-400 text-sm">PDF preview load karne mein error aayi.</p>}
          >
            <Page pageNumber={page} width={Math.floor((width - 24) * zoom)} renderAnnotationLayer={false} renderTextLayer={false} />
          </Document>
        </div>
      </div>
    </div>
  );
}