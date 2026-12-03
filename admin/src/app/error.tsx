'use client';

import React, { useEffect } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

/**
 * Branded admin error recovery boundary preventing unstyled full-page crashes.
 */
export default function AdminRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin route error captured:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#e8edf5] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-3xl bg-[#e8edf5] shadow-[10px_10px_24px_#c5d0e0,-10px_-10px_24px_#ffffff] border border-white/80 p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] text-amber-600 flex items-center justify-center mx-auto border border-white/80">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900">Admin view interrupted</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            A temporary browser error occurred. Click Retry to reload the panel cleanly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white neu-btn-primary transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
}
