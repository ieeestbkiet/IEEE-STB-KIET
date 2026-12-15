'use client';

import React, { useState } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Sparkles,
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
  const [submittedByEmail, setSubmittedByEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [doi, setDoi] = useState('');
  const [paperUrl, setPaperUrl] = useState('');

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [publishedIn, setPublishedIn] = useState('');
  const [conferenceDate, setConferenceDate] = useState('');
  const [ieeeXploreDate, setIeeeXploreDate] = useState('');
  const [publisher, setPublisher] = useState('IEEE');
  const [electronicIsbn, setElectronicIsbn] = useState('');
  const [podIsbn, setPodIsbn] = useState('');
  const [conferenceLocation, setConferenceLocation] = useState('');

  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAutoFetch = async () => {
    setError(null);
    setLookupStatus(null);
    if (!doi.trim() && !paperUrl.trim()) {
      setError('Enter your DOI number or IEEE Xplore URL first to auto-fetch paper details.');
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
        if (d.electronicIsbn) setElectronicIsbn(d.electronicIsbn);
        if (d.podIsbn) setPodIsbn(d.podIsbn);
        if (d.conferenceLocation) setConferenceLocation(d.conferenceLocation);
        setLookupStatus(
          'Fetched available metadata from DOI! Please review below and fill any missing manual details.'
        );
      }
    } catch (err: any) {
      setError(
        err.message ||
          'Auto-fetch could not find full metadata for that input. Please verify your DOI or fill fields manually below.'
      );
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
        electronicIsbn,
        podIsbn,
        conferenceLocation,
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
      setElectronicIsbn('');
      setPodIsbn('');
      setConferenceLocation('');
      setPaperUrl('');
      setDepartment('');
      setSubmittedByEmail('');
      setLookupStatus(null);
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
                KIET Students &amp; Faculty (@kiet.edu) · Manually verified by IEEE STB Admin before showcase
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

          {lookupStatus && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-ieee-blue text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{lookupStatus}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          {/* 1. KIET Email & Auto-Fetch Bar */}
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

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                <ExternalLink className="w-3 h-3 shrink-0" />
                Enter DOI or IEEE Xplore URL and click Auto-Fetch to populate paper details.
              </p>
              <button
                type="button"
                onClick={handleAutoFetch}
                disabled={fetchingMeta}
                className="neu-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-extrabold text-ieee-blue hover:text-ieee-dark shrink-0 disabled:opacity-50"
              >
                {fetchingMeta ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{fetchingMeta ? 'Fetching...' : 'Auto-Fetch Details'}</span>
              </button>
            </div>
          </div>

          {/* 2. Paper Details (Auto-filled + Editable) */}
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

          {/* 3. Manual Details Section */}
          <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-ieee-blue">
              Manual Details (Select Department &amp; complete any un-fetched fields)
            </p>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Conference Location
                </label>
                <input
                  type="text"
                  value={conferenceLocation}
                  onChange={(e) => setConferenceLocation(e.target.value)}
                  placeholder="e.g. Nagpur, India"
                  className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Electronic ISBN
                </label>
                <input
                  type="text"
                  value={electronicIsbn}
                  onChange={(e) => setElectronicIsbn(e.target.value)}
                  placeholder="979-8-3315-4827-8"
                  className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                  Print on Demand (PoD) ISBN
                </label>
                <input
                  type="text"
                  value={podIsbn}
                  onChange={(e) => setPodIsbn(e.target.value)}
                  placeholder="979-8-3315-4828-5"
                  className="w-full rounded-xl px-3 py-2 text-xs bg-white/85 border border-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                />
              </div>
            </div>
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
