'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Megaphone,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Shield,
  Loader2,
  FileText,
  Clock,
  BadgeCheck,
  Check,
  Bell,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { EmptyState } from '../../components/EmptyState';
import { CardGlow } from '../../components/CardGlow';

const DEFAULT_ADMIN_PANEL_URL = 'https://ieee-stb-kiet-9wg1.vercel.app';
const LOCAL_ADMIN_PANEL_URL = 'http://localhost:3001';

const resolveAdminPanelUrl = (isLocalBrowser = false): string => {
  const envUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim().replace(/\/+$/, '');
  if (isLocalBrowser) {
    return envUrl || LOCAL_ADMIN_PANEL_URL;
  }
  return envUrl && !envUrl.includes('localhost') ? envUrl : DEFAULT_ADMIN_PANEL_URL;
};

export default function MemberDashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [adminPanelUrl, setAdminPanelUrl] = useState<string>(() => resolveAdminPanelUrl(false));

  useEffect(() => {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      setAdminPanelUrl(resolveAdminPanelUrl(true));
    }
  }, []);

  const [data, setData] = useState<{
    participations: any[];
    membershipRecord: any;
  }>({
    participations: [],
    membershipRecord: null,
  });
  const [messages, setMessages] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const loadInbox = async () => {
    try {
      const inboxRes = await api.get('/connect-team/inbox');
      if (inboxRes.success && inboxRes.data) {
        setMessages(inboxRes.data.messages || []);
        setUnreadCount(Number(inboxRes.data.unreadCount || 0));
      }
    } catch {
      // Ignore transient inbox fetch issues
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchMemberData = async () => {
      if (!user) return;
      setLoadingData(true);
      try {
        const [res, inboxRes] = await Promise.allSettled([
          api.get('/certificates/my'),
          api.get('/connect-team/inbox'),
        ]);
        if (res.status === 'fulfilled' && res.value?.success && res.value?.data) {
          setData({
            participations: res.value.data.participations || [],
            membershipRecord: res.value.data.membershipRecord || null,
          });
        }
        if (inboxRes.status === 'fulfilled' && inboxRes.value?.success && inboxRes.value?.data) {
          setMessages(inboxRes.value.data.messages || []);
          setUnreadCount(Number(inboxRes.value.data.unreadCount || 0));
        }
      } catch (err) {
        console.error('Failed to load member records:', err);
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      fetchMemberData();
    }
  }, [user]);

  const handleMarkRead = async (id: string) => {
    await api.post(`/connect-team/inbox/${id}/read`, {}).catch(() => {});
    await loadInbox();
  };

  const handleAcknowledge = async (id: string) => {
    await api.post(`/connect-team/inbox/${id}/acknowledge`, {}).catch(() => {});
    await loadInbox();
  };

  if (loading || !user) {
    return (
      <div className="flex h-[70vh] items-center justify-center bg-[#e8edf5]">
        <div className="p-6 rounded-2xl neu-card flex items-center gap-3">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
          <span className="text-sm font-semibold text-slate-700">Loading Member Profile...</span>
        </div>
      </div>
    );
  }

  const { participations, membershipRecord } = data;

  return (
    <div className="py-12 bg-[#e8edf5] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="relative neu-card rounded-3xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/60">
          <CardGlow />
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c4d0e0,inset_-3px_-3px_6px_#ffffff] text-ieee-blue font-extrabold text-2xl flex items-center justify-center">
              {(user.name || 'M').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-800">{user.name}</h1>
                <span className="neu-pill-active text-ieee-blue text-[10px] font-bold uppercase tracking-wider px-3 py-1">
                  Member Portal
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => logout()}
              className="neu-btn px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-red-600 transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Core Member Executive Switcher */}
        {user.isCoreMember && (
          <div className="relative neu-card rounded-3xl p-6 sm:p-7 border border-amber-300/40 flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-gradient-to-r from-amber-500/10 via-[#e8edf5] to-blue-500/10">
            <CardGlow />
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold text-xl shadow-[-3px_-3px_6px_#ffffff,3px_3px_6px_#c4d0e0] shrink-0">
                ★
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-800 neu-pill px-3 py-1">
                    Executive Core Team
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {user.designation || 'Lead Coordinator'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-800 mt-1">
                  You have administrative privileges for the IEEE Student Branch.
                </h3>
                <p className="text-xs text-slate-500">
                  Manage your branch domain, review submissions, and publish records from the dedicated admin dashboard.
                </p>
              </div>
            </div>

            <a
              href={adminPanelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neu-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-white shrink-0"
            >
              Open Lead Admin Panel <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* 1. MEMBERSHIP DETAILS */}
        <div className="neu-card-lg rounded-3xl p-8 bg-[#e8edf5] border border-white/80 relative">
          <CardGlow />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="neu-pill-active text-ieee-blue text-[10px] font-bold uppercase tracking-widest px-3 py-1">
                Branch Membership Record
              </span>
              <h2 className="text-2xl font-extrabold text-slate-800">
                {membershipRecord?.designation || 'IEEE Student Member'}
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                Department: {user.department || 'Electronics and Communication Engineering (ECE)'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-300/60">
              <div className="neu-inset rounded-2xl p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Membership ID
                </p>
                <p className="text-sm font-mono font-bold text-ieee-blue mt-1">
                  {membershipRecord?.membershipId || user.membershipId || 'IEEE-STB-ACTIVE'}
                </p>
              </div>

              <div className="neu-inset rounded-2xl p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Status
                </p>
                <div className="mt-1">
                  {membershipRecord?.status === 'active' || !membershipRecord ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active Member
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-amber-600">
                      {membershipRecord.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="neu-inset rounded-2xl p-4 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Validity Period
                </p>
                <p className="text-xs font-bold text-slate-700 mt-1">
                  {membershipRecord?.startDate
                    ? `${new Date(membershipRecord.startDate).toLocaleDateString()} — ${new Date(
                        membershipRecord.endDate
                      ).toLocaleDateString()}`
                    : 'Current Academic Term'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. TEAM ANNOUNCEMENTS & INBOX */}
        <div className="relative neu-card rounded-3xl p-8 border border-white/60 space-y-6">
          <CardGlow />
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-300/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl neu-card-sm flex items-center justify-center text-ieee-blue">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Team Announcements &amp; Inbox</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Direct updates and announcements from IEEE STB KIET leadership
                </p>
              </div>
            </div>
            {unreadCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-white bg-ieee-blue px-3 py-1 rounded-full shadow">
                <Bell className="w-3.5 h-3.5" />
                <span>{unreadCount} Unread</span>
              </span>
            )}
          </div>

          {loadingData ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No Announcements Yet"
              description="Messages from branch leadership regarding meetings, events, or member updates will appear here."
            />
          ) : (
            <div className="space-y-4">
              {messages.map((msg: any) => (
                <div
                  key={msg._id}
                  className={`relative rounded-2xl p-5 border transition ${
                    msg.isRead
                      ? 'neu-card-sm border-white/60'
                      : 'bg-[#edf4fc] border-blue-200 shadow-[4px_4px_12px_#c4d0e0,-4px_-4px_12px_#ffffff]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!msg.isRead && (
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-ieee-blue text-white">
                            New
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            msg.priority === 'urgent'
                              ? 'bg-red-100 text-red-700'
                              : msg.priority === 'important'
                              ? 'bg-amber-100 text-amber-800'
                              : 'neu-pill text-ieee-blue'
                          }`}
                        >
                          {msg.priority === 'normal' ? 'Announcement' : msg.priority}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-slate-800">{msg.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {msg.body}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium pt-1">
                        Sent by {msg.createdByName || 'Super Admin'}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      {!msg.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(msg._id)}
                          className="neu-btn px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-700 hover:text-ieee-blue transition"
                        >
                          Mark as Read
                        </button>
                      )}
                      {msg.isAcknowledged ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                          <Check className="w-3.5 h-3.5" />
                          Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(msg._id)}
                          className="neu-btn-primary px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white inline-flex items-center gap-1.5 transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Acknowledge</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. PARTICIPATIONS & ENGAGEMENTS */}
        <div className="relative neu-card rounded-3xl p-8 border border-white/60 space-y-6">
          <CardGlow />
          <div className="flex items-center gap-3 pb-4 border-b border-slate-300/40">
            <div className="w-10 h-10 rounded-xl neu-card-sm flex items-center justify-center text-ieee-blue">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Events Participated</h3>
              <p className="text-xs text-slate-500 font-medium">
                Record of technical workshops, seminars, and sessions you registered for
              </p>
            </div>
          </div>

          {loadingData ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
            </div>
          ) : participations.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No Participations Recorded"
              description="Register and participate in upcoming IEEE events to build your verified co-curricular record."
              actionHref="/events"
              actionLabel="Explore Upcoming Events"
            />
          ) : (
            <div className="space-y-3">
              {participations.map((part: any) => (
                <div
                  key={part._id}
                  className="neu-inset rounded-2xl p-4 flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">{part.eventId?.title}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Venue: {part.eventId?.venue} • {new Date(part.eventId?.eventDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold capitalize neu-pill text-ieee-blue px-3 py-1">
                    Role: {part.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
