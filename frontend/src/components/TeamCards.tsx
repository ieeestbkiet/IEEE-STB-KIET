'use client';

import React from 'react';
import { Linkedin, Github, Mail } from 'lucide-react';
import { CardGlow } from './CardGlow';

export const corePillarThemes = [
  {
    bg: 'bg-gradient-to-b from-[#002855] via-[#003875] to-[#001f3f]',
    deptTag: 'text-cyan-300',
  },
  {
    bg: 'bg-gradient-to-b from-[#00629b] via-[#0072ce] to-[#004f7c]',
    deptTag: 'text-blue-100',
  },
  {
    bg: 'bg-gradient-to-b from-[#0f4c81] via-[#005a9e] to-[#002e5b]',
    deptTag: 'text-cyan-200',
  },
  {
    bg: 'bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e]',
    deptTag: 'text-sky-100',
  },
];

export const blobShapes = [
  'rounded-[44%_56%_65%_35%/52%_42%_58%_48%]',
  'rounded-[56%_44%_40%_60%/45%_60%_40%_55%]',
  'rounded-[40%_60%_55%_45%/58%_38%_62%_42%]',
  'rounded-[52%_48%_68%_32%/38%_65%_35%_62%]',
];

export const blobGradients = [
  'from-[#00629b] to-[#00b5e2]',
  'from-[#002855] to-[#0072ce]',
  'from-[#0284c7] to-[#38bdf8]',
  'from-[#1e3a8a] to-[#2563eb]',
];

const getMemberSocials = (member: any) =>
  [
    {
      href: member.socialLinks?.linkedin,
      title: 'LinkedIn',
      hoverCore: 'hover:text-blue-700',
      hoverRegular: 'hover:text-blue-600',
      Icon: Linkedin,
    },
    {
      href: member.socialLinks?.github,
      title: 'GitHub',
      hoverCore: 'hover:text-slate-900',
      hoverRegular: 'hover:text-slate-900',
      Icon: Github,
    },
    {
      href: member.email ? `mailto:${member.email}` : undefined,
      title: member.email || 'Email',
      hoverCore: 'hover:text-ieee-blue',
      hoverRegular: 'hover:text-ieee-blue',
      Icon: Mail,
    },
  ].filter((item): item is {
    href: string;
    title: string;
    hoverCore: string;
    hoverRegular: string;
    Icon: typeof Linkedin;
  } => Boolean(item.href));

/**
 * Arched pillar portrait card for Executive Core Leads with interactive hover overlay.
 */
