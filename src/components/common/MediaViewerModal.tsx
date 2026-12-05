import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Eye, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X, Download } from 'lucide-react';
import { TransformWrapper, TransformComponent, ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import { PdfThumbnail } from './PdfThumbnail';

export type MediaFile = {
  url: string;
  isPdf: boolean;
  name?: string;
};

export interface MediaViewerModalProps {
  files: MediaFile[];
  initialIndex?: number;
  onClose: () => void;
  titlePrefix?: string;
  footerText?: string;
}

export const MediaViewerModal: React.FC<MediaViewerModalProps> = ({
  files,
  initialIndex = 0,
  onClose,
  titlePrefix = '(EYE) Geüploade Media',
  footerText
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfNumPages, setPdfNumPages] = useState(1);
  const transformComponentRef = useRef<ReactZoomPanPinchRef | null>(null);

  useEffect(() => {
    setPdfPage(1);
    setPdfNumPages(1);
  }, [currentIndex]);

  if (!files || files.length === 0) return null;

  const currentFile = files[currentIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => prev > 0 ? prev - 1 : files.length - 1);
    transformComponentRef.current?.resetTransform();
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(prev => prev < files.length - 1 ? prev + 1 : 0);
    transformComponentRef.current?.resetTransform();
  };

  const handleDownloadFile = async (url: string, name?: string) => {
    try {
      let blobUrl = url;
      let shouldRevoke = false;
      if (url.startsWith('data:')) {
        const arr = url.split(',');
        const mimeMatch = arr[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        blobUrl = URL.createObjectURL(new Blob([u8arr], { type: mime }));
        shouldRevoke = true;
      } else {
        const res = await fetch(url);
        if (res.ok) {
          const blob = await res.blob();
          blobUrl = URL.createObjectURL(blob);
          shouldRevoke = true;
        }
      }
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = name || (currentFile.isPdf ? 'floorplan.pdf' : 'floorplan.png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(blobUrl), 500);
      }
    } catch (e) {
      console.error('Error downloading file', e);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-primary text-white px-6 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 min-w-0">
            <Eye className="w-5 h-5 text-emerald-500 shrink-0" />
            <h3 className="font-display font-semibold text-base tracking-wide truncate">
              {titlePrefix} {files.length > 1 && `(${currentIndex + 1} van ${files.length})`}
            </h3>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {currentFile.isPdf && pdfNumPages > 1 && (
              <div className="flex items-center space-x-1 bg-slate-800 px-2 py-1 rounded text-xs mr-1">
                <button
                  type="button"
                  onClick={() => setPdfPage(p => Math.max(1, p - 1))}
                  disabled={pdfPage <= 1}
                  className="p-0.5 hover:text-emerald-400 disabled:opacity-40 transition"
                  title="Vorige pagina"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] px-1">
                  {pdfPage} / {pdfNumPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPdfPage(p => Math.min(pdfNumPages, p + 1))}
                  disabled={pdfPage >= pdfNumPages}
                  className="p-0.5 hover:text-emerald-400 disabled:opacity-40 transition"
                  title="Volgende pagina"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => transformComponentRef.current?.zoomIn(0.5)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs transition"
              title="Inzoomen"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => transformComponentRef.current?.zoomOut(0.5)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs transition"
              title="Uitzoomen"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDownloadFile(currentFile.url, currentFile.name)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 rounded text-xs transition"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded transition"
              title="Sluiten"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Canvas Viewer — always renders inline inside container */}
        <div className="flex-1 overflow-hidden bg-primary-dark relative group flex items-center justify-center min-h-[65vh]">
          <TransformWrapper
            key={`${currentFile.url}-${pdfPage}`}
            ref={transformComponentRef}
            initialScale={1}
            minScale={0.5}
            maxScale={5}
            centerOnInit
            wheel={{ step: 0.08 }}
            pinch={{ step: 5 }}
          >
            <TransformComponent
              wrapperStyle={{ width: "100%", height: "100%", minHeight: "65vh" }}
              contentStyle={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              {currentFile.isPdf ? (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <div className="bg-white rounded-md shadow-xl overflow-hidden min-w-[280px] min-h-[200px] max-w-full max-h-[75vh] flex items-center justify-center">
                    <PdfThumbnail
                      url={currentFile.url}
                      altTitle={currentFile.name || `Plattegrond ${currentIndex + 1}`}
                      pageNumber={pdfPage}
                      renderScale={2.2}
                      fitContainer={true}
                      onNumPages={setPdfNumPages}
                      className="!w-auto !h-auto bg-white"
                    />
                  </div>
                </div>
              ) : (
                <img
                  src={currentFile.url}
                  alt="Vergrote Media"
                  className="max-w-full max-h-[75vh] object-contain shadow-xl rounded-md pointer-events-auto select-none"
                />
              )}
            </TransformComponent>
          </TransformWrapper>

          {files.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white text-slate-800 rounded-md shadow-md opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 p-2 bg-white/80 hover:bg-white text-slate-800 rounded-md shadow-md opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-600 font-mono">
            {footerText || ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-primary hover:bg-primary-dark text-white rounded font-medium transition ml-auto"
          >
            Sluiten
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
