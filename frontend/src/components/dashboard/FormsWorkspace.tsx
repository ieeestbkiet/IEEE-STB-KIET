'use client';

import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Power,
  Download,
  Trash2,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  Plus,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { DashboardModal, ErrorNotice, FIELD_INPUT_CLASS } from './DashboardShared';

interface FormFieldDef {
  id: string;
  key?: string;
  label: string;
  type: 'text' | 'email' | 'phone' | 'number' | 'textarea' | 'select' | 'checkbox' | 'url';
  required: boolean;
  options?: string[];
}

/**
 * Resolves a field value from a FormSubmission document regardless of whether stored under
 * `data[key]` (current backend schema) or legacy `responses[id]`.
 */
const getSubmissionFieldValue = (sub: any, field: FormFieldDef): string => {
  const source = sub?.data || sub?.responses || {};
  const val =
    (field.key ? source[field.key] : undefined) ??
    source[field.id] ??
    '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return val === null || val === undefined ? '' : String(val);
};

interface CustomFormItem {
  _id: string;
  title: string;
  slug: string;
  category: string;
  description?: string;
  isActive: boolean;
  submissionCount?: number;
  fields: FormFieldDef[];
}

export const FormsWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('recruitment', 'create');
  const canEdit = isSuperAdmin || hasPermission('recruitment', 'edit');
  const canDelete = isSuperAdmin || hasPermission('recruitment', 'delete');
  const canPublish = isSuperAdmin || hasPermission('recruitment', 'publish');

  const [forms, setForms] = useState<CustomFormItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick Form Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'event_registration' | 'recruitment' | 'workshop' | 'general'>('event_registration');
  const [saving, setSaving] = useState(false);

  const loadForms = async (preferredSelectedId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/forms/admin');
      if (res.success && res.data) {
        const list: CustomFormItem[] = Array.isArray(res.data) ? res.data : [];
        setForms(list);
        const candidateId = preferredSelectedId !== undefined ? preferredSelectedId : selectedId;
        if (list.length === 0) {
          setSelectedId(null);
        } else if (!candidateId || !list.some((f) => f._id === candidateId)) {
          setSelectedId(list[0]._id);
        } else if (preferredSelectedId) {
          setSelectedId(preferredSelectedId);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setSubmissions([]);
      return;
    }
    let cancelled = false;
    setLoadingSubs(true);
    api
      .get(`/forms/${selectedId}/submissions`)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data) {
          const list = Array.isArray(res.data)
            ? res.data
            : Array.isArray(res.data.submissions)
            ? res.data.submissions
            : [];
          setSubmissions(list);
        } else {
          setSubmissions([]);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setSubmissions([]);
          setError(err.message || 'Failed to load form submissions');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSubs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const toggleActive = async (form: CustomFormItem) => {
    try {
      await api.put(`/forms/${form._id}`, { isActive: !form.isActive });
      await loadForms();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle form status');
    }
  };

  const deleteForm = async (form: CustomFormItem) => {
    if (!confirm(`Delete form "${form.title}" and all responses?`)) return;
    try {
      await api.delete(`/forms/${form._id}`);
      await loadForms(selectedId === form._id ? null : selectedId);
    } catch (err: any) {
      alert(err.message || 'Failed to delete form');
    }
  };

  const deleteSubmission = async (subId: string) => {
    if (!confirm('Delete this submission entry?')) return;
    try {
      await api.delete(`/forms/submissions/${subId}`);
      setSubmissions((prev) => prev.filter((s) => s._id !== subId));
      setForms((prev) =>
        prev.map((f) =>
          f._id === selectedId
            ? { ...f, submissionCount: Math.max(0, (f.submissionCount || 1) - 1) }
            : f
        )
      );
    } catch (err: any) {
      alert(err.message || 'Failed to delete submission');
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        description: description.trim(),
        submitButtonLabel: 'Submit Registration',
        successMessage: 'Your registration has been recorded!',
        isActive: true,
        fields: [
          { id: 'full_name', key: 'full_name', label: 'Full Name', type: 'text', required: true },
          { id: 'kiet_email', key: 'kiet_email', label: 'KIET Email', type: 'email', required: true },
          { id: 'branch_department', key: 'branch_department', label: 'Branch / Department', type: 'text', required: true },
          { id: 'contact_number', key: 'contact_number', label: 'Contact Number', type: 'phone', required: true },
        ],
      };
      const res = await api.post('/forms', payload);
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      await loadForms(res.data?._id);
    } catch (err: any) {
      alert(err.message || 'Failed to create form');
    } finally {
      setSaving(false);
    }
  };

  const activeForm = forms.find((f) => f._id === selectedId) || null;

  const handleExportCsv = () => {
    if (!activeForm || submissions.length === 0) return;
    const cols = activeForm.fields || [];
    const header = ['Submitted At', ...cols.map((c) => c.label)].join(',');
    const rows = submissions.map((s) => {
      const vals = [
        new Date(s.createdAt).toLocaleString(),
        ...cols.map((c) => getSubmissionFieldValue(s, c)),
      ].map((v) => `"${v.replace(/"/g, '""')}"`);
      return vals.join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeForm.slug || 'submissions'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyShareLink = (slug: string, id: string) => {
    const url = `${window.location.origin}/forms?form=${encodeURIComponent(slug)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-ieee-blue" />
            <span>Forms &amp; Registrations</span>
          </h4>
          <p className="text-xs text-slate-500">
            Toggle active registration drives, inspect responses, and export CSV datasets.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Form</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : forms.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No forms created yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            {forms.map((f) => (
              <div
                key={f._id}
                onClick={() => setSelectedId(f._id)}
                className={`rounded-2xl p-4 cursor-pointer transition border ${
                  selectedId === f._id
                    ? 'neu-inset border-ieee-blue/30'
                    : 'neu-card-sm border-white/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-ieee-blue">
                      {f.category} • {f.isActive ? 'LIVE' : 'HIDDEN'}
                    </span>
                    <h5 className="text-sm font-extrabold text-slate-900 truncate">{f.title}</h5>
                    <p className="text-[11px] text-slate-500">
                      {f.submissionCount ?? 0} responses
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => copyShareLink(f.slug, f._id)}
                      className="neu-btn p-1.5 rounded-lg text-slate-600 hover:text-ieee-blue"
                      title="Copy public form link"
                    >
                      {copiedId === f._id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    {canEdit && canPublish && (
                      <button
                        type="button"
                        onClick={() => toggleActive(f)}
                        className={`neu-btn p-1.5 rounded-lg ${f.isActive ? 'text-emerald-600' : 'text-slate-400'}`}
                        title={f.isActive ? 'Hide from public' : 'Make public'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteForm(f)}
                        className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        title="Delete form"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 neu-inset rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-300/40">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                {activeForm ? `${activeForm.title} (${submissions.length})` : 'Select a form'}
              </h5>
              <div className="flex items-center gap-2">
                {activeForm && (
                  <a
                    href={`/forms?form=${encodeURIComponent(activeForm.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="neu-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-ieee-blue inline-flex items-center gap-1"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {submissions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="neu-btn px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>CSV</span>
                  </button>
                )}
              </div>
            </div>

            {loadingSubs ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-5 h-5 text-ieee-blue animate-spin" />
              </div>
            ) : submissions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No submissions yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {submissions.map((sub) => (
                  <div
                    key={sub._id}
                    className="neu-card-sm rounded-xl p-3 flex items-start justify-between gap-2 text-[11px] bg-[#e8edf5]"
                  >
                    <div className="space-y-0.5 min-w-0">
                      {(activeForm?.fields || []).map((f) => (
                        <p key={f.key || f.id} className="truncate">
                          <span className="font-bold text-slate-700">{f.label}:</span>{' '}
                          <span className="text-slate-600">{getSubmissionFieldValue(sub, f) || '-'}</span>
                        </p>
                      ))}
                      <p className="text-[10px] text-slate-400">
                        {new Date(sub.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteSubmission(sub._id)}
                        className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <DashboardModal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Quick Form">
        <form onSubmit={handleQuickCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Form Title *
            </label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={FIELD_INPUT_CLASS} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Category
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value as any)} className={FIELD_INPUT_CLASS}>
              <option value="event_registration">Event Registration</option>
              <option value="workshop">Workshop</option>
              <option value="recruitment">Recruitment</option>
              <option value="general">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Description
            </label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={FIELD_INPUT_CLASS} />
          </div>
          <p className="text-[11px] text-slate-500">
            Includes Full Name, KIET Email, Branch/Department, and Contact Number fields.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white">
              {saving ? 'Creating...' : 'Create Live Form'}
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
