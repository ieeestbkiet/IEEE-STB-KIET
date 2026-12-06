'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  Send,
  Mail,
  Users,
  CheckCircle2,
  Eye,
  Trash2,
  Loader2,
  AlertCircle,
  ShieldAlert,
  ExternalLink,
  Search,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

interface MemberOption {
  _id: string;
  name: string;
  designation: string;
  tier: string;
  email?: string;
  department?: string;
  membershipId?: string;
}

interface ReceiptItem {
  email: string;
  name: string;
  at: string;
}

interface TeamMessageItem {
  _id: string;
  title: string;
  body: string;
  audience: 'all_members' | 'core_members' | 'selected_members';
  priority: 'normal' | 'important' | 'urgent';
  recipientCount: number;
  createdByName: string;
  createdAt: string;
  readBy: ReceiptItem[];
  acknowledgedBy: ReceiptItem[];
}

interface EmailCampaignItem {
  _id: string;
  subject: string;
  audienceType: string;
  toAddresses: string[];
  senderEmail: string;
  deliveryMethod: 'smtp' | 'gmail_draft' | 'test_preview';
  status: string;
  createdAt: string;
}

type AudienceChoice = 'all_members' | 'core_members' | 'selected_members';
type PriorityChoice = 'normal' | 'important' | 'urgent';
type EmailAudienceChoice =
  | 'both_kiet_lists'
  | 'kietians'
  | 'students_kiet'
  | 'all_members'
  | 'core_members'
  | 'custom';

const AUDIENCE_LABELS: Record<AudienceChoice, string> = {
  all_members: 'All Members',
  core_members: 'Core Team Leads',
  selected_members: 'Selected Members',
};

const PRIORITY_STYLES: Record<PriorityChoice, string> = {
  normal: 'text-ieee-blue bg-blue-50 border-blue-200',
  important: 'text-amber-700 bg-amber-50 border-amber-200',
  urgent: 'text-red-700 bg-red-50 border-red-200',
};

