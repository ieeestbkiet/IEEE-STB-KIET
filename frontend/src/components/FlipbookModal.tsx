'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  ZoomIn,
  ZoomOut,
  Loader2,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { getApiBaseUrl } from '../lib/api';

export interface PublicMagazine {
  _id: string;
  title: string;
  edition?: string;
  description?: string;
  coverImageUrl?: string;
  pdfUrl: string;
  pageCount?: number;
}

interface FlipbookModalProps {
  publication: PublicMagazine | null;
  onClose: () => void;
  onDownload: (pub: PublicMagazine) => void;
}

export const resolvePublicationPdfUrl = (pdfUrl: string, pubId?: string): string => {
  const clean = String(pdfUrl || '').trim();
  if (!clean) return '';
  if (clean.startsWith('/')) {
    return `${getApiBaseUrl()}${clean}`;
  }
  if (clean.includes('drive.google.com') && pubId) {
    return `${getApiBaseUrl()}/publications/${pubId}/pdf`;
  }
  return clean;
};

export const FlipbookModal: React.FC<FlipbookModalProps> = ({
  publication,
  onClose,
  onDownload,
}) => {
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!publication) return;
    let cancelled = false;

    const initBook = async () => {
      try {
        setLoading(true);
        setError(null);
        setCurrentPage(1);
        setZoom(1);

        const resolvedUrl = resolvePublicationPdfUrl(publication.pdfUrl, publication._id);
        if (!resolvedUrl) {
          throw new Error('No PDF URL configured for this magazine.');
        }

        const [pdfjsLib, pageFlipModule] = await Promise.all([
          import('pdfjs-dist'),
          import('page-flip'),
        ]);

        if (cancelled) return;

        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({
          url: resolvedUrl,
          withCredentials: false,
        });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          loadingTask.destroy();
          return;
        }

        const numPages = pdfDoc.numPages;
        setTotalPages(numPages);

        const firstPage = await pdfDoc.getPage(1);
        const baseVp = firstPage.getViewport({ scale: 1 });
        const aspectRatio = baseVp.width / baseVp.height || 0.707;
        const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
        const isMobile = winW < 768;

        const availH = Math.max(420, winH - 96);
        const availW = Math.max(280, winW - (isMobile ? 28 : 140));
        const maxSinglePageW = isMobile ? availW : Math.floor(availW / 2);

        let targetPageHeight = availH;
        let targetPageWidth = Math.round(targetPageHeight * aspectRatio);
        if (targetPageWidth > maxSinglePageW) {
          targetPageWidth = maxSinglePageW;
          targetPageHeight = Math.round(targetPageWidth / aspectRatio);
        }

        const container = bookContainerRef.current;
        if (!container || cancelled) return;
        container.innerHTML = '';

        const pageElements: HTMLDivElement[] = [];
        for (let i = 1; i <= numPages; i++) {
          const pageEl = document.createElement('div');
          pageEl.className =
            'bg-white shadow-inner flex items-center justify-center overflow-hidden select-none border border-slate-200/70';
          if (i === 1 || i === numPages) {
            pageEl.setAttribute('data-density', 'hard');
          }
          pageEl.innerHTML = `<div class="text-xs text-slate-400 font-semibold">Loading page ${i}...</div>`;
          container.appendChild(pageEl);
          pageElements.push(pageEl);
        }

        const PageFlipCtor = pageFlipModule.PageFlip;
        container.style.width = `${isMobile ? targetPageWidth : targetPageWidth * 2}px`;
        container.style.height = `${targetPageHeight}px`;

        const pageFlip = new PageFlipCtor(container, {
          width: targetPageWidth,
          height: targetPageHeight,
          size: 'fixed',
          minWidth: targetPageWidth,
          maxWidth: targetPageWidth,
          minHeight: targetPageHeight,
          maxHeight: targetPageHeight,
          maxShadowOpacity: 0.45,
          showCover: true,
          mobileScrollSupport: false,
          usePortrait: isMobile,
          flippingTime: 650,
        });

        pageFlip.loadFromHTML(pageElements);
        pageFlip.on('flip', (e: any) => {
          setCurrentPage((Number(e.data) || 0) + 1);
        });
        pageFlipRef.current = pageFlip;
        setLoading(false);
        requestAnimationFrame(() => {
          try {
            pageFlip.update?.();
          } catch {
            // ignore update error
          }
        });

        // Render pages smoothly in background (first 4 immediately, then remaining pages)
        const renderPageIntoElement = async (pageNum: number) => {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const dpr = Math.min(window.devicePixelRatio || 1.5, 2);
          const scale = (targetPageHeight / page.getViewport({ scale: 1 }).height) * dpr;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = '100%';
          canvas.style.height = '100%';
          canvas.style.objectFit = 'contain';

          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          if (cancelled) return;

          const target = pageElements[pageNum - 1];
          if (target) {
            target.innerHTML = '';
            target.appendChild(canvas);
          }
        };

        for (let p = 1; p <= numPages; p++) {
          if (cancelled) break;
          await renderPageIntoElement(p);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Could not load interactive PDF book.');
          setLoading(false);
        }
      }
    };

    initBook();

    return () => {
      cancelled = true;
      if (pageFlipRef.current) {
        try {
          pageFlipRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        pageFlipRef.current = null;
      }
    };
  }, [publication]);

  useEffect(() => {
    if (!publication) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') pageFlipRef.current?.flipNext();
      if (e.key === 'ArrowLeft') pageFlipRef.current?.flipPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [publication, onClose]);

  if (!publication) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col"
      onClick={onClose}
    >
      {/* Top Reader Toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-4 sm:px-6 py-3 bg-slate-900/90 border-b border-white/10 flex items-center justify-between gap-3 text-white shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-ieee-blue/20 text-sky-300 shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">{publication.title}</h3>
            <p className="text-[11px] text-slate-400">
              {totalPages > 0 ? `Page ${currentPage} of ${totalPages}` : publication.edition || 'Digital Edition'}
              {' · Click page corner or use ← / → arrows'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-300 hidden sm:inline w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDownload(publication)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ieee-blue hover:bg-sky-600 text-white text-xs font-bold transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="p-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Book Stage */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 flex items-center justify-center p-2 sm:p-4 overflow-auto relative"
      >
        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-white pointer-events-none">
            <Loader2 className="w-9 h-9 animate-spin text-sky-400" />
            <p className="text-xs font-semibold text-slate-300">Opening Digital Magazine...</p>
          </div>
        )}

        {error && (
          <div className="max-w-md w-full bg-slate-900 border border-red-500/40 rounded-2xl p-6 text-center space-y-3 text-white">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
            <p className="text-sm font-bold">Unable to Render Interactive Book</p>
            <p className="text-xs text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => onDownload(publication)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ieee-blue text-xs font-bold"
            >
              <Download className="w-4 h-4" /> Open / Download PDF Directly
            </button>
          </div>
        )}

        <div
          className={`flex items-center justify-center transition-all duration-200 ${
            error ? 'hidden' : loading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <div ref={bookContainerRef} className="shadow-2xl" />
        </div>

        {/* Left / Right Flip Arrows */}
        {!loading && !error && (
          <>
            <button
              type="button"
              onClick={() => pageFlipRef.current?.flipPrev()}
              aria-label="Previous page"
              className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/80 hover:bg-ieee-blue text-white border border-white/15 shadow-lg transition z-10"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => pageFlipRef.current?.flipNext()}
              aria-label="Next page"
              className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/80 hover:bg-ieee-blue text-white border border-white/15 shadow-lg transition z-10"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
