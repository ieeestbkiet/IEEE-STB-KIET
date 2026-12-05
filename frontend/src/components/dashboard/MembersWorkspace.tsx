'use client';

import React, { useEffect, useState } from 'react';
import { Users, Plus, Edit2, Trash2, Loader2, Save } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface MemberItem {
  _id: string;
  name: string;
  designation: string;
  tier: 'core_team' | 'regular_member';
  photoUrl: string;
  email?: string;
  department?: string;
  membershipId?: string;
  socialLinks?: { linkedin?: string; github?: string; email?: string };
  orderIndex: number;
  isActive: boolean;
}

export const MembersWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('members', 'create');
  const canEdit = isSuperAdmin || hasPermission('members', 'edit');
  const canDelete = isSuperAdmin || hasPermission('members', 'delete');

  const [members, setMembers] = useState<MemberItem[]>([]);
  const [activeTier, setActiveTier] = useState<'all' | 'core_team' | 'regular_member'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [tier, setTier] = useState<'core_team' | 'regular_member'>('regular_member');
  const [photoUrl, setPhotoUrl] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [membershipId, setMembershipId] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [orderIndex, setOrderIndex] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/members/admin');
      if (res.success && res.data) setMembers(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDesignation('');
    setTier(activeTier === 'core_team' ? 'core_team' : 'regular_member');
    setPhotoUrl('');
    setEmail('');
    setDepartment('ECE');
    setMembershipId('');
    setLinkedin('');
    setGithub('');
    setOrderIndex(members.length);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (m: MemberItem) => {
    setEditingId(m._id);
    setName(m.name);
    setDesignation(m.designation);
    setTier(m.tier === 'core_team' ? 'core_team' : 'regular_member');
    setPhotoUrl(m.photoUrl || '');
    setEmail(m.email || '');
    setDepartment(m.department || '');
    setMembershipId(m.membershipId || '');
    setLinkedin(m.socialLinks?.linkedin || '');
    setGithub(m.socialLinks?.github || '');
    setOrderIndex(m.orderIndex || 0);
    setIsActive(m.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !designation.trim()) {
      alert('Name and Designation are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        designation: designation.trim(),
        tier,
        photoUrl,
        email: email.trim(),
        department: department.trim(),
        membershipId: membershipId.trim(),
        socialLinks: {
          linkedin: linkedin.trim(),
          github: github.trim(),
          email: email.trim(),
        },
        orderIndex: Number(orderIndex),
        isActive,
      };
      if (editingId) {
        await api.put(`/members/${editingId}`, payload);
      } else {
        await api.post('/members', payload);
      }
      setModalOpen(false);
      await fetchMembers();
    } catch (err: any) {
      alert(err.message || 'Failed to save member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, memberName: string) => {
    if (!confirm(`Delete member "${memberName}"?`)) return;
    try {
      await api.delete(`/members/${id}`);
      await fetchMembers();
    } catch (err: any) {
      alert(err.message || 'Failed to delete member');
    }
  };

  const filtered = members.filter((m) => {
    const matchTier = activeTier === 'all' || m.tier === activeTier;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.designation.toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q);
    return matchTier && matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Members &amp; Core Team Directory</span>
          </h4>
          <p className="text-xs text-slate-500">
            Manage branch officers, student members, IEEE IDs, and photos.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'core_team', 'regular_member'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTier(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTier === t ? 'neu-inset text-ieee-blue' : 'neu-btn text-slate-600'
              }`}
            >
              {t === 'all' ? 'All' : t === 'core_team' ? 'Core Team' : 'Members'}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, role, email..."
          className={`${FIELD_INPUT_CLASS} max-w-xs`}
        />
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <div
              key={m._id}
              className="neu-card-sm rounded-2xl p-4 border border-white/70 flex items-center justify-between gap-3 bg-[#e8edf5]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl neu-inset overflow-hidden flex items-center justify-center shrink-0">
                  {m.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover object-top" />
                  ) : (
                    <span className="font-extrabold text-ieee-blue">{m.name.charAt(0)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{m.name}</p>
                  <p className="text-[11px] font-bold text-ieee-blue truncate">{m.designation}</p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {m.department || 'IEEE'} {m.membershipId ? `• #${m.membershipId}` : ''}
                  </p>
                </div>
              </div>

              {(canEdit || canDelete) && (
                <div className="flex items-center gap-1 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="neu-btn p-1.5 rounded-lg text-slate-700 hover:text-ieee-blue"
                      title="Edit member"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(m._id, m.name)}
                      className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Member' : 'Add Member'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <MediaUploadInput
            label="Portrait Photo"
            value={photoUrl}
            onChange={setPhotoUrl}
            folder="members"
            helperText="PNG cutout preferred for regular members"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Full Name *
              </label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Designation *
              </label>
              <input type="text" required value={designation} onChange={(e) => setDesignation(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Section Tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="core_team">Core Team</option>
                <option value="regular_member">Regular Member</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Department
              </label>
              <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                IEEE ID
              </label>
              <input type="text" value={membershipId} onChange={(e) => setMembershipId(e.target.value)} className={FIELD_INPUT_CLASS} />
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                LinkedIn URL
              </label>
              <input type="url" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                GitHub URL
              </label>
              <input type="url" value={github} onChange={(e) => setGithub(e.target.value)} className={FIELD_INPUT_CLASS} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded text-ieee-blue"
            />
            <span>Active member visible on Team page</span>
          </label>

          <div className="pt-3 border-t border-slate-300/40 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50">
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Add Member'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
