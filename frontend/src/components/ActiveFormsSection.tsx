'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Calendar,
} from 'lucide-react';
import { api, fetcher } from '../lib/api';
import { SectionHeader } from './SectionHeader';
import { CardGlow } from './CardGlow';
import { ScrollReveal } from './ScrollReveal';

export interface PublicFormField {
  id: string;
  key: string;
  label: string;
  type: 'text' | 'email' | 'phone' | 'number' | 'textarea' | 'select' | 'checkbox' | 'url';
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface PublicCustomForm {
  _id: string;
  title: string;
  slug: string;
  category: 'event_registration' | 'recruitment' | 'workshop' | 'general';
  description: string;
  submitButtonLabel: string;
  successMessage: string;
  isActive: boolean;
  fields: PublicFormField[];
}

const CATEGORY_BADGES: Record<PublicCustomForm['category'], string> = {
  event_registration: 'Open Event Registration',
  recruitment: 'Branch Intake Open',
  workshop: 'Workshop Registration',
  general: 'Open Registration Form',
};

interface ActiveFormsSectionProps {
  embedded?: boolean;
  preferredSlug?: string;
}

export const ActiveFormsSection: React.FC<ActiveFormsSectionProps> = ({
  embedded = true,
  preferredSlug,
}) => {
  const { data: res, isLoading } = useSWR('/forms/active', fetcher, { revalidateOnFocus: true });
  const activeForms: PublicCustomForm[] = Array.isArray(res?.data) ? res.data : [];

  const [selectedId, setSelectedId] = useState<string>('');
  const appliedPreferredRef = useRef<string | undefined>(undefined);
  const [values, setValues] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeForms.length === 0) return;
    if (preferredSlug && appliedPreferredRef.current !== preferredSlug) {
      const matched = activeForms.find((f) => f.slug === preferredSlug || f._id === preferredSlug);
      if (matched) {
        appliedPreferredRef.current = preferredSlug;
        setSelectedId(matched._id);
        return;
      }
    }
    if (!selectedId || !activeForms.some((f) => f._id === selectedId)) {
      setSelectedId(activeForms[0]._id);
    }
  }, [activeForms, preferredSlug, selectedId]);

  const currentForm =
    activeForms.find((f) => f._id === selectedId) || (activeForms.length > 0 ? activeForms[0] : null);

  useEffect(() => {
    if (!currentForm) return;
    const defaults: Record<string, any> = {};
    (currentForm.fields || []).forEach((f) => {
      defaults[f.key] = f.type === 'checkbox' ? false : '';
    });
    setValues(defaults);
    setSubmittedMsg(null);
    setErrorMsg(null);
  }, [currentForm?._id]);

  // Embedded Home rule: completely hidden unless at least one form is active
  if (embedded && (!activeForms || activeForms.length === 0)) {
    return null;
  }

  if (!embedded && isLoading) {
    return (
      <div className="py-24 flex justify-center bg-[#e8edf5] min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-ieee-blue" />
      </div>
    );
  }

  if (!embedded && (!activeForms || activeForms.length === 0)) {
    return (
      <div className="py-20 px-4 bg-[#e8edf5] min-h-[75vh] flex items-center justify-center">
        <div className="relative neu-card rounded-3xl p-10 max-w-lg w-full text-center border border-white/80 space-y-5">
          <CardGlow />
          <div className="w-16 h-16 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c4d0e0,inset_-3px_-3px_6px_#ffffff] text-ieee-blue flex items-center justify-center mx-auto">
            <ClipboardList className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-800">No Active Forms Right Now</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            There are currently no open registration or intake forms published by IEEE STB KIET. Check upcoming events or visit again soon.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/events"
              className="neu-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Explore Events</span>
            </Link>
            <Link
              href="/"
              className="neu-btn px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-ieee-blue"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!currentForm) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const response = await api.post(`/forms/public/${currentForm._id}/submit`, {
        data: values,
      });
      setSubmittedMsg(
        response.message || currentForm.successMessage || 'Registration submitted cleanly!'
      );
      const resetVals: Record<string, any> = {};
      currentForm.fields.forEach((f) => {
        resetVals[f.key] = f.type === 'checkbox' ? false : '';
      });
      setValues(resetVals);
    } catch (err: any) {
      setErrorMsg(err.message || 'Submission failed. Please check all required fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const getFieldId = (fieldId: string) => `form-${currentForm._id}-${fieldId}`;

  const renderFieldInput = (field: PublicFormField) => {
    const val = values[field.key] ?? (field.type === 'checkbox' ? false : '');
    const fieldId = getFieldId(field.id);
    const commonClasses =
      'w-full px-4 py-3 rounded-xl neu-inset text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ieee-blue';

    if (field.type === 'textarea') {
      return (
        <textarea
          id={fieldId}
          rows={3}
          required={field.required}
          value={val}
          placeholder={field.placeholder || ''}
          onChange={(e) => {
            if (errorMsg) setErrorMsg(null);
            setValues((prev) => ({ ...prev, [field.key]: e.target.value }));
          }}
          className={`${commonClasses} resize-y`}
        />
      );
    }

    if (field.type === 'select') {
      return (
        <select
          id={fieldId}
          required={field.required}
          value={val}
          onChange={(e) => {
            if (errorMsg) setErrorMsg(null);
            setValues((prev) => ({ ...prev, [field.key]: e.target.value }));
          }}
          className={commonClasses}
        >
          <option value="">Select {field.label}...</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === 'checkbox') {
      return (
        <label
          htmlFor={fieldId}
          className="flex items-center gap-3 px-4 py-3 rounded-xl neu-inset text-sm font-semibold text-slate-800 cursor-pointer"
        >
          <input
            id={fieldId}
            type="checkbox"
            required={field.required}
            checked={Boolean(val)}
            onChange={(e) => {
              if (errorMsg) setErrorMsg(null);
              setValues((prev) => ({ ...prev, [field.key]: e.target.checked }));
            }}
            className="w-4 h-4 rounded text-ieee-blue"
          />
          <span>
            {field.placeholder || field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </span>
        </label>
      );
    }

    const htmlType =
      field.type === 'phone'
        ? 'tel'
        : field.type === 'email' || field.type === 'number' || field.type === 'url'
        ? field.type
        : 'text';

    return (
      <input
        id={fieldId}
        type={htmlType}
        required={field.required}
        value={val}
        placeholder={field.placeholder || ''}
        onChange={(e) => {
          if (errorMsg) setErrorMsg(null);
          setValues((prev) => ({ ...prev, [field.key]: e.target.value }));
        }}
        className={commonClasses}
      />
    );
  };

  return (
    <section
      id="open-forms"
      className={embedded ? 'scroll-mt-20 py-20 border-b border-white/80' : 'py-16 bg-[#e8edf5] min-h-screen'}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="fade-up">
          <SectionHeader
            badge={CATEGORY_BADGES[currentForm.category] || 'Open Registration'}
            title={currentForm.title}
            subtitle={currentForm.description || 'Complete the form below to submit your response.'}
          />
        </ScrollReveal>

        {activeForms.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {activeForms.map((f) => (
              <button
                key={f._id}
                type="button"
                aria-pressed={f._id === currentForm._id}
                onClick={() => setSelectedId(f._id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  f._id === currentForm._id
                    ? 'neu-btn-primary text-white shadow'
                    : 'neu-btn text-slate-600 hover:text-ieee-blue'
                }`}
              >
                {f.title}
              </button>
            ))}
          </div>
        )}

        <ScrollReveal variant="fade-scale" delay={80}>
          <div className="relative neu-card rounded-3xl p-7 sm:p-10 border border-white/80">
            <CardGlow />

            {submittedMsg ? (
              <div className="text-center py-6 space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c4d0e0,inset_-3px_-3px_6px_#ffffff] text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-800">{submittedMsg}</h3>
                <button
                  type="button"
                  onClick={() => setSubmittedMsg(null)}
                  className="neu-btn px-6 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-ieee-blue"
                >
                  Submit Another Response
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-4 rounded-2xl neu-inset border border-red-300 text-xs font-semibold text-red-700 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {currentForm.fields.map((field) => {
                    const fullWidth =
                      field.type === 'textarea' || field.type === 'checkbox' || field.type === 'url';
                    return (
                      <div key={field.id} className={fullWidth ? 'sm:col-span-2' : ''}>
                        {field.type !== 'checkbox' && (
                          <label
                            htmlFor={getFieldId(field.id)}
                            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                          >
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                          </label>
                        )}
                        {renderFieldInput(field)}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider text-white neu-btn-primary flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>{currentForm.submitButtonLabel || 'Submit Registration'}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
