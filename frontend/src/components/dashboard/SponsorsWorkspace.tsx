'use client';

import React, { useEffect, useState } from 'react';
import { DollarSign, Plus, Edit2, Trash2, Loader2, Save, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { asArray } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface SponsorItem {
  _id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
  tier: 'title' | 'platinum' | 'gold' | 'silver' | 'partner';
  orderIndex: number;
  isActive: boolean;
}

export const SponsorsWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('sponsors', 'create');
  const canEdit = isSuperAdmin || hasPermission('sponsors', 'edit');
  const canDelete = isSuperAdmin || hasPermission('sponsors', 'delete');
  const canPublish = isSuperAdmin || hasPermission('sponsors', 'publish');

  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [tier, setTier] = useState<'title' | 'platinum' | 'gold' | 'silver' | 'partner'>('partner');
  const [orderIndex, setOrderIndex] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchSponsors = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/sponsors/admin/all');
      if (res.success && res.data) setSponsors(asArray(res.data));
    } catch (err: any) {
      setError(err.message || 'Failed to load sponsors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSponsors();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setLogoUrl('');
    setWebsiteUrl('');
    setTier('partner');
    setOrderIndex(sponsors.length);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (s: SponsorItem) => {
    setEditingId(s._id);
    setName(s.name);
    setLogoUrl(s.logoUrl);
    setWebsiteUrl(s.websiteUrl || '');
    setTier(s.tier);
    setOrderIndex(s.orderIndex || 0);
    setIsActive(s.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !logoUrl) {
      alert('Sponsor Name and Logo are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        logoUrl,
        websiteUrl: websiteUrl.trim(),
        tier,
        orderIndex: Number(orderIndex),
        isActive,
      };
      if (editingId) {
        await api.put(`/sponsors/${editingId}`, payload);
      } else {
        await api.post('/sponsors', payload);
      }
      setModalOpen(false);
      await fetchSponsors();
    } catch (err: any) {
      alert(err.message || 'Failed to save sponsor');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, sponsorName: string) => {
    if (!confirm(`Delete sponsor "${sponsorName}"?`)) return;
    try {
      await api.delete(`/sponsors/${id}`);
      await fetchSponsors();
    } catch (err: any) {
      alert(err.message || 'Failed to delete sponsor');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-700" />
            <span>Sponsors &amp; Partners</span>
          </h4>
          <p className="text-xs text-slate-500">
            Manage branch sponsor logos, website URLs, and sponsorship tiers.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Sponsor</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : sponsors.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No sponsors added yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sponsors.map((s) => (
            <div
              key={s._id}
              className="neu-card-sm rounded-2xl p-4 border border-white/70 flex flex-col justify-between gap-3 bg-[#e8edf5]"
            >
              <div className="flex items-center gap-3">
                <div className="w-16 h-12 rounded-xl neu-inset p-1.5 flex items-center justify-center shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.logoUrl} alt={s.name} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-ieee-blue">{s.tier}</span>
                  <h5 className="text-xs font-extrabold text-slate-900 truncate">{s.name}</h5>
                  {s.websiteUrl && (
                    <a
                      href={s.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-slate-500 hover:text-ieee-blue inline-flex items-center gap-1"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              </div>

              {(canEdit || canDelete) && (
                <div className="pt-2 border-t border-slate-300/40 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{s.isActive ? 'Active' : 'Hidden'}</span>
                  <div className="flex items-center gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="neu-btn px-2.5 py-1 rounded-lg font-bold text-slate-700 hover:text-ieee-blue inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(s._id, s.name)}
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
        title={editingId ? 'Edit Sponsor' : 'Add Sponsor'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <MediaUploadInput
            label="Sponsor Logo *"
            value={logoUrl}
            onChange={setLogoUrl}
            folder="sponsors"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Sponsor Name *
              </label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Tier
              </label>
              <select value={tier} onChange={(e) => setTier(e.target.value as any)} className={FIELD_INPUT_CLASS}>
                <option value="title">Title</option>
                <option value="platinum">Platinum</option>
                <option value="gold">Gold</option>
                <option value="silver">Silver</option>
                <option value="partner">Partner</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Website URL
              </label>
              <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Order Index
              </label>
              <input type="number" value={orderIndex} onChange={(e) => setOrderIndex(Number(e.target.value))} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          {canPublish && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded text-ieee-blue" />
              <span>Visible on public Sponsors page &amp; Home marquee</span>
            </label>
          )}

          <div className="pt-3 border-t border-slate-300/40 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50">
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Add Sponsor'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
