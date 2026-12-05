'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Edit2,
  Trash2,
  Download,
  Search,
  Filter,
  Eye,
  Power,
  Loader2,
  X,
  ArrowUp,
  ArrowDown,
  Save,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { EmptyState } from '../../components/EmptyState';
import {
  CATEGORY_BADGES,
  CATEGORY_LABELS,
  CustomFieldType,
  CustomFormField,
  CustomFormItem,
  exportSubmissionsToCsv,
  FIELD_TYPES,
  formatFieldValue,
  FormCategory,
  FormSubmissionItem,
  makeFieldId,
  STARTER_TEMPLATES,
} from './formHelpers';

const DEFAULT_PUBLIC_SITE_URL = 'https://ieee-stb-kiet-eight.vercel.app';

export default function CustomFormsManagerPage() {
  const { isSuperAdmin, hasPermission, user, loading: authLoading } = useAuth();

  const [forms, setForms] = useState<CustomFormItem[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<FormSubmissionItem[]>([]);
  const [loadingForms, setLoadingForms] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [fieldFilters, setFieldFilters] = useState<Record<string, string>>({});
  const [paramFieldKey, setParamFieldKey] = useState('');
  const [paramMatchMode, setParamMatchMode] = useState<'contains' | 'equals'>('contains');
  const [paramValue, setParamValue] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Submission Detail Modal
  const [viewingSubmission, setViewingSubmission] = useState<FormSubmissionItem | null>(null);

  // Form Builder Modal
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<FormCategory>('event_registration');
  const [formDescription, setFormDescription] = useState('');
  const [submitBtnLabel, setSubmitBtnLabel] = useState('Submit Registration');
  const [successMsg, setSuccessMsg] = useState(
    'Thank you! Your registration has been recorded successfully.'
  );
  const [formIsActive, setFormIsActive] = useState(true);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [fields, setFields] = useState<CustomFormField[]>([]);
  const [rawOptionsMap, setRawOptionsMap] = useState<Record<string, string>>({});
  const [savingForm, setSavingForm] = useState(false);

  const canCreate = isSuperAdmin || hasPermission('recruitment', 'create');
  const canEdit = isSuperAdmin || hasPermission('recruitment', 'edit');
  const canDelete = isSuperAdmin || hasPermission('recruitment', 'delete');

  const fetchForms = async (keepSelection = true) => {
    setLoadingForms(true);
    try {
      const res = await api.get('/forms/admin');
      if (res.success && res.data) {
        const list: CustomFormItem[] = res.data;
        setForms(list);
        if (list.length === 0) {
          setSelectedFormId(null);
          setSubmissions([]);
        } else if (!keepSelection || !selectedFormId || !list.some((f) => f._id === selectedFormId)) {
          setSelectedFormId(list[0]._id);
        }
      }
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.message || 'Failed to load custom forms.' });
    } finally {
      setLoadingForms(false);
    }
  };

  const fetchSubmissions = async (formId: string) => {
    setLoadingSubs(true);
    setSubmissions([]);
    try {
      const res = await api.get(`/forms/${formId}/submissions`);
      if (res.success && res.data) {
        setSubmissions(Array.isArray(res.data.submissions) ? res.data.submissions : []);
      }
    } catch (err: any) {
      setSubmissions([]);
      setStatusBanner({ type: 'err', text: err.message || 'Failed to fetch registrations.' });
    } finally {
      setLoadingSubs(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchForms(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  useEffect(() => {
    if (selectedFormId) {
      setSearchQuery('');
      setFieldFilters({});
      setParamFieldKey('');
      setParamValue('');
      setDateFrom('');
      setDateTo('');
      fetchSubmissions(selectedFormId);
    }
  }, [selectedFormId]);

  const selectedForm = useMemo(
    () => forms.find((f) => f._id === selectedFormId) || null,
    [forms, selectedFormId]
  );

  // Build dropdown parameter filter options automatically for select/checkbox fields
  const discreteFilterFields = useMemo(() => {
    if (!selectedForm) return [];
    return selectedForm.fields.filter((f) => f.type === 'select' || f.type === 'checkbox');
  }, [selectedForm]);

  const getUniqueOptionsForField = (field: CustomFormField): string[] => {
    if (field.type === 'checkbox') return ['Yes', 'No'];
    const base = new Set<string>(field.options || []);
    submissions.forEach((s) => {
      const v = s.data?.[field.key];
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        base.add(String(v).trim());
      }
    });
    return Array.from(base);
  };

  const filteredSubmissions = useMemo(() => {
    if (!selectedForm) return [];
    const q = searchQuery.trim().toLowerCase();
    const pVal = paramValue.trim().toLowerCase();
    const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;

    return submissions.filter((sub) => {
      // 1. Date range check
      const createdTs = new Date(sub.createdAt).getTime();
      if (fromTs !== null && createdTs < fromTs) return false;
      if (toTs !== null && createdTs > toTs) return false;

      // 2. Discrete dropdown filters (select / checkbox)
      for (const [k, expected] of Object.entries(fieldFilters)) {
        if (!expected) continue;
        const formatted = formatFieldValue(sub.data?.[k]).toLowerCase();
        if (formatted !== expected.toLowerCase()) return false;
      }

      // 3. Specific field parameter matcher
      if (paramFieldKey && pVal) {
        const rawText = formatFieldValue(sub.data?.[paramFieldKey]).toLowerCase();
        if (paramMatchMode === 'equals') {
          if (rawText !== pVal) return false;
        } else if (!rawText.includes(pVal)) {
          return false;
        }
      }

      // 4. Global search across all field values
      if (q) {
        const joined = selectedForm.fields
          .map((f) => formatFieldValue(sub.data?.[f.key]))
          .join(' ')
          .toLowerCase();
        if (!joined.includes(q)) return false;
      }

      return true;
    });
  }, [
    selectedForm,
    submissions,
    searchQuery,
    fieldFilters,
    paramFieldKey,
    paramMatchMode,
    paramValue,
    dateFrom,
    dateTo,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setFieldFilters({});
    setParamFieldKey('');
    setParamValue('');
    setDateFrom('');
    setDateTo('');
  };

  const openCreateBuilder = (templateKey: keyof typeof STARTER_TEMPLATES = 'event') => {
    const tpl = STARTER_TEMPLATES[templateKey];
    setEditingFormId(null);
    setFormTitle(tpl.title);
    setFormCategory(tpl.category);
    setFormDescription(tpl.description);
    setSubmitBtnLabel(tpl.submitButtonLabel);
    setSuccessMsg('Thank you! Your registration has been recorded successfully.');
    setFormIsActive(true);
    setAllowMultiple(false);
    setRawOptionsMap({});
    setFields(tpl.fields.map((f) => ({ ...f, id: makeFieldId(), options: [...(f.options || [])] })));
    setBuilderOpen(true);
  };

  const applyTemplateToNewForm = (templateKey: keyof typeof STARTER_TEMPLATES) => {
    const tpl = STARTER_TEMPLATES[templateKey];
    setFormTitle(tpl.title);
    setFormCategory(tpl.category);
    setFormDescription(tpl.description);
    setSubmitBtnLabel(tpl.submitButtonLabel);
    setRawOptionsMap({});
    setFields(tpl.fields.map((f) => ({ ...f, id: makeFieldId(), options: [...(f.options || [])] })));
  };

  const openEditBuilder = (form: CustomFormItem) => {
    setEditingFormId(form._id);
    setFormTitle(form.title);
    setFormCategory(form.category);
    setFormDescription(form.description || '');
    setSubmitBtnLabel(form.submitButtonLabel || 'Submit Registration');
    setSuccessMsg(form.successMessage || 'Thank you! Your registration has been recorded.');
    setFormIsActive(Boolean(form.isActive));
    setAllowMultiple(Boolean(form.allowMultipleSubmissions));
    setRawOptionsMap({});
    setFields(
      form.fields.map((f) => ({
        ...f,
        options: [...(f.options || [])],
      }))
    );
    setBuilderOpen(true);
  };

  const addField = () => {
    setFields((prev) => [
      ...prev,
      {
        id: makeFieldId(),
        key: `field_${prev.length + 1}`,
        label: `Custom Field ${prev.length + 1}`,
        type: 'text',
        placeholder: '',
        required: false,
        options: [],
      },
    ]);
  };

  const updateField = (id: string, patch: Partial<CustomFormField>) => {
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const next = { ...f, ...patch };
        if (patch.label !== undefined && !editingFormId) {
          next.key =
            patch.label
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, '_')
              .replace(/^_+|_+$/g, '') || f.key;
        }
        return next;
      })
    );
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const removeField = (id: string) => {
    if (fields.length <= 1) {
      alert('A form must have at least one field.');
      return;
    }
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Form title is required.');
      return;
    }
    if (fields.some((f) => !f.label.trim())) {
      alert('Every field must have a label.');
      return;
    }

    setSavingForm(true);
    try {
      const payload = {
        title: formTitle.trim(),
        category: formCategory,
        description: formDescription.trim(),
        submitButtonLabel: submitBtnLabel.trim() || 'Submit Registration',
        successMessage: successMsg.trim() || 'Registration recorded!',
        isActive: formIsActive,
        allowMultipleSubmissions: allowMultiple,
        fields,
      };

      if (editingFormId) {
        await api.put(`/forms/${editingFormId}`, payload);
        setStatusBanner({ type: 'ok', text: `Updated "${formTitle.trim()}".` });
      } else {
        const res = await api.post('/forms', payload);
        if (res.data?._id) setSelectedFormId(res.data._id);
        setStatusBanner({ type: 'ok', text: `Created custom form "${formTitle.trim()}".` });
      }

      setBuilderOpen(false);
      await fetchForms(true);
    } catch (err: any) {
      alert(err.message || 'Failed to save custom form');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleActive = async (form: CustomFormItem) => {
    setTogglingId(form._id);
    try {
      await api.put(`/forms/${form._id}`, { isActive: !form.isActive });
      setStatusBanner({
        type: 'ok',
        text: `"${form.title}" is now ${!form.isActive ? 'LIVE on the public website' : 'HIDDEN from public view'}.`,
      });
      await fetchForms(true);
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.message || 'Failed to toggle form status.' });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteForm = async (form: CustomFormItem) => {
    if (
      !confirm(
        `Delete "${form.title}" and ALL ${form.submissionCount || 0} collected submissions permanently?`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/forms/${form._id}`);
      setStatusBanner({ type: 'ok', text: `Deleted form "${form.title}".` });
      await fetchForms(false);
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.message || 'Failed to delete form.' });
    }
  };

  const handleDeleteSubmission = async (subId: string) => {
    if (!confirm('Remove this submission entry from the dataset?')) return;
    try {
      await api.delete(`/forms/submissions/${subId}`);
      setSubmissions((prev) => prev.filter((s) => s._id !== subId));
      setForms((prev) =>
        prev.map((f) =>
          f._id === selectedFormId
            ? { ...f, submissionCount: Math.max(0, (f.submissionCount || 1) - 1) }
            : f
        )
      );
    } catch (err: any) {
      setStatusBanner({ type: 'err', text: err.message || 'Failed to delete submission.' });
    }
  };

  const handleCopyShareLink = (slug: string) => {
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const envBase = process.env.NEXT_PUBLIC_FRONTEND_URL?.trim().replace(/\/+$/, '');
    const base = isLocal ? envBase || 'http://localhost:3000' : envBase || DEFAULT_PUBLIC_SITE_URL;
    const shareUrl = `${base}/forms?form=${encodeURIComponent(slug)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const activeFormsCount = forms.filter((f) => f.isActive).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2.5">
              <ClipboardList className="w-6 h-6 text-ieee-blue" />
              Forms &amp; Registrations Builder
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Build custom forms for recruitment or event registrations, show them publicly only when active, filter data, and export CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`text-[11px] font-bold px-3.5 py-1.5 rounded-full border ${
                activeFormsCount > 0
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {activeFormsCount > 0
                ? `${activeFormsCount} Live on Public Website`
                : 'Section Hidden (No Active Form)'}
            </span>

            {canCreate && (
              <button
                type="button"
                onClick={() => openCreateBuilder('event')}
                className="neu-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white transition"
              >
                <Plus className="w-4 h-4" />
                <span>Create Custom Form</span>
              </button>
            )}
          </div>
        </div>

        {statusBanner && (
          <div
            className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 ${
              statusBanner.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusBanner.text}</span>
            </div>
            <button onClick={() => setStatusBanner(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Saved Forms Grid */}
        {loadingForms ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 text-ieee-blue animate-spin" />
          </div>
        ) : forms.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Custom Forms Created Yet"
            description="Create a Recruitment or Event Registration form. Only active forms appear on the public website."
            actionLabel={canCreate ? 'Create Custom Form' : undefined}
            onAction={canCreate ? () => openCreateBuilder('event') : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {forms.map((form) => {
              const isSelected = form._id === selectedFormId;
              return (
                <div
                  key={form._id}
                  onClick={() => setSelectedFormId(form._id)}
                  className={`cursor-pointer rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? 'bg-[#edf4fc] border-ieee-blue/50 shadow-[6px_6px_14px_#c4d0e0,-6px_-6px_14px_#ffffff]'
                      : 'neu-card border-white/60 hover:shadow-[-8px_-8px_16px_#ffffff,8px_8px_16px_#c4d0e0]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${CATEGORY_BADGES[form.category]}`}
                      >
                        {CATEGORY_LABELS[form.category]}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          form.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {form.isActive ? 'Live on Site' : 'Hidden'}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-800 leading-snug">
                      {form.title}
                    </h3>
                    {form.description && (
                      <p className="text-xs text-slate-500 line-clamp-2">{form.description}</p>
                    )}

                    <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 pt-1">
                      <span className="neu-pill px-2.5 py-0.5 text-ieee-blue">
                        {form.submissionCount || 0} Responses
                      </span>
                      <span>{form.fields.length} Fields</span>
                    </div>
                  </div>

                  <div
                    className="pt-3 border-t border-slate-300/40 flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canEdit && (
                      <button
                        type="button"
                        disabled={togglingId === form._id}
                        onClick={() => handleToggleActive(form)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition ${
                          form.isActive
                            ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{form.isActive ? 'Hide' : 'Publish Live'}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(form.slug)}
                        className="neu-btn p-2 rounded-xl text-slate-600 hover:text-ieee-blue"
                        title="Copy Shareable Form Link"
                      >
                        {copiedSlug === form.slug ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditBuilder(form)}
                          className="neu-btn p-2 rounded-xl text-slate-600 hover:text-ieee-blue"
                          title="Edit Form & Fields"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteForm(form)}
                          className="neu-btn p-2 rounded-xl text-slate-400 hover:text-red-600"
                          title="Delete Form"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Selected Form Intake Data Monitor, Parameter Filters & CSV Export */}
        {selectedForm && (
          <div className="neu-card-lg rounded-3xl p-6 border border-white/80 space-y-5 bg-[#e8edf5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-300/40">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-800">
                    Intake Data: {selectedForm.title}
                  </h2>
                  <span className="neu-pill px-3 py-0.5 text-[11px] font-bold text-ieee-blue">
                    Showing {filteredSubmissions.length} of {submissions.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Monitor collected registrations, filter across form parameters, inspect details, and export CSV.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="neu-btn px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-ieee-blue inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
                <button
                  type="button"
                  disabled={filteredSubmissions.length === 0}
                  onClick={() => exportSubmissionsToCsv(selectedForm, filteredSubmissions)}
                  className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV ({filteredSubmissions.length})</span>
                </button>
              </div>
            </div>

            {/* Multi-Parameter Filter Toolbar */}
            <div className="neu-inset rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                <Filter className="w-3.5 h-3.5 text-ieee-blue" />
                <span>Filter Submissions by Parameters</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Global search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search any text / name / email..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white/80 border border-white text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                {/* Dropdown filters generated automatically from select/checkbox fields */}
                {discreteFilterFields.map((field) => (
                  <select
                    key={field.key}
                    value={fieldFilters[field.key] || ''}
                    onChange={(e) =>
                      setFieldFilters((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white/80 border border-white text-xs font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="">All {field.label}</option>
                    {getUniqueOptionsForField(field).map((opt) => (
                      <option key={opt} value={opt}>
                        {field.label}: {opt}
                      </option>
                    ))}
                  </select>
                ))}

                {/* Date range filters */}
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  title="From Date"
                  className="w-full px-3 py-2 rounded-xl bg-white/80 border border-white text-xs text-slate-700 focus:outline-none"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  title="To Date"
                  className="w-full px-3 py-2 rounded-xl bg-white/80 border border-white text-xs text-slate-700 focus:outline-none"
                />
              </div>

              {/* Arbitrary Field Parameter Filter Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <select
                  value={paramFieldKey}
                  onChange={(e) => setParamFieldKey(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white/80 border border-white text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="">Custom Field Filter (Pick Field)...</option>
                  {selectedForm.fields.map((f) => (
                    <option key={f.key} value={f.key}>
                      Field: {f.label}
                    </option>
                  ))}
                </select>

                <select
                  value={paramMatchMode}
                  onChange={(e) => setParamMatchMode(e.target.value as 'contains' | 'equals')}
                  className="px-3 py-2 rounded-xl bg-white/80 border border-white text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="contains">Contains text</option>
                  <option value="equals">Exact match</option>
                </select>

                <input
                  type="text"
                  value={paramValue}
                  onChange={(e) => setParamValue(e.target.value)}
                  placeholder="Enter parameter value to filter..."
                  className="px-3 py-2 rounded-xl bg-white/80 border border-white text-xs text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            {/* Submissions Data Table (View & Export only — Zero Accept/Reject) */}
            {loadingSubs ? (
              <div className="flex justify-center p-10">
                <Loader2 className="w-7 h-7 text-ieee-blue animate-spin" />
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="rounded-2xl bg-white/60 border border-white p-10 text-center text-xs text-slate-500">
                {submissions.length === 0
                  ? 'No submissions collected for this form yet.'
                  : 'No registrations match your selected filters.'}
              </div>
            ) : (
              <div className="bg-white/90 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 font-bold text-slate-600">
                      <tr>
                        <th className="py-3 px-4">#</th>
                        {selectedForm.fields.slice(0, 6).map((f) => (
                          <th key={f.key} className="py-3 px-4 whitespace-nowrap">
                            {f.label}
                          </th>
                        ))}
                        <th className="py-3 px-4 whitespace-nowrap">Submitted At</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubmissions.map((sub, idx) => (
                        <tr key={sub._id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          {selectedForm.fields.slice(0, 6).map((f) => (
                            <td
                              key={f.key}
                              className="py-3 px-4 text-slate-700 max-w-[200px] truncate"
                              title={formatFieldValue(sub.data?.[f.key])}
                            >
                              {formatFieldValue(sub.data?.[f.key])}
                            </td>
                          ))}
                          <td className="py-3 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                            {new Date(sub.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingSubmission(sub)}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 text-ieee-blue font-bold text-[11px] inline-flex items-center gap-1 hover:bg-blue-100"
                              >
                                <Eye className="w-3 h-3" />
                                <span>View</span>
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubmission(sub._id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  title="Delete Entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal: View Full Submission Details */}
        {viewingSubmission && selectedForm && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-8">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Registration Entry Details</h3>
                  <p className="text-[11px] text-slate-500">
                    {selectedForm.title} • {new Date(viewingSubmission.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setViewingSubmission(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-3 max-h-[70vh] overflow-y-auto">
                {selectedForm.fields.map((f) => {
                  const val = formatFieldValue(viewingSubmission.data?.[f.key]);
                  const isUrl = typeof val === 'string' && /^https?:\/\//i.test(val);
                  return (
                    <div
                      key={f.key}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-0.5"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {f.label}
                      </p>
                      {isUrl ? (
                        <a
                          href={val}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-ieee-blue hover:underline inline-flex items-center gap-1 break-all"
                        >
                          <span>{val}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <p className="text-xs font-semibold text-slate-800 whitespace-pre-line break-words">
                          {val}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-3.5 border-t border-slate-200 flex justify-end bg-slate-50">
                <button
                  type="button"
                  onClick={() => setViewingSubmission(null)}
                  className="px-5 py-2 rounded-xl bg-ieee-blue text-white text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Custom Form Builder */}
        {builderOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden my-6">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {editingFormId ? 'Edit Custom Form' : 'Create Custom Form'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Configure fields for recruitment, workshops, or event registration
                  </p>
                </div>
                <button
                  onClick={() => setBuilderOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                {!editingFormId && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Quick Starter Template
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { k: 'event', label: 'Event Registration' },
                          { k: 'recruitment', label: 'Recruitment Intake' },
                          { k: 'workshop', label: 'Workshop Sign-Up' },
                          { k: 'blank', label: 'Minimal / Blank' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.k}
                          type="button"
                          onClick={() => applyTemplateToNewForm(t.k)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-ieee-blue text-xs font-bold transition"
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Form Title *</label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as FormCategory)}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                    >
                      <option value="event_registration">Event Registration</option>
                      <option value="recruitment">Recruitment / Drive</option>
                      <option value="workshop">Workshop / Seminar</option>
                      <option value="general">General Intake</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Public Description / Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Submit Button Label
                    </label>
                    <input
                      type="text"
                      value={submitBtnLabel}
                      onChange={(e) => setSubmitBtnLabel(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Confirmation Message
                    </label>
                    <input
                      type="text"
                      value={successMsg}
                      onChange={(e) => setSuccessMsg(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                    />
                    <span>Set Form Active (Visible on Public Website)</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowMultiple}
                      onChange={(e) => setAllowMultiple(e.target.checked)}
                    />
                    <span>Allow Multiple Submissions per Email</span>
                  </label>
                </div>

                {/* Custom Fields Editor */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Form Fields ({fields.length})
                    </h3>
                    <button
                      type="button"
                      onClick={addField}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-ieee-blue hover:bg-blue-100 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Field</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {fields.map((field, idx) => (
                      <div
                        key={field.id}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            #{idx + 1}
                          </span>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => updateField(field.id, { label: e.target.value })}
                            placeholder="Field Label"
                            required
                            className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                          />
                          <select
                            value={field.type}
                            onChange={(e) =>
                              updateField(field.id, { type: e.target.value as CustomFieldType })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                          >
                            {FIELD_TYPES.map((ft) => (
                              <option key={ft.value} value={ft.value}>
                                {ft.label}
                              </option>
                            ))}
                          </select>

                          <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 px-2">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) =>
                                updateField(field.id, { required: e.target.checked })
                              }
                            />
                            Required
                          </label>

                          <div className="flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => moveField(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveField(idx, 1)}
                              disabled={idx === fields.length - 1}
                              className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeField(field.id)}
                              className="p-1 text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) =>
                              updateField(field.id, { placeholder: e.target.value })
                            }
                            placeholder="Placeholder hint (optional)"
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
                          />
                          {field.type === 'select' && (
                            <input
                              type="text"
                              value={rawOptionsMap[field.id] ?? (field.options || []).join(', ')}
                              onChange={(e) => {
                                const raw = e.target.value;
                                setRawOptionsMap((prev) => ({ ...prev, [field.id]: raw }));
                                updateField(field.id, {
                                  options: raw
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                });
                              }}
                              placeholder="Options comma-separated (e.g. CSE, IT, ECE)"
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setBuilderOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingForm}
                    className="px-5 py-2.5 rounded-xl bg-ieee-blue hover:bg-ieee-dark text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    {savingForm ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{editingFormId ? 'Save Changes' : 'Create Form'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
