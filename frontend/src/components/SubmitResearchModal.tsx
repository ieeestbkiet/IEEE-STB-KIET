'use client';

import React, { useState } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../lib/api';

const KIET_DEPARTMENTS = [
  'Computer Science & Engineering (CSE)',
  'Computer Science (CS)',
  'CSE (Artificial Intelligence)',
  'CSE (Artificial Intelligence & Machine Learning)',
  'CSE (Data Science)',
  'CSE (Cyber Security)',
  'Information Technology (IT)',
  'Computer Science & Information Technology (CSIT)',
  'Electronics & Communication Engineering (ECE)',
  'ECE (VLSI Design & Technology)',
  'Electrical & Electronics Engineering (EEE)',
  'Electrical & Computer Engineering (ELCE)',
  'Mechanical Engineering (ME)',
  'Advanced Mechatronics & Industrial Automation (AMIA)',
];

interface SubmitResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SubmitResearchModal: React.FC<SubmitResearchModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState<1 | 2>(1);

  const [submittedByEmail, setSubmittedByEmail] = useState('');
  const [doi, setDoi] = useState('');
  const [paperUrl, setPaperUrl] = useState('');

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [publishedIn, setPublishedIn] = useState('');
  const [department, setDepartment] = useState('');
  const [conferenceDate, setConferenceDate] = useState('');
  const [ieeeXploreDate, setIeeeXploreDate] = useState('');
  const [publisher, setPublisher] = useState('IEEE');

  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setError(null);
    setSuccess(null);
    setStep(1);
    onClose();
  };

  const handleFetchAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const email = submittedByEmail.trim().toLowerCase();
    if (!email.endsWith('@kiet.edu')) {
      setError('Please enter your official KIET college email (@kiet.edu).');
      return;
    }
    if (!doi.trim() && !paperUrl.trim()) {
      setError('Please enter your DOI Number and IEEE Xplore URL.');
      return;
    }

    try {
      setFetchingMeta(true);
      const params = new URLSearchParams();
      if (doi.trim()) params.set('doi', doi.trim());
      if (paperUrl.trim()) params.set('url', paperUrl.trim());

      const res = await api.get(`/research/lookup?${params.toString()}`);
      if (res.success && res.data) {
        const d = res.data;
        if (d.title) setTitle(d.title);
        if (d.authors) setAuthors(d.authors);
        if (d.publishedIn) setPublishedIn(d.publishedIn);
        if (d.publisher) setPublisher(d.publisher);
        if (d.doi) setDoi(d.doi);
        if (d.paperUrl) setPaperUrl(d.paperUrl);
        if (d.conferenceDate) setConferenceDate(d.conferenceDate);
        if (d.ieeeXploreDate) setIeeeXploreDate(d.ieeeXploreDate);
      }
      setStep(2);
    } catch {
      // Even if Crossref does not find full metadata, move cleanly to Step 2 so user can complete manually
      setStep(2);
    } finally {
      setFetchingMeta(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const email = submittedByEmail.trim().toLowerCase();
    if (!email.endsWith('@kiet.edu')) {
      setError('Please enter your official KIET college email (@kiet.edu).');
      return;
    }
    if (!department) {
      setError('Please select your KIET department.');
      return;
    }

    try {
      setSubmitting(true);
      const json = await api.post('/research/submit', {
        title,
        authors,
        publishedIn,
        conferenceDate,
        ieeeXploreDate,
        doi,
        publisher,
        paperUrl,
        department,
        submittedByEmail: email,
      });
      setSuccess(
        json.message ||
          'Paper submitted! Admin will verify your KIET email before showcasing it on the website.'
      );
      setTitle('');
      setAuthors('');
      setPublishedIn('');
      setConferenceDate('');
      setIeeeXploreDate('');
      setDoi('');
      setPaperUrl('');
      setDepartment('');
      setSubmittedByEmail('');
      setStep(1);
    } catch (err: any) {
      setError(err.message || 'Failed to submit research paper');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#e8edf5] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/80 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-300/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] text-ieee-blue">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Submit Your IEEE Research Paper
              </h2>
              <p className="text-[11px] text-slate-600">
                Step {step} of 2 · KIET Students &amp; Faculty (@kiet.edu)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="neu-btn p-2 rounded-xl text-slate-500 hover:text-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          {/* STEP 1: Required Details for Auto-Fetch */}
          {step === 1 && (
            <form onSubmit={handleFetchAndContinue} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60 space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    KIET College Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={submittedByEmail}
                    onChange={(e) => setSubmittedByEmail(e.target.value)}
                    placeholder="name.roll@kiet.edu"
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      DOI Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={doi}
                      onChange={(e) => setDoi(e.target.value)}
                      placeholder="10.1109/ICSIT70359.2026.11766091"
                      className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      IEEE Xplore Page URL *
                    </label>
                    <input
                      type="url"
                      required
                      value={paperUrl}
                      onChange={(e) => setPaperUrl(e.target.value)}
                      placeholder="https://ieeexplore.ieee.org/document/11766091"
                      className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={fetchingMeta}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-ieee-blue hover:bg-ieee-dark shadow-md transition disabled:opacity-50"
                >
                  {fetchingMeta ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{fetchingMeta ? 'Fetching Details...' : 'Auto-Fetch & Continue'}</span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Complete Paper Form */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    Paper Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Full title of your IEEE paper"
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    Authors (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={authors}
                    onChange={(e) => setAuthors(e.target.value)}
                    placeholder="e.g. Ankit Singh Tomar, Dr. Nitin Kumar Saxena"
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    Published in (Conference / Journal) *
                  </label>
                  <input
                    type="text"
                    required
                    value={publishedIn}
                    onChange={(e) => setPublishedIn(e.target.value)}
                    placeholder="e.g. 2026 International Conference on Sustainability, Innovation & Technology (ICSIT)"
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60 space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    Department Name *
                  </label>
                  <select
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/90 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  >
                    <option value="">Select Department</option>
                    {KIET_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      Date of Conference
                    </label>
                    <input
                      type="text"
                      value={conferenceDate}
                      onChange={(e) => setConferenceDate(e.target.value)}
                      placeholder="e.g. 26-27 September 2026"
                      className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      Date of Publication / Added to IEEE Xplore *
                    </label>
                    <input
                      type="text"
                      required
                      value={ieeeXploreDate}
                      onChange={(e) => setIeeeXploreDate(e.target.value)}
                      placeholder="e.g. 13 November 2026"
                      className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                    Publisher *
                  </label>
                  <input
                    type="text"
                    required
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="IEEE"
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                  className="neu-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-600"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-ieee-blue hover:bg-ieee-dark shadow-md transition disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{submitting ? 'Submitting...' : 'Submit for Approval'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
