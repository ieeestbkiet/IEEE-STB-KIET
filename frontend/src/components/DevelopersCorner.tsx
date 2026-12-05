'use client';

import React, { useEffect, useState } from 'react';
import { Code2, Github, Linkedin, Globe, X } from 'lucide-react';
import { safeExternalUrl } from '../lib/format';
import { CardGlow } from './CardGlow';

export interface DevProfile {
  _id: string;
  name: string;
  role: string;
  photoUrl?: string;
  story?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
}

/**
 * Immutable canonical developer credit shown in the site footer; cannot be edited or removed from Admin.
 */
export const LOCKED_DEVELOPER_PROFILES: DevProfile[] = [
  {
    _id: '6aea3004a2897c779c80f9aa',
    name: 'Ankit Singh Tomar',
    role: 'Full-Stack Developer',
    photoUrl:
      'https://res.cloudinary.com/v1ap4ymi/image/upload/v1793732302/ieee-stb/developers/lnnq5shlgwsb9gzwx54e.png',
    story:
      'Most college websites go stale the day the developer graduates. I wanted this one to outlive me.So built it in such a way that even I will no-loger part of the branch yet my juniors can manage and keep running the Branch. Because great branches deserve great tools.',
    githubUrl: 'https://github.com/TomHacker69',
    linkedinUrl: 'https://www.linkedin.com/in/-ankitomar/',
    portfolioUrl: '',
  },
];

interface DevelopersCornerCardProps {
  profiles: DevProfile[];
  title?: string;
}

const getSocialLinks = (dev: DevProfile) =>
  [
    {
      href: dev.githubUrl ? safeExternalUrl(dev.githubUrl) : '',
      label: 'GitHub',
      hoverClass: 'hover:text-slate-900',
      Icon: Github,
    },
    {
      href: dev.linkedinUrl ? safeExternalUrl(dev.linkedinUrl) : '',
      label: 'LinkedIn',
      hoverClass: 'hover:text-ieee-blue',
      Icon: Linkedin,
    },
    {
      href: dev.portfolioUrl ? safeExternalUrl(dev.portfolioUrl) : '',
      label: 'Website',
      hoverClass: 'hover:text-ieee-cyan',
      Icon: Globe,
    },
  ].filter(
    (item): item is { href: string; label: string; hoverClass: string; Icon: typeof Github } =>
      Boolean(item.href && item.href !== '#')
  );

const DevAvatar: React.FC<{
  dev: DevProfile;
  size?: 'sm' | 'md' | 'lg';
}> = ({ dev, size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [dev.photoUrl]);

  const sizes = {
    sm: { box: 'w-9 h-9 rounded-xl', inner: 'rounded-lg', pad: 'p-0.5', text: 'text-xs' },
    md: { box: 'w-12 h-12 rounded-2xl', inner: 'rounded-xl', pad: 'p-1', text: 'text-base' },
    lg: { box: 'w-14 h-14 rounded-2xl', inner: 'rounded-xl', pad: 'p-1', text: 'text-xl' },
  }[size];

  if (dev.photoUrl && !imgError) {
    return (
      <div
        className={`${sizes.box} overflow-hidden bg-[#e8edf5] ${sizes.pad} shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] shrink-0 border border-white/80`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={dev.photoUrl}
          alt={dev.name}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover ${sizes.inner}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizes.box} bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] text-ieee-blue font-bold flex items-center justify-center shrink-0 ${sizes.text} border border-white/80`}
    >
      {dev.name.charAt(0)}
    </div>
  );
};

/**
 * Renders the Developers Corner credit card inside the site footer grid.
 */
export const DevelopersCornerCard: React.FC<DevelopersCornerCardProps> = ({
  profiles,
  title = 'Developers Corner',
}) => {
  const [selectedDev, setSelectedDev] = useState<DevProfile | null>(null);

  useEffect(() => {
    if (!selectedDev) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDev(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDev]);

  if (!profiles || profiles.length === 0) {
    return null;
  }

  const singleDev = profiles.length === 1 ? profiles[0] : null;
  const singleNote = singleDev ? (singleDev.story || singleDev.bio || '').trim() : '';

  return (
    <>
      <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 flex flex-col justify-between space-y-3">
        <CardGlow />
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-ieee-blue flex items-center gap-1.5 mb-3.5">
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{title}</span>
          </h4>

          {singleDev ? (
            <div>
              <div className="flex items-center gap-3 min-w-0">
                <DevAvatar dev={singleDev} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                    {singleDev.name}
                  </p>
                  <p className="text-[11px] font-semibold text-ieee-blue mt-0.5 truncate">
                    {singleDev.role}
                  </p>
                </div>
              </div>

              {singleNote && (
                <p
                  className="mt-3 text-[11px] text-slate-600 leading-relaxed line-clamp-2"
                  title={singleNote}
                >
                  {singleNote}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
              {profiles.map((dev) => {
                const note = (dev.story || dev.bio || '').trim();
                const socials = getSocialLinks(dev);
                return (
                  <div
                    key={dev._id}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] border border-white/60"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <DevAvatar dev={dev} size="sm" />
                      <div className="min-w-0">
                        {note ? (
                          <button
                            type="button"
                            onClick={() => setSelectedDev(dev)}
                            className="text-xs font-bold text-slate-900 hover:text-ieee-blue truncate block text-left w-full transition"
                          >
                            {dev.name}
                          </button>
                        ) : (
                          <p className="text-xs font-bold text-slate-900 truncate">{dev.name}</p>
                        )}
                        <p className="text-[10px] font-medium text-ieee-blue truncate">{dev.role}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {socials.map(({ href, label, hoverClass, Icon }) => (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${dev.name} ${label}`}
                          className={`p-1.5 rounded-lg text-slate-600 ${hoverClass} bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80 transition`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {singleDev && (
          <div className="pt-3 border-t border-slate-300/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {getSocialLinks(singleDev).map(({ href, label, hoverClass, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${singleDev.name} ${label}`}
                  className={`p-2 rounded-xl text-slate-600 ${hoverClass} bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] hover:shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] border border-white/80 transition`}
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>

            {singleNote && (
              <button
                type="button"
                onClick={() => setSelectedDev(singleDev)}
                className="text-[11px] font-bold text-ieee-blue hover:text-ieee-dark transition"
              >
                Read note →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modal for reading the full developer story */}
      {selectedDev && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Developer note by ${selectedDev.name}`}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedDev(null)}
        >
          <div
            className="max-w-md w-full p-6 rounded-3xl bg-[#e8edf5] shadow-[12px_12px_28px_rgba(15,23,42,0.25),-8px_-8px_20px_rgba(255,255,255,0.6)] border border-white/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <DevAvatar dev={selectedDev} size="lg" />
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">{selectedDev.name}</h3>
                  <p className="text-xs font-semibold text-ieee-blue truncate">{selectedDev.role}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDev(null)}
                aria-label="Close developer note"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] border border-white/80 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(selectedDev.story || selectedDev.bio) && (
              <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60">
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedDev.story || selectedDev.bio}
                </p>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              {getSocialLinks(selectedDev).map(({ href, label, hoverClass, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 ${hoverClass} bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] border border-white/80 transition`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