export default function ConnectTeamPage() {
  const { isSuperAdmin, user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'in_app' | 'email_engine'>('in_app');

  // Data
  const [messages, setMessages] = useState<TeamMessageItem[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [campaigns, setCampaigns] = useState<EmailCampaignItem[]>([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [senderEmail, setSenderEmail] = useState('ieee_stb@kiet.edu');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Tab 1: In-App Composer
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [audience, setAudience] = useState<AudienceChoice>('all_members');
  const [priority, setPriority] = useState<PriorityChoice>('normal');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedReceiptsId, setExpandedReceiptsId] = useState<string | null>(null);

  // Tab 2: Email Engine Composer
  const [emailAudience, setEmailAudience] = useState<EmailAudienceChoice>('both_kiet_lists');
  const [customEmails, setCustomEmails] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [testEmailAddr, setTestEmailAddr] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [msgRes, emailRes] = await Promise.all([
        api.get('/connect-team/messages'),
        api.get('/connect-team/email/status'),
      ]);
      if (msgRes.success && msgRes.data) {
        setMessages(msgRes.data.messages || []);
        setMembers(msgRes.data.members || []);
      }
      if (emailRes.success && emailRes.data) {
        setSmtpConfigured(Boolean(emailRes.data.smtpConfigured));
        setSenderEmail(emailRes.data.senderEmail || 'ieee_stb@kiet.edu');
        setCampaigns(emailRes.data.campaigns || []);
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Failed to load Connect with Team workspace.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user && isSuperAdmin) {
      setTestEmailAddr(user.email || '');
      loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, isSuperAdmin]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.designation.toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const coreCount = useMemo(
    () => members.filter((m) => m.tier === 'core_team').length,
    [members]
  );

  const targetCount =
    audience === 'all_members'
      ? members.length
      : audience === 'core_members'
      ? coreCount
      : selectedIds.length;

  const isCampusBroadcast =
    emailAudience === 'both_kiet_lists' ||
    emailAudience === 'kietians' ||
    emailAudience === 'students_kiet';

  const resolvedEmailSummary = useMemo(() => {
    if (emailAudience === 'both_kiet_lists') return 'kietians@kiet.edu, students_kiet@kiet.edu';
    if (emailAudience === 'kietians') return 'kietians@kiet.edu';
    if (emailAudience === 'students_kiet') return 'students_kiet@kiet.edu';
    if (emailAudience === 'all_members') return `All ${members.length} registered branch members`;
    if (emailAudience === 'core_members') return `All ${coreCount} core team leads`;
    return customEmails.trim() || 'Enter one or more comma-separated email addresses';
  }, [emailAudience, members.length, coreCount, customEmails]);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const [alsoSendEmail, setAlsoSendEmail] = useState(true);
  const [pendingGmailUrl, setPendingGmailUrl] = useState<string | null>(null);

  const handleSendInApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setPendingGmailUrl(null);
    if (!msgTitle.trim() || !msgBody.trim()) {
      setFeedback({ type: 'err', text: 'Please enter both message title and content.' });
      return;
    }
    if (audience === 'selected_members' && selectedIds.length === 0) {
      setFeedback({ type: 'err', text: 'Please select at least one recipient member.' });
      return;
    }

    setSendingMsg(true);
    try {
      const res: any = await api.post('/connect-team/messages', {
        title: msgTitle.trim(),
        body: msgBody.trim(),
        audience,
        priority,
        memberIds: audience === 'selected_members' ? selectedIds : undefined,
        sendEmail: alsoSendEmail,
      });
      setMsgTitle('');
      setMsgBody('');
      setSelectedIds([]);

      const emailStatus = res?.emailStatus;
      if (alsoSendEmail && emailStatus?.sentViaSmtp) {
        setFeedback({
          type: 'ok',
          text: `In-app announcement sent to ${targetCount} recipient(s) & email delivered to ${emailStatus.recipientEmailCount} email address(es).`,
        });
      } else if (alsoSendEmail && emailStatus?.gmailComposeUrl) {
        setPendingGmailUrl(emailStatus.gmailComposeUrl);
        window.open(emailStatus.gmailComposeUrl, '_blank', 'noopener,noreferrer');
        setFeedback({
          type: 'ok',
          text: `In-app announcement sent to ${targetCount} recipient(s). Prefilled Gmail composer opened for ${emailStatus.recipientEmailCount} email(s) (or use the link below if popups are blocked).`,
        });
      } else {
        setFeedback({ type: 'ok', text: `In-app announcement sent to ${targetCount} recipient(s).` });
      }

      await loadAll(true);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Failed to send in-app message.' });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleDeleteMsg = async (id: string) => {
    if (deletingId) return;
    if (!confirm('Remove this announcement from member inboxes?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/connect-team/messages/${id}`);
      setMessages((prev) => prev.filter((item) => item._id !== id));
      await loadAll(true);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Failed to delete message.' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleTestEmail = async () => {
    setFeedback(null);
    if (!emailSubject.trim() || !emailBody.trim()) {
      setFeedback({ type: 'err', text: 'Enter email subject and body before sending a test preview.' });
      return;
    }
    setSendingEmail(true);
    try {
      const res = await api.post('/connect-team/email/send', {
        mode: 'test_email',
        testRecipientEmail: testEmailAddr.trim(),
        subject: emailSubject.trim(),
        body: emailBody.trim(),
        ctaLabel,
        ctaUrl,
      });
      if (res.data?.gmailComposeUrl && !res.smtpConfigured) {
        setPendingGmailUrl(res.data.gmailComposeUrl);
        window.open(res.data.gmailComposeUrl, '_blank', 'noopener,noreferrer');
      }
      setFeedback({ type: 'ok', text: res.message || 'Test preview handled safely.' });
      await loadAll(true);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Test preview failed.' });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleOpenGmail = async () => {
    setFeedback(null);
    if (!emailSubject.trim() || !emailBody.trim()) {
      setFeedback({ type: 'err', text: 'Enter email subject and body first.' });
      return;
    }
    setSendingEmail(true);
    try {
      const res = await api.post('/connect-team/email/send', {
        mode: 'record_gmail_draft',
        audienceType: emailAudience,
        customEmails,
        subject: emailSubject.trim(),
        body: emailBody.trim(),
        ctaLabel,
        ctaUrl,
      });
      if (res.data?.gmailComposeUrl) {
        setPendingGmailUrl(res.data.gmailComposeUrl);
        window.open(res.data.gmailComposeUrl, '_blank', 'noopener,noreferrer');
      }
      setFeedback({
        type: 'ok',
        text: `Opened Gmail composer prefilled for ${resolvedEmailSummary}. Send directly when signed into ${senderEmail}.`,
      });
      await loadAll(true);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Could not build Gmail draft.' });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleLiveBroadcast = async () => {
    setFeedback(null);
    setSendingEmail(true);
    try {
      const res = await api.post('/connect-team/email/send', {
        mode: 'live_broadcast',
        audienceType: emailAudience,
        customEmails,
        subject: emailSubject.trim(),
        body: emailBody.trim(),
        ctaLabel,
        ctaUrl,
        confirmCampusBroadcast: true,
      });
      setConfirmModalOpen(false);
      setConfirmChecked(false);
      setFeedback({ type: 'ok', text: res.message || 'Email broadcast dispatched.' });
      await loadAll(true);
    } catch (err: any) {
      setConfirmModalOpen(false);
      setFeedback({
        type: 'err',
        text: err.message || 'Direct SMTP broadcast unavailable; use Open in Gmail instead.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  if (!authLoading && !isSuperAdmin) {
    return (
      <AdminLayout>
        <div className="neu-card-lg rounded-3xl p-10 text-center max-w-lg mx-auto my-12 border border-white/80 space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-extrabold text-slate-800">Super Admin Only</h2>
          <p className="text-xs text-slate-600">
            Connect with Team broadcasts and the KIET Student Email Engine are restricted strictly to the Super Administrator.
          </p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2.5">
              <Megaphone className="w-6 h-6 text-ieee-blue" />
              Connect with Team & KIET Email Engine
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Broadcast in-app notices to members & core leads or compose official KIET campus emails from {senderEmail}.
            </p>
          </div>

          <div className="neu-inset p-1.5 rounded-2xl inline-flex gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('in_app')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'in_app'
                  ? 'neu-pill-active text-ieee-blue shadow-[inset_2px_2px_5px_#c4d0e0,inset_-2px_-2px_5px_#ffffff]'
                  : 'text-slate-600 hover:text-ieee-blue'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team Announcements</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('email_engine')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'email_engine'
                  ? 'neu-pill-active text-ieee-blue shadow-[inset_2px_2px_5px_#c4d0e0,inset_-2px_-2px_5px_#ffffff]'
                  : 'text-slate-600 hover:text-ieee-blue'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>KIET Email Engine</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-16">
            <Loader2 className="w-8 h-8 animate-spin text-ieee-blue" />
          </div>
        ) : activeTab === 'in_app' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* In-App Composer */}
            <form
              onSubmit={handleSendInApp}
              className="lg:col-span-6 neu-card-lg rounded-3xl p-6 border border-white/80 space-y-5 bg-[#e8edf5]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-ieee-blue" />
                  New In-App Announcement
                </h2>
                <span className="neu-pill px-3 py-1 text-[11px] font-bold text-ieee-blue">
                  Will notify {targetCount} member{targetCount === 1 ? '' : 's'}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Target Audience
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['all_members', 'core_members', 'selected_members'] as AudienceChoice[]).map(
                    (choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setAudience(choice)}
                        className={`py-2.5 px-3 rounded-xl text-[11px] font-bold transition ${
                          audience === choice
                            ? 'neu-btn-primary text-white shadow'
                            : 'neu-btn text-slate-600 hover:text-ieee-blue'
                        }`}
                      >
                        {AUDIENCE_LABELS[choice]}
                      </button>
                    )
                  )}
                </div>
              </div>

              {audience === 'selected_members' && (
                <div className="neu-inset rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Search member or lead..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/70 border border-white text-xs text-slate-800 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds(
                            members.filter((m) => m.tier === 'core_team').map((m) => m._id)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/80 font-bold text-ieee-blue hover:bg-white"
                      >
                        Core Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds(members.map((m) => m._id))}
                        className="px-2.5 py-1 rounded-lg bg-white/80 font-bold text-slate-700 hover:bg-white"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-2.5 py-1 rounded-lg bg-white/80 font-bold text-red-600 hover:bg-white"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                    {filteredMembers.map((m) => {
                      const checked = selectedIds.includes(m._id);
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => toggleMember(m._id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition ${
                            checked
                              ? 'bg-blue-50 border border-blue-200 text-slate-900'
                              : 'bg-white/60 hover:bg-white text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold truncate">
                              {m.name}{' '}
                              {m.tier === 'core_team' && (
                                <span className="text-[10px] text-amber-700 font-extrabold">
                                  ★ Core
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {m.designation} • {m.email || 'No email'}
                            </p>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                              checked ? 'bg-ieee-blue text-white' : 'border border-slate-300 bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Priority Level
                </label>
                <div className="flex gap-2">
                  {(['normal', 'important', 'urgent'] as PriorityChoice[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border transition ${
                        priority === p
                          ? PRIORITY_STYLES[p]
                          : 'bg-white/60 text-slate-600 border-white/80'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  value={msgTitle}
                  onChange={(e) => setMsgTitle(e.target.value)}
                  placeholder="e.g. Mandatory Core Team Sync Tomorrow at 4 PM"
                  required
                  className="w-full px-4 py-2.5 rounded-2xl neu-inset text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Message Content *
                </label>
                <textarea
                  rows={4}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write your clear announcement or instructions for the team..."
                  required
                  className="w-full px-4 py-3 rounded-2xl neu-inset text-xs text-slate-800 placeholder-slate-400 focus:outline-none resize-y"
                />
              </div>

              <label className="flex items-start gap-3 p-3 rounded-2xl neu-inset cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={alsoSendEmail}
                  onChange={(e) => setAlsoSendEmail(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#00629b] cursor-pointer"
                />
                <div className="min-w-0">
                  <span className="block text-xs font-extrabold text-slate-800">
                    Also send announcement email to recipients ({targetCount})
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                    Dispatches email directly alongside the in-app alert (or opens a prefilled Gmail composer if SMTP is inactive).
                  </span>
                </div>
              </label>

              {pendingGmailUrl && (
                <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-emerald-800">
                    Gmail draft prepared for recipients.
                  </span>
                  <a
                    href={pendingGmailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap transition"
                  >
                    Open Gmail Draft
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={sendingMsg}
                className="w-full neu-btn-primary py-3 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {sendingMsg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>
                  {alsoSendEmail
                    ? `Publish Announcement & Email (${targetCount})`
                    : `Publish In-App Message (${targetCount})`}
                </span>
              </button>
            </form>

            {/* Sent Announcements & Read Receipts */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                Sent Messages & Read Receipts ({messages.length})
              </h2>

              {messages.length === 0 ? (
                <div className="neu-card rounded-3xl p-8 text-center text-xs text-slate-500 border border-white/60">
                  No in-app announcements dispatched yet.
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m._id}
                    className="neu-card rounded-3xl p-5 border border-white/60 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[m.priority]}`}
                          >
                            {m.priority}
                          </span>
                          <span className="text-[10px] font-bold text-slate-600 neu-pill px-2.5 py-0.5">
                            {AUDIENCE_LABELS[m.audience]} ({m.recipientCount})
                          </span>
                          {(m as any).emailDeliveryMethod === 'smtp' && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              Email Sent
                            </span>
                          )}
                          {(m as any).emailDeliveryMethod === 'gmail_draft' && (
                            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                              Gmail Drafted
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {new Date(m.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-800">{m.title}</h3>
                      </div>

                      <button
                        type="button"
                        disabled={deletingId === m._id}
                        onClick={() => handleDeleteMsg(m._id)}
                        className="neu-btn p-2 rounded-xl text-slate-400 hover:text-red-600 transition shrink-0 disabled:opacity-40"
                        title="Delete message"
                      >
                        {deletingId === m._id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {m.body}
                    </p>

                    <div className="pt-2 border-t border-slate-300/40 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-3 text-slate-600 font-semibold">
                        <span>
                          Read: <strong className="text-ieee-blue">{m.readBy?.length || 0}</strong> /{' '}
                          {m.recipientCount}
                        </span>
                        <span>
                          Acknowledged:{' '}
                          <strong className="text-emerald-700">
                            {m.acknowledgedBy?.length || 0}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReceiptsId((prev) => (prev === m._id ? null : m._id))
                        }
                        className="text-ieee-blue font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>{expandedReceiptsId === m._id ? 'Hide Receipts' : 'View Receipts'}</span>
                      </button>
                    </div>

                    {expandedReceiptsId === m._id && (
                      <div className="neu-inset rounded-2xl p-3 text-[11px] space-y-2">
                        <p className="font-bold text-slate-700">
                          Acknowledged ({m.acknowledgedBy?.length || 0}):
                        </p>
                        {m.acknowledgedBy?.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {m.acknowledgedBy.map((a) => (
                              <span
                                key={a.email}
                                className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium"
                              >
                                {a.name || a.email}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400">No acknowledgements yet.</p>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: KIET EMAIL ENGINE */
          <div className="space-y-6">
            <div className="neu-card rounded-2xl p-4 border border-white/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <div className="w-9 h-9 rounded-xl neu-inset text-ieee-blue flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-slate-800">Sender Identity: {senderEmail}</p>
                  <p className="text-[11px] text-slate-500">
                    {smtpConfigured
                      ? 'SMTP connected directly to backend server for one-click dispatch.'
                      : 'SMTP App Password not configured yet on Render — Open in Gmail Composer works immediately as zero-config fallback.'}
                  </p>
                </div>
              </div>
              <span
                className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                  smtpConfigured
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {smtpConfigured ? 'SMTP Live' : 'Gmail Fallback Active'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Email Form */}
              <div className="lg:col-span-7 neu-card-lg rounded-3xl p-6 border border-white/80 space-y-5 bg-[#e8edf5]">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Recipient Audience
                  </label>
                  <select
                    value={emailAudience}
                    onChange={(e) => setEmailAudience(e.target.value as EmailAudienceChoice)}
                    className="w-full px-4 py-2.5 rounded-2xl neu-inset text-xs font-bold text-slate-800 focus:outline-none"
                  >
                    <option value="both_kiet_lists">
                      All KIET Students — kietians@kiet.edu &amp; students_kiet@kiet.edu
                    </option>
                    <option value="kietians">KIET Campus List — kietians@kiet.edu</option>
                    <option value="students_kiet">KIET Students List — students_kiet@kiet.edu</option>
                    <option value="all_members">All IEEE STB Members ({members.length})</option>
                    <option value="core_members">Core Team Leads ({coreCount})</option>
                    <option value="custom">Custom Recipient Emails</option>
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                    Target: <span className="text-ieee-blue font-bold">{resolvedEmailSummary}</span>
                  </p>
                </div>

                {isCampusBroadcast && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2.5 font-medium">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Campus Broadcast Guard Active:</strong> Mailing{' '}
                      <code>kietians@kiet.edu</code> / <code>students_kiet@kiet.edu</code> reaches
                      all students at KIET when sent from <code>{senderEmail}</code>. Always verify
                      with Preview or Test Email first.
                    </span>
                  </div>
                )}

                {emailAudience === 'custom' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Custom Emails (comma or newline separated)
                    </label>
                    <textarea
                      rows={2}
                      value={customEmails}
                      onChange={(e) => setCustomEmails(e.target.value)}
                      placeholder="student1@kiet.edu, student2@kiet.edu"
                      className="w-full px-4 py-2 rounded-2xl neu-inset text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Email Subject *
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="e.g. Invitation: IEEE Flagship Hackathon & Workshop 2026"
                    className="w-full px-4 py-2.5 rounded-2xl neu-inset text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Email Body *
                  </label>
                  <textarea
                    rows={6}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Dear KIETians,&#10;&#10;IEEE Student Branch KIET is excited to invite you..."
                    className="w-full px-4 py-3 rounded-2xl neu-inset text-xs text-slate-800 focus:outline-none resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Optional CTA Button Text
                    </label>
                    <input
                      type="text"
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="Register / View Events"
                      className="w-full px-3.5 py-2 rounded-xl neu-inset text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Optional CTA URL (https://...)
                    </label>
                    <input
                      type="url"
                      value={ctaUrl}
                      onChange={(e) => setCtaUrl(e.target.value)}
                      placeholder="https://ieee-stb-kiet-eight.vercel.app/events"
                      className="w-full px-3.5 py-2 rounded-xl neu-inset text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Safe Test Preview Strip */}
                <div className="neu-inset rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="email"
                    value={testEmailAddr}
                    onChange={(e) => setTestEmailAddr(e.target.value)}
                    placeholder="Personal test email (campus lists blocked here)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white/80 border border-white text-xs text-slate-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleTestEmail}
                    disabled={sendingEmail}
                    className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-ieee-blue shrink-0 transition"
                  >
                    Send Test Preview
                  </button>
                </div>

                {pendingGmailUrl && (
                  <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-800">
                      Gmail composer draft ready.
                    </span>
                    <a
                      href={pendingGmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap transition"
                    >
                      Open Gmail Draft
                    </a>
                  </div>
                )}

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenGmail}
                    disabled={sendingEmail}
                    className="neu-btn px-5 py-2.5 rounded-xl text-xs font-bold text-ieee-blue inline-flex items-center gap-2 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open in Gmail ({senderEmail})</span>
                  </button>

                  {smtpConfigured && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!emailSubject.trim() || !emailBody.trim()) {
                          setFeedback({ type: 'err', text: 'Enter Subject and Body before sending.' });
                          return;
                        }
                        setConfirmChecked(false);
                        setConfirmModalOpen(true);
                      }}
                      disabled={sendingEmail}
                      className="neu-btn-primary px-6 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-2 transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Live via SMTP</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Live Branded Email Preview */}
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  Live Branded Email Preview
                </h2>
                <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-md">
                  <div className="bg-gradient-to-r from-[#00629b] to-[#0072ce] p-5 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                      IEEE Student Branch (STB11398) · KIET Deemed to be University
                    </p>
                    <h3 className="text-base font-extrabold mt-1">
                      {emailSubject.trim() || 'Your Email Subject Will Appear Here'}
                    </h3>
                  </div>
                  <div className="p-5 text-xs text-slate-700 leading-relaxed whitespace-pre-line min-h-[180px]">
                    {emailBody.trim() ||
                      'Start typing your official announcement on the left to inspect the exact formatted preview.'}
                    {ctaUrl.trim() && (
                      <div className="mt-4">
                        <span className="inline-block px-4 py-2 rounded-lg bg-[#00629b] text-white font-bold text-[11px]">
                          {ctaLabel.trim() || 'Learn More'} →
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                    <p className="font-bold text-ieee-blue">IEEE Student Branch KIET</p>
                    <p>From: {senderEmail}</p>
                  </div>
                </div>

                {/* Recent Campaigns Log */}
                <div className="neu-card rounded-3xl p-5 border border-white/60 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Recent Email Activity ({campaigns.length})
                  </h3>
                  {campaigns.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No email drafts or sends logged yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {campaigns.map((c) => (
                        <div
                          key={c._id}
                          className="neu-inset rounded-xl p-2.5 text-[11px] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{c.subject}</p>
                            <p className="text-[10px] text-slate-500 truncate">
                              To: {c.toAddresses.join(', ')}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white text-ieee-blue shrink-0">
                            {c.status.replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal for Live Campus SMTP Broadcast */}
        {confirmModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3 text-amber-700">
                <ShieldAlert className="w-6 h-6 shrink-0" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Confirm Live Email Dispatch
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                You are about to send an official email from <strong>{senderEmail}</strong> to:
              </p>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 break-words">
                {resolvedEmailSummary}
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmChecked}
                  onChange={(e) => setConfirmChecked(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>I confirm the subject, body, and recipient list are verified for live sending.</span>
              </label>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!confirmChecked || sendingEmail}
                  onClick={handleLiveBroadcast}
                  className="px-5 py-2 rounded-xl bg-ieee-blue text-white text-xs font-bold disabled:opacity-50"
                >
                  {sendingEmail ? 'Sending...' : 'Confirm & Send'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
