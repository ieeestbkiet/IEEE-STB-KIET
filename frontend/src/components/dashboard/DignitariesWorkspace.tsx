'use client';

import React, { useEffect, useState } from 'react';
import { Award, Plus, Edit2, Trash2, Loader2, Save } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface DignitaryItem {
  _id: string;
  name: string;
  designation: string;
  academicTitle?: string;
  institution?: string;
  email?: string;
  photoUrl: string;
  quote: string;
  orderIndex: number;
  isVisible: boolean;
}

export const DignitariesWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('dignitaries', 'create');
  const canEdit = isSuperAdmin || hasPermission('dignitaries', 'edit');
  const canDelete = isSuperAdmin || hasPermission('dignitaries', 'delete');

  const [items, setItems] = useState<DignitaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [academicTitle, setAcademicTitle] = useState('');
  const [institution, setInstitution] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [quote, setQuote] = useState('');
  const [orderIndex, setOrderIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/dignitaries/admin');
      if (res.success && res.data) setItems(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dignitaries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDesignation('');
    setAcademicTitle('');
    setInstitution('');
    setEmail('');
    setPhotoUrl('');
    setQuote('');
    setOrderIndex(items.length);
    setIsVisible(true);
    setModalOpen(true);
  };

  const openEdit = (d: DignitaryItem) => {
    setEditingId(d._id);
    setName(d.name);
    setDesignation(d.designation);
    setAcademicTitle(d.academicTitle || '');
    setInstitution(d.institution || '');
    setEmail(d.email || '');
    setPhotoUrl(d.photoUrl || '');
    setQuote(d.quote || '');
    setOrderIndex(d.orderIndex || 0);
    setIsVisible(d.isVisible);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !designation.trim()) {
      alert('Name and Role Heading are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        designation: designation.trim(),
        academicTitle: academicTitle.trim(),
        institution: institution.trim(),
        email: email.trim().toLowerCase(),
        photoUrl,
        quote: quote.trim(),
        orderIndex: Number(orderIndex),
        isVisible,
      };
      if (editingId) {
        await api.put(`/dignitaries/${editingId}`, payload);
      } else {
        await api.post('/dignitaries', payload);
      }
      setModalOpen(false);
      await fetchItems();
    } catch (err: any) {
      alert(err.message || 'Failed to save dignitary');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, dName: string) => {
    if (!confirm(`Delete dignitary "${dName}"?`)) return;
    try {
      await api.delete(`/dignitaries/${id}`);
      await fetchItems();
    } catch (err: any) {
      alert(err.message || 'Failed to delete dignitary');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            <span>Honorable Dignitaries</span>
          </h4>
          <p className="text-xs text-slate-500">
            Manage Branch Counselor, Branch Advisor, Deans, and faculty mentors on Home.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dignitary</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((d) => (
            <div
              key={d._id}
              className="neu-card-sm rounded-2xl p-4 border border-white/70 flex flex-col justify-between gap-3 bg-[#e8edf5]"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl neu-inset overflow-hidden shrink-0">
                  {d.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.photoUrl} alt={d.name} className="w-full h-full object-cover object-top" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-ieee-blue truncate">{d.designation}</p>
                  <h5 className="text-xs font-extrabold text-slate-900 truncate">{d.name}</h5>
                  {d.academicTitle && (
                    <p className="text-[11px] font-semibold text-slate-700 truncate">{d.academicTitle}</p>
                  )}
                  <p className="text-[10px] text-slate-500 truncate">{d.institution}</p>
                </div>
              </div>

              {(canEdit || canDelete) && (
                <div className="pt-2 border-t border-slate-300/40 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{d.isVisible ? 'Visible' : 'Hidden'}</span>
                  <div className="flex items-center gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        className="neu-btn px-2.5 py-1 rounded-lg font-bold text-slate-700 hover:text-ieee-blue inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(d._id, d.name)}
                        className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Dignitary' : 'Add Dignitary'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <MediaUploadInput label="Portrait Photo" value={photoUrl} onChange={setPhotoUrl} folder="dignitaries" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Name *
              </label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Role Heading *
              </label>
              <input type="text" required value={designation} onChange={(e) => setDesignation(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Academic Title
              </label>
              <input type="text" value={academicTitle} onChange={(e) => setAcademicTitle(e.target.value)} placeholder="Associate Dean and Professor" className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Department / Institution
              </label>
              <input type="text" value={institution} onChange={(e) => setInstitution(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Email
              </label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Order Index
              </label>
              <input type="number" value={orderIndex} onChange={(e) => setOrderIndex(Number(e.target.value))} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Message / IEEE Quote
            </label>
            <textarea
              rows={2}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Guiding message displayed on Honor card..."
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} className="rounded text-ieee-blue" />
            <span>Visible on Home Honor Section</span>
          </label>

          <div className="pt-3 border-t border-slate-300/40 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50">
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Add Dignitary'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
