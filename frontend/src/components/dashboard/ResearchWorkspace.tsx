'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Edit2, Trash2, Loader2, Save, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { asArray } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { DashboardModal, ErrorNotice, FIELD_INPUT_CLASS } from './DashboardShared';

interface ResearchPaperItem {
  _id: string;
  title: string;
  authors: string[];
  venue: string;
  year: number;
  abstract?: string;
  paperUrl?: string;
  doi?: string;
  isPublished: boolean;
}

export const ResearchWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('research_papers', 'create');
  const canEdit = isSuperAdmin || hasPermission('research_papers', 'edit');
  const canDelete = isSuperAdmin || hasPermission('research_papers', 'delete');
  const canPublish = isSuperAdmin || hasPermission('research_papers', 'publish');

  const [papers, setPapers] = useState<ResearchPaperItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [authorsStr, setAuthorsStr] = useState('');
  const [venue, setVenue] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [abstract, setAbstract] = useState('');
  const [paperUrl, setPaperUrl] = useState('');
  const [doi, setDoi] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchPapers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/research/admin/all');
      if (res.success && res.data) setPapers(asArray(res.data));
    } catch (err: any) {
      setError(err.message || 'Failed to load research papers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPapers();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setAuthorsStr('');
    setVenue('');
    setYear(new Date().getFullYear());
    setAbstract('');
    setPaperUrl('');
    setDoi('');
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (p: ResearchPaperItem) => {
    setEditingId(p._id);
    setTitle(p.title);
    setAuthorsStr((p.authors || []).join(', '));
    setVenue(p.venue);
    setYear(p.year);
    setAbstract(p.abstract || '');
    setPaperUrl(p.paperUrl || '');
    setDoi(p.doi || '');
    setIsPublished(p.isPublished);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const authors = authorsStr
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    const parsedYear = Number(year);
    if (!title.trim() || authors.length === 0 || !venue.trim() || !Number.isInteger(parsedYear) || parsedYear < 1950) {
      alert('Valid Title, at least one Author, Journal/Conference, and Year are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        authors,
        venue: venue.trim(),
        year: parsedYear,
        abstract: abstract.trim(),
        paperUrl: paperUrl.trim(),
        doi: doi.trim(),
        isPublished,
      };
      if (editingId) {
        await api.put(`/research/${editingId}`, payload);
      } else {
        await api.post('/research', payload);
      }
      setModalOpen(false);
      await fetchPapers();
    } catch (err: any) {
      alert(err.message || 'Failed to save paper');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, paperTitle: string) => {
    if (!confirm(`Delete research paper "${paperTitle}"?`)) return;
    try {
      await api.delete(`/research/${id}`);
      await fetchPapers();
    } catch (err: any) {
      alert(err.message || 'Failed to delete paper');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-600" />
            <span>Research &amp; Publications</span>
          </h4>
          <p className="text-xs text-slate-500">
            Curate IEEE Xplore publications, conferences, DOIs, and authors.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Paper</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : papers.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No research papers published yet.
        </p>
      ) : (
        <div className="space-y-3">
          {papers.map((p) => (
            <div
              key={p._id}
              className="neu-card-sm rounded-2xl p-4 border border-white/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#e8edf5]"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-bold">
                  <span className="text-ieee-blue uppercase">{p.venue}</span>
                  <span className="text-slate-400">• {p.year}</span>
                  {p.doi && <span className="text-slate-500 font-mono">DOI: {p.doi}</span>}
                </div>
                <h5 className="text-sm font-extrabold text-slate-900">{p.title}</h5>
                <p className="text-[11px] text-slate-600">{(p.authors || []).join(', ')}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {p.paperUrl && (
                  <a
                    href={p.paperUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="neu-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-ieee-blue inline-flex items-center gap-1"
                  >
                    <span>Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="neu-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-700 hover:text-ieee-blue inline-flex items-center gap-1"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(p._id, p.title)}
                    className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Research Paper' : 'Add Research Paper'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Paper Title *
            </label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={FIELD_INPUT_CLASS} />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Authors (comma separated) *
            </label>
            <input type="text" required value={authorsStr} onChange={(e) => setAuthorsStr(e.target.value)} className={FIELD_INPUT_CLASS} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Journal / Conference *
              </label>
              <input type="text" required value={venue} onChange={(e) => setVenue(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Year
              </label>
              <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                IEEE Xplore / Paper URL
              </label>
              <input type="url" value={paperUrl} onChange={(e) => setPaperUrl(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                DOI
              </label>
              <input type="text" value={doi} onChange={(e) => setDoi(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Abstract
            </label>
            <textarea rows={3} value={abstract} onChange={(e) => setAbstract(e.target.value)} className={FIELD_INPUT_CLASS} />
          </div>

          {canPublish && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="rounded text-ieee-blue" />
              <span>Published on Research page</span>
            </label>
          )}

          <div className="pt-3 border-t border-slate-300/40 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50">
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Save Paper'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
