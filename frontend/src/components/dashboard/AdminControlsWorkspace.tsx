'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Send, Megaphone, Trash2, Loader2, Save, Sliders } from 'lucide-react';
import { api } from '../../lib/api';
import { RoleData } from '../../context/AuthContext';
import { ErrorNotice, FIELD_INPUT_CLASS } from './DashboardShared';

interface SubAdminRow {
  _id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  roleId?: RoleData;
}

interface SectionRow {
  _id: string;
  sectionKey: string;
  title: string;
  subtitle: string;
  isVisible: boolean;
}

export const AdminControlsWorkspace: React.FC = () => {
  const [subTab, setSubTab] = useState<'roles' | 'announce' | 'sections'>('roles');
  const [subadmins, setSubadmins] = useState<SubAdminRow[]>([]);
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Composer state
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [audience, setAudience] = useState<'all_members' | 'core_members'>('all_members');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [alsoSendEmail, setAlsoSendEmail] = useState(true);
  const [noticeFeedback, setNoticeFeedback] = useState<{ text: string; gmailUrl?: string } | null>(null);
  const [sending, setSending] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [adminsRes, rolesRes, msgRes, secRes] = await Promise.all([
        api.get('/auth/subadmins'),
        api.get('/roles'),
        api.get('/connect-team/messages'),
        api.get('/sections'),
      ]);
      if (adminsRes.success && adminsRes.data) setSubadmins(adminsRes.data);
      if (rolesRes.success && rolesRes.data) setRoles(rolesRes.data);
      if (msgRes.success && msgRes.data) setMessages(msgRes.data.messages || []);
      if (secRes.success && secRes.data) {
        setSections(secRes.data.filter((s: SectionRow) => s.sectionKey !== 'developers_corner'));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load administrative controls');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignRole = async (userId: string, roleId: string) => {
    try {
      await api.put(`/auth/subadmins/${userId}`, { roleId });
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update sub-admin role');
    }
  };

  const handleToggleSection = async (sec: SectionRow) => {
    try {
      await api.put(`/sections/${sec._id}`, { isVisible: !sec.isVisible });
      setSections((prev) =>
        prev.map((s) => (s._id === sec._id ? { ...s, isVisible: !s.isVisible } : s))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to update section');
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTitle.trim() || !msgBody.trim()) return;
    setSending(true);
    setNoticeFeedback(null);
    try {
      const res: any = await api.post('/connect-team/messages', {
        title: msgTitle.trim(),
        body: msgBody.trim(),
        audience,
        priority,
        sendEmail: alsoSendEmail,
      });
      setMsgTitle('');
      setMsgBody('');

      const emailStatus = res?.emailStatus;
      if (alsoSendEmail && emailStatus?.sentViaSmtp) {
        setNoticeFeedback({
          text: `In-app notice published & email delivered to ${emailStatus.recipientEmailCount} recipient(s).`,
        });
      } else if (alsoSendEmail && emailStatus?.gmailComposeUrl) {
        window.open(emailStatus.gmailComposeUrl, '_blank', 'noopener,noreferrer');
        setNoticeFeedback({
          text: emailStatus.error
            ? `In-app notice published; SMTP failed (${emailStatus.error}) — Gmail draft prepared.`
            : `In-app notice published & Gmail compose prepared for ${emailStatus.recipientEmailCount} recipient(s).`,
          gmailUrl: emailStatus.gmailComposeUrl,
        });
      } else if (alsoSendEmail && emailStatus?.recipientEmailCount === 0) {
        setNoticeFeedback({
          text: 'In-app team notice published (no recipient email addresses found).',
        });
      } else {
        setNoticeFeedback({ text: 'In-app team notice published.' });
      }

      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to send announcement');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMsg = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/connect-team/messages/${id}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete announcement');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('roles')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            subTab === 'roles' ? 'neu-inset text-ieee-blue' : 'neu-btn text-slate-600'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Core Lead Roles</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('announce')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            subTab === 'announce' ? 'neu-inset text-ieee-blue' : 'neu-btn text-slate-600'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Send Team Notice</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('sections')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            subTab === 'sections' ? 'neu-inset text-ieee-blue' : 'neu-btn text-slate-600'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Home Sections</span>
        </button>
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : subTab === 'roles' ? (
        <div className="space-y-3">
          {subadmins.map((u) => (
            <div
              key={u._id}
              className="neu-card-sm rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#e8edf5]"
            >
              <div>
                <p className="text-xs font-extrabold text-slate-900">{u.name}</p>
                <p className="text-[11px] text-slate-500">{u.email}</p>
              </div>
              {u.isSuperAdmin ? (
                <span className="px-3 py-1 rounded-xl neu-pill text-[11px] font-bold text-amber-700">
                  Super Admin
                </span>
              ) : (
                <select
                  value={u.roleId?._id || ''}
                  onChange={(e) => handleAssignRole(u._id, e.target.value)}
                  className={`${FIELD_INPUT_CLASS} max-w-xs`}
                >
                  <option value="" disabled>
                    Select Role...
                  </option>
                  {roles
                    .filter((r) => r.name !== 'Super Admin')
                    .map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              )}
            </div>
          ))}
        </div>
      ) : subTab === 'announce' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSendAnnouncement} className="neu-inset rounded-2xl p-4 space-y-3">
            <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Broadcast In-App Announcement
            </h5>
            <input
              type="text"
              required
              value={msgTitle}
              onChange={(e) => setMsgTitle(e.target.value)}
              placeholder="Notice title"
              className={FIELD_INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={audience} onChange={(e) => setAudience(e.target.value as any)} className={FIELD_INPUT_CLASS}>
                <option value="all_members">All Members</option>
                <option value="core_members">Core Team Only</option>
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className={FIELD_INPUT_CLASS}>
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Write announcement details..."
              className={FIELD_INPUT_CLASS}
            />
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl neu-card-sm bg-[#e8edf5] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alsoSendEmail}
                onChange={(e) => setAlsoSendEmail(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#00629b] cursor-pointer"
              />
              <span className="text-[11px] font-bold text-slate-700 leading-snug">
                Also send email to team recipients simultaneously
              </span>
            </label>
            {noticeFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-emerald-800">{noticeFeedback.text}</span>
                {noticeFeedback.gmailUrl && (
                  <a
                    href={noticeFeedback.gmailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold whitespace-nowrap"
                  >
                    Open Gmail Draft
                  </a>
                )}
              </div>
            )}
            <button
              type="submit"
              disabled={sending}
              className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : alsoSendEmail ? 'Publish & Email Notice' : 'Publish Notice'}</span>
            </button>
          </form>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div key={m._id} className="neu-card-sm rounded-2xl p-3.5 flex items-start justify-between gap-2 bg-[#e8edf5]">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">{m.title}</p>
                  <p className="text-[11px] text-slate-600 line-clamp-2">{m.body}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {m.audience} • Ack: {m.acknowledgedBy?.length || 0} / {m.recipientCount || 0}
                    {m.emailDeliveryMethod === 'smtp'
                      ? ' • Email Sent'
                      : m.emailDeliveryMethod === 'gmail_draft'
                      ? ' • Gmail Drafted'
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMsg(m._id)}
                  className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sections.map((s) => (
            <div
              key={s._id}
              className="neu-card-sm rounded-2xl p-4 flex items-center justify-between gap-2 bg-[#e8edf5]"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">{s.title}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">{s.sectionKey}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleSection(s)}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 ${
                  s.isVisible ? 'neu-pill text-emerald-700' : 'neu-inset text-slate-500'
                }`}
              >
                <Save className="w-3 h-3" />
                <span>{s.isVisible ? 'Visible' : 'Hidden'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
