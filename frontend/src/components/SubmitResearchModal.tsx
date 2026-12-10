'use client';

import React, { useState } from 'react';
import { X, BookOpen, CheckCircle2, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';

interface SubmitResearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SubmitResearchModal: React.FC<SubmitResearchModalProps> = ({ isOpen, onClose }) => {
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [publishedIn, setPublishedIn] = useState('');
  const [conferenceDate, setConferenceDate] = useState('');
  const [ieeeXploreDate, setIeeeXploreDate] = useState('');
  const [doi, setDoi] = useState('');
  const [publisher, setPublisher] = useState('IEEE');
  const [electronicIsbn, setElectronicIsbn] = useState('');
  const [podIsbn, setPodIsbn] = useState('');
  const [conferenceLocation, setConferenceLocation] = useState('');
  const [paperUrl, setPaperUrl] = useState('');
  const [abstract, setAbstract] = useState('');
  const [submittedByEmail, setSubmittedByEmail] = useState('');
  const [submittedByCollegeId, setSubmittedByCollegeId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const email = submittedByEmail.trim().toLowerCase();
    if (!email.endsWith('@kiet.edu')) {
      setError('Please enter your official KIET college email (@kiet.edu).');
      return;
    }
    if (submittedByCollegeId.trim().length < 6) {
      setError('Please enter your valid KIET College ID / Roll Number (e.g. 202501100300041).');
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
        electronicIsbn,
        podIsbn,
        conferenceLocation,
        paperUrl,
        abstract,
        submittedByEmail: email,
        submittedByCollegeId: submittedByCollegeId.trim(),
      });
      setSuccess(
        json.message ||
          'Paper submitted! It will be showcased on the website after admin approval.'
      );
      setTitle('');
      setAuthors('');
      setPublishedIn('');
      setConferenceDate('');
      setIeeeXploreDate('');
      setDoi('');
      setElectronicIsbn('');
      setPodIsbn('');
      setConferenceLocation('');
      setPaperUrl('');
      setAbstract('');
      setSubmittedByEmail('');
      setSubmittedByCollegeId('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit research paper');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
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
                KIET Students &amp; Faculty (@kiet.edu) · Reviewed by IEEE STB Admin before publishing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="neu-btn p-2 rounded-xl text-slate-500 hover:text-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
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

          {/* KIET Verification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60">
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
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                College ID / Roll No *
              </label>
              <input
                type="text"
                required
                value={submittedByCollegeId}
                onChange={(e) => setSubmittedByCollegeId(e.target.value)}
                placeholder="202501100300041"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
          </div>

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
              className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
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
              className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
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
              className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                Date of Conference *
              </label>
              <input
                type="text"
                required
                value={conferenceDate}
                onChange={(e) => setConferenceDate(e.target.value)}
                placeholder="e.g. 26-27 September 2026"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                Date Added to IEEE Xplore *
              </label>
              <input
                type="text"
                required
                value={ieeeXploreDate}
                onChange={(e) => setIeeeXploreDate(e.target.value)}
                placeholder="e.g. 13 November 2026"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                DOI *
              </label>
              <input
                type="text"
                required
                value={doi}
                onChange={(e) => setDoi(e.target.value)}
                placeholder="e.g. 10.1109/ICSIT70359.2026.11766091"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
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
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                Electronic ISBN
              </label>
              <input
                type="text"
                value={electronicIsbn}
                onChange={(e) => setElectronicIsbn(e.target.value)}
                placeholder="979-8-3315-4827-8"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                PoD ISBN
              </label>
              <input
                type="text"
                value={podIsbn}
                onChange={(e) => setPodIsbn(e.target.value)}
                placeholder="979-8-3315-4828-5"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                Conference Location *
              </label>
              <input
                type="text"
                required
                value={conferenceLocation}
                onChange={(e) => setConferenceLocation(e.target.value)}
                placeholder="e.g. Nagpur, India"
                className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              />
            </div>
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
              className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
            />
            <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
              <ExternalLink className="w-3 h-3" />
              Since IEEE papers are paywalled, visitors will be directed to your official IEEE Xplore page.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
              Abstract / Short Summary (Optional)
            </label>
            <textarea
              rows={2}
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              placeholder="Brief overview of your research contribution..."
              className="w-full rounded-xl px-3 py-2 text-xs bg-white/80 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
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
        </form>
      </div>
    </div>
  );
};
