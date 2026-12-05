'use client';

import React from 'react';
import useSWR from 'swr';
import { DollarSign, ExternalLink } from 'lucide-react';
import { fetcher } from '../../lib/api';
import { asArray, safeExternalUrl } from '../../lib/format';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState } from '../../components/EmptyState';

export default function SponsorsPage() {
  const { data: spRes, isLoading } = useSWR('/sponsors', fetcher);
  const sponsors = asArray(spRes?.data);

  return (
    <div className="py-16 bg-[#e8edf5] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          badge="Our Supporters"
          title="Corporate Partners & Sponsors"
          subtitle="We extend our deepest gratitude to our corporate sponsors, platform partners, and hackathon patrons."
        />

        {isLoading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-ieee-blue border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sponsors.length === 0 ? (
          <EmptyState
            icon={DollarSign}
            title="Partnership Directory Updating"
            description="Our sponsorship and outreach team is finalizing industry collaborations. Partner logos will be shown here."
          />
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-14 gap-y-12 py-6">
            {sponsors.map((sp: any) => (
              <div
                key={sp._id}
                className="group flex flex-col items-center text-center gap-2.5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1"
              >
                {sp.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={sp.logoUrl}
                    alt={sp.name}
                    className="h-16 sm:h-20 w-auto max-w-[180px] object-contain opacity-90 grayscale-[20%] group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-sm"
                  />
                ) : (
                  <div className="h-16 w-28 rounded-2xl neu-inset flex items-center justify-center text-ieee-blue font-extrabold text-xs">
                    {sp.name}
                  </div>
                )}
                <h3 className="text-base font-bold tracking-tight text-slate-800 group-hover:text-ieee-blue transition-colors duration-300 mt-1">
                  {sp.name}
                </h3>
                {sp.tier && (
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-ieee-blue/80">
                    {sp.tier} Partner
                  </span>
                )}
                {sp.websiteUrl && (
                  <a
                    href={safeExternalUrl(sp.websiteUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-ieee-blue transition-colors"
                  >
                    <span>Visit Website</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
