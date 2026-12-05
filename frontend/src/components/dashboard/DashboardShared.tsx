'use client';

import React, { useEffect, useState } from 'react';
import { Upload, X, Loader2, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api';

interface MediaUploadInputProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  accept?: string;
  helperText?: string;
}

/**
 * Reusable neumorphic Cloudinary uploader (images / PDFs) with URL paste option.
 */
export const MediaUploadInput: React.FC<MediaUploadInputProps> = ({
  label,
  value,
  onChange,
  folder = 'general',
  accept = 'image/*',
  helperText,
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await api.upload(file, folder);
      onChange(url);
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const isPdf = value?.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
        {label}
      </label>

      {value ? (
        <div className="relative inline-block neu-card-sm rounded-2xl p-2 border border-white/80">
          {isPdf ? (
            <div className="flex items-center gap-2.5 p-2 neu-inset rounded-xl">
              <FileText className="w-6 h-6 text-red-500 shrink-0" />
              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-ieee-blue hover:underline"
              >
                View Uploaded PDF
              </a>
            </div>
          ) : (
            <div className="w-32 h-24 rounded-xl overflow-hidden neu-inset p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={value} alt="Preview" className="w-full h-full object-cover rounded-lg" />
            </div>
          )}

          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full shadow hover:bg-red-700 transition"
            title="Remove file"
          >
            <X className="w-3 h-3" />
          </button>

          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 className="w-3 h-3" /> Uploaded
          </span>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center p-4 rounded-2xl neu-inset border border-dashed border-slate-300 cursor-pointer hover:border-ieee-blue transition text-center">
          {uploading ? (
            <div className="flex items-center gap-2 text-xs font-bold text-ieee-blue py-1">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Uploading to CDN...</span>
            </div>
          ) : (
            <>
              <Upload className="w-5 h-5 text-ieee-blue mb-1" />
              <span className="text-xs font-bold text-slate-700">Click to select file</span>
              {helperText && (
                <span className="text-[10px] text-slate-500 mt-0.5">{helperText}</span>
              )}
            </>
          )}
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      )}

      {error && (
        <p className="text-[11px] font-semibold text-red-600">{error}</p>
      )}
    </div>
  );
};

interface DashboardModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

/**
 * Shared accessible neumorphic modal container for dashboard create/edit forms.
 */
export const DashboardModal: React.FC<DashboardModalProps> = ({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-3xl bg-[#e8edf5] shadow-2xl border border-white/80 overflow-hidden my-8`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-300/50 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="neu-btn p-1.5 rounded-xl text-slate-500 hover:text-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ErrorNotice: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
};

export const FIELD_INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/60 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ieee-blue';
