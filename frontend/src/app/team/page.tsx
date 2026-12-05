'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  Users,
  Award,
  ArrowRight,
  Search,
  Sparkles,
} from 'lucide-react';
import { fetcher } from '../../lib/api';
import { asArray } from '../../lib/format';
import { EmptyState } from '../../components/EmptyState';
import { CoreLeadCard, RegularMemberCard } from '../../components/TeamCards';
import { CardGlow } from '../../components/CardGlow';

export default function TeamPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const { data: membersRes, isLoading } = useSWR('/members', fetcher);

  const grouped = membersRes?.grouped || {
    core_team: [],
    regular_member: [],
  };

  const coreTeam = asArray(grouped.core_team);
  // Merge regular_member and any legacy content_member into regularMembers
  const regularMembers = [
    ...asArray(grouped.regular_member),
    ...asArray(grouped.content_member),
  ];

  const filteredCore = coreTeam.filter((m: any) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      m.name?.toLowerCase().includes(term) ||
      m.designation?.toLowerCase().includes(term) ||
      m.department?.toLowerCase().includes(term)
    );
  });

  const filteredRegular = regularMembers.filter((m: any) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      m.name?.toLowerCase().includes(term) ||
      m.designation?.toLowerCase().includes(term) ||
      m.department?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="py-16 bg-[#e8edf5] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full neu-pill text-xs font-bold uppercase tracking-widest text-ieee-blue">
            <Sparkles className="w-3.5 h-3.5 text-ieee-cyan" />
            <span>Student Leadership & Directory</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-800">
            Meet our <span className="bg-gradient-to-r from-ieee-blue via-ieee-cyan to-ieee-dark bg-clip-text text-transparent">Branch Team</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-2xl mx-auto">
            We believe in nurturing exceptional technical talent and cultivating a dynamic ecosystem where
            creativity, engineering innovation, and student leadership flourish.
          </p>

          {/* Neumorphic Search Bar */}
          <div className="pt-2 max-w-md mx-auto">
            <div className="relative neu-inset rounded-2xl">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search member by name, role, or department..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Institutional Dignitaries Banner Link */}
          <div className="relative neu-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 border border-white/70 text-left">
            <CardGlow />
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c4d0e0,inset_-2px_-2px_5px_#ffffff] text-ieee-blue flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Looking for our Institutional Dignitaries & Branch Counselor?
                </p>
                <p className="text-[11px] text-slate-500 font-medium">
                  College patrons and branch counselors (with words of wisdom) are prominently featured on the Home Page.
                </p>
              </div>
            </div>
            <Link
              href="/#dignitaries"
              className="neu-btn px-4 py-2.5 rounded-xl text-xs font-bold text-ieee-blue hover:text-ieee-dark transition shrink-0 flex items-center gap-1.5"
            >
              <span>View Dignitaries</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ============================================================ */}
        {/* 1. EXECUTIVE CORE LEADS SECTION (Arch Pillar Format - Image 1) */}
        {/* ============================================================ */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-300/50 pb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-ieee-blue neu-pill px-3 py-1 inline-block mb-2">
                Executive Council
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                Executive Core Leads
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Branch council officers, domain directors, and lead organizers
              </p>
            </div>
            <div className="text-xs font-bold text-slate-500">
              {filteredCore.length} {filteredCore.length === 1 ? 'Lead' : 'Leads'}
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center p-16">
              <div className="w-10 h-10 border-4 border-ieee-blue border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredCore.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No Core Leads Found"
              description="Student branch executive council details are being updated for this academic term."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-4">
              {filteredCore.map((member: any, index: number) => (
                <CoreLeadCard key={member._id} member={member} index={index} />
              ))}
            </div>
          )}
        </section>

        {/* ============================================================ */}
        {/* 2. REGULAR MEMBERS SECTION (Organic Fluid Blob Format - Image 2) */}
        {/* ============================================================ */}
        <section className="space-y-8 pt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-300/50 pb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-ieee-cyan neu-pill px-3 py-1 inline-block mb-2">
                Branch Directory
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                Our Members & Innovators
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Active student branch members, research associates, and technical contributors
              </p>
            </div>
            <div className="text-xs font-bold text-slate-500">
              {filteredRegular.length} {filteredRegular.length === 1 ? 'Member' : 'Members'}
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center p-12">
              <div className="w-8 h-8 border-4 border-ieee-blue border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredRegular.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No Regular Members Found"
              description="New student members joining in current induction drive will appear here."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-8">
              {filteredRegular.map((m: any, idx: number) => (
                <RegularMemberCard key={m._id} member={m} index={idx} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