export const CoreLeadCard: React.FC<{ member: any; index: number }> = ({ member, index }) => {
  const theme = corePillarThemes[index % corePillarThemes.length];
  const socials = getMemberSocials(member);

  return (
    <div
      className="relative group flex flex-col justify-between rounded-t-[5.5rem] rounded-b-[2rem] shadow-[-10px_-10px_24px_#ffffff,10px_10px_24px_#c4d0e0] border-2 border-white/70 hover:translate-y-[-8px] transition-all duration-500"
      style={{ minHeight: '500px' }}
    >
      <CardGlow className="z-40" />
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
      <div className="absolute inset-0 w-full h-full overflow-hidden">
        {member.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photoUrl}
            alt={member.name}
            className="w-full h-full object-cover object-top filter brightness-105 contrast-105 group-hover:scale-110 transition-transform duration-700 ease-out"
          />
        ) : (
          <div className={`w-full h-full ${theme.bg} flex flex-col items-center justify-center text-white/50`}>
            <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-3xl font-black text-white/80 border border-white/20">
              {(member.name || 'M').charAt(0)}
            </div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-white/60 mt-2 font-semibold">
              IEEE Lead
            </span>
          </div>
        )}
      </div>

      {/* Subtle Bottom Card Identifier */}
      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent pt-24 pb-6 px-5 text-center transition-opacity duration-300 group-hover:opacity-0 pointer-events-none">
        {member.department && (
          <span className={`text-[10px] font-mono uppercase font-bold tracking-widest opacity-90 ${theme.deptTag}`}>
            {member.department}
          </span>
        )}
        <h3 className="text-xl font-black uppercase tracking-tight text-white leading-tight drop-shadow-md">
          {member.name}
        </h3>
        <p className="text-xs font-semibold text-white/85 uppercase tracking-wider mt-0.5">
          {member.designation}
        </p>
      </div>

      {/* Hover Overlay */}
      <div
        className={`absolute inset-0 z-30 ${theme.bg} bg-opacity-90 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-500 ease-out flex flex-col justify-center items-center p-6 text-center`}
      >
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_1px_1px,#ffffff_1px,transparent_0)] [background-size:16px_16px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center max-w-[90%] transform translate-y-3 group-hover:translate-y-0 transition-transform duration-500 ease-out">
          {member.department && (
            <span className={`text-[11px] font-mono uppercase font-bold tracking-widest mb-1.5 opacity-90 ${theme.deptTag}`}>
              {member.department}
            </span>
          )}

          <h3 className="text-2xl font-black uppercase tracking-tight text-white leading-tight drop-shadow-md">
            {member.name}
          </h3>

          <p className="text-xs font-bold text-cyan-200 mt-1 uppercase tracking-wider">
            {member.designation}
          </p>

          <div className="flex items-center justify-center gap-3 mt-6">
            {socials.map(({ href, title, hoverCore, Icon }) => (
              <a
                key={title}
                href={href}
                target={href.startsWith('mailto:') ? undefined : '_blank'}
                rel={href.startsWith('mailto:') ? undefined : 'noreferrer'}
                className={`w-10 h-10 rounded-full bg-white/15 hover:bg-white text-white ${hoverCore} backdrop-blur-md flex items-center justify-center transition shadow-md hover:scale-110`}
                title={title}
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

/**
 * Border-free cutout card over an organic fluid blob for Regular Members.
 */
export const RegularMemberCard: React.FC<{ member: any; index: number }> = ({ member, index }) => {
  const blobShape = blobShapes[index % blobShapes.length];
  const blobGradient = blobGradients[index % blobGradients.length];
  const socials = getMemberSocials(member);
  const photoUrl = String(member.photoUrl || '').trim();
  const isCutout = Boolean(photoUrl) && (photoUrl.includes('/cutouts/') || /\.png($|\?)/i.test(photoUrl));

  return (
    <div className="relative neu-card rounded-3xl p-6 border border-white/70 text-center flex flex-col items-center justify-between hover:shadow-[-10px_-10px_20px_#ffffff,10px_10px_20px_#c4d0e0] hover:translate-y-[-4px] transition-all duration-300 group">
      <CardGlow />
      <div className="w-full flex flex-col items-center">
        <div className="relative w-36 h-44 mb-4 flex items-end justify-center">
          <div
            className={`absolute inset-x-1.5 top-2 bottom-2 bg-gradient-to-br ${blobGradient} ${blobShape} transform transition-all duration-500 group-hover:scale-105 group-hover:rotate-3 shadow-md opacity-90`}
          />

          {photoUrl ? (
            isCutout ? (
              <div className="relative z-10 w-36 h-44 flex items-end justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt={member.name}
                  className="w-full h-full object-contain object-bottom filter contrast-105 group-hover:scale-105 transition-transform duration-500 drop-shadow-md"
                />
              </div>
            ) : (
              <div
                className={`relative z-10 w-32 h-40 mb-1 overflow-hidden ${blobShape} border-2 border-white/85 shadow-md bg-gradient-to-br ${blobGradient}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt={member.name}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            )
          ) : (
            <div className="relative z-10 w-36 h-44 text-white font-black flex items-center justify-center text-3xl pb-6">
              {(member.name || 'M').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <p className="text-[11px] font-bold uppercase tracking-wider text-ieee-blue">
          {member.designation || 'Student Member'}
        </p>

        <h4 className="text-base font-extrabold text-slate-800 tracking-tight mt-1 truncate w-full">
          {member.name}
        </h4>

        {member.department && (
          <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate w-full">
            {member.department}
          </p>
        )}
      </div>

      <div className="mt-5 pt-3 border-t border-slate-300/40 w-full flex items-center justify-center gap-2">
        {socials.map(({ href, title, hoverRegular, Icon }) => (
          <a
            key={title}
            href={href}
            target={href.startsWith('mailto:') ? undefined : '_blank'}
            rel={href.startsWith('mailto:') ? undefined : 'noreferrer'}
            className={`neu-btn p-1.5 rounded-xl text-slate-500 ${hoverRegular} transition`}
            title={title}
          >
            <Icon className="w-3.5 h-3.5" />
          </a>
        ))}
      </div>
    </div>
  );
};
