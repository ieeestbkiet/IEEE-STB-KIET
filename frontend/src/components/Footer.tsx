'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { motion, useReducedMotion } from 'motion/react';
import { Mail, MapPin, ExternalLink, Code2, Linkedin, Instagram } from 'lucide-react';
import { fetcher } from '../lib/api';
import { DevelopersCornerCard } from './DevelopersCorner';
import { CardGlow } from './CardGlow';
import { BackgroundCubesGrid } from './ui/background-cubes-grid';

const BranchContactRows: React.FC<{ address?: string; email?: string; compact?: boolean }> = ({
  address,
  email,
  compact = false,
}) => {
  if (!address && !email) return null;
  const iconWrap = compact
    ? 'shrink-0 text-ieee-blue'
    : 'p-1.5 rounded-lg bg-[#e8edf5] shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] text-ieee-blue shrink-0';

  return (
    <div className={compact ? 'pt-2 border-t border-slate-300/40 space-y-2 text-[11px] text-slate-600' : 'space-y-3 text-xs text-slate-600'}>
      {address && (
        <div className="flex items-start gap-2.5">
          <div className={iconWrap}>
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <span>{address}</span>
        </div>
      )}
      {email && (
        <div className="flex items-center gap-2.5">
          <div className={iconWrap}>
            <Mail className="w-3.5 h-3.5" />
          </div>
          <a href={`mailto:${email}`} className="hover:text-ieee-blue transition font-medium truncate">
            {email}
          </a>
        </div>
      )}
    </div>
  );
};

export const Footer: React.FC = () => {
  const { data: contentData } = useSWR('/content', fetcher);
  const { data: devData } = useSWR('/dev-corner', fetcher);
  const { data: sectionsData } = useSWR('/sections', fetcher);

  const dict = contentData?.dictionary || {};
  const footerContent = dict.footer || {};
  const brandingContent = dict.branding || {};

  const branchName = brandingContent.branch_name || footerContent.branch_name || '';
  const collegeName = brandingContent.college_name || footerContent.college_name || '';
  const departmentName = footerContent.department_name || '';
  const address = footerContent.address || '';
  const email = footerContent.email || '';
  const copyright = footerContent.copyright || `© ${new Date().getFullYear()} IEEE Student Branch.`;
  const disclaimer = footerContent.disclaimer || '';
  const linkedinUrl =
    footerContent.linkedin_url || 'https://www.linkedin.com/in/ieee-stb-kiet-664263433/';
  const instagramUrl = footerContent.instagram_url || 'https://www.instagram.com/ieee.kiet';
  const socialLinks = [
    {
      href: linkedinUrl,
      label: 'LinkedIn',
      hoverClass: 'hover:text-[#0077b5]',
      Icon: Linkedin,
    },
    {
      href: instagramUrl,
      label: 'Instagram',
      hoverClass: 'hover:text-pink-600',
      Icon: Instagram,
    },
  ].filter((item) => Boolean(item.href));

  const devProfiles = devData?.data || [];
  const devSection = sectionsData?.data?.find((s: any) => s.sectionKey === 'developers_corner');
  const isDevCornerVisible = devSection ? devSection.isVisible : true;
  const showDevCornerCard = isDevCornerVisible && devProfiles.length > 0;

  const footerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isPoppedUp, setIsPoppedUp] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsPoppedUp(true);
      return;
    }

    let rafId = 0;

    const checkBottomReached = () => {
      rafId = 0;
      const footerEl = footerRef.current;
      if (!footerEl) return;

      const rect = footerEl.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      const scrolledToBottom = window.scrollY + viewportHeight >= docHeight - 140;
      const footerEnteredBottom = rect.top <= viewportHeight - 90;

      setIsPoppedUp((prev) => {
        if (scrolledToBottom || footerEnteredBottom) return true;
        if (prev && rect.top > viewportHeight - 25) return false;
        return prev;
      });
    };

    const scheduleCheck = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(checkBottomReached);
      }
    };

    checkBottomReached();
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleCheck)
        : null;
    observer?.observe(document.body);

    return () => {
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [prefersReducedMotion]);

  const visible = prefersReducedMotion || isPoppedUp;

  return (
    <footer ref={footerRef} className="overflow-hidden bg-[#e8edf5] transition-colors">
      <motion.div
        aria-hidden={!visible}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 56, scale: 0.98 }}
        animate={
          visible
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 56, scale: 0.98 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 250, damping: 24, mass: 0.9 }
        }
        className={`relative isolate w-full overflow-hidden bg-[#e8edf5] text-slate-600 pt-16 pb-10 ${
          visible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Softly Faded Top Seam Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
        />
        {/* Interactive Isometric Cubes Background: only runs WebGL while near viewport */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_16%,black_84%,transparent)]"
        >
          {(nearViewport || visible) && (
            <BackgroundCubesGrid
              cellSize={100}
              gap={0.03}
              topColor="#e8edf5"
              leftColor="#d3deec"
              rightColor="#c1cee0"
              glowColor="#0088cc"
              glow={0.45}
              amplitude={0.55}
            />
          )}
          <div className="absolute inset-y-0 left-0 w-24 sm:w-52 bg-gradient-to-r from-[#e8edf5] via-[#e8edf5]/60 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-24 sm:w-52 bg-gradient-to-l from-[#e8edf5] via-[#e8edf5]/60 to-transparent" />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#e8edf5] via-[#e8edf5]/70 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#e8edf5] to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-12 border-b border-slate-300/60">
          {/* Branch Bio in Neumorphic Card */}
          <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 space-y-3.5">
            <CardGlow />
            <div className="flex items-center gap-3">
              <div className="p-1 rounded-xl bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] border border-white/80">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.jpg" alt="IEEE Logo" className="h-8 w-auto object-contain rounded-lg" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 text-sm tracking-wide block">IEEE STB</span>
                <span className="text-[10px] text-ieee-blue font-bold tracking-widest uppercase block">KIET Branch</span>
              </div>
            </div>
            {branchName || collegeName || departmentName ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                {branchName} {collegeName ? `at ${collegeName}.` : ''} {departmentName ? `Operating proudly under the ${departmentName}.` : ''}
              </p>
            ) : null}
            {disclaimer && (
              <p className="text-[11px] text-slate-500 italic pt-1">
                {disclaimer}
              </p>
            )}
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                {socialLinks.map(({ href, label, hoverClass, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`IEEE STB KIET ${label}`}
                    title={label}
                    className={`w-10 h-10 rounded-full bg-[#e8edf5] shadow-[4px_4px_8px_#c5d0e0,-4px_-4px_8px_#ffffff] hover:shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/80 flex items-center justify-center text-slate-600 ${hoverClass} transition-all`}
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
            {showDevCornerCard && <BranchContactRows address={address} email={email} compact />}
          </div>

          {/* Quick Links */}
          <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 space-y-3">
            <CardGlow />
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-ieee-blue">Quick Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/events" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Events & Workshops
                </Link>
              </li>
              <li>
                <Link href="/social" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Social Media Hub
                </Link>
              </li>
              <li>
                <Link href="/team" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Our Members & Core Team
                </Link>
              </li>
              <li>
                <Link href="/research" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Research Publications
                </Link>
              </li>
              <li>
                <Link href="/sponsors" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Sponsors & Partners
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-ieee-blue transition flex items-center gap-1.5 font-medium">
                  Member Portal Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Official IEEE Links */}
          <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 space-y-3">
            <CardGlow />
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-ieee-blue">IEEE Network</h4>
            <ul className="space-y-2 text-xs font-medium">
              <li>
                <a href="https://www.ieee.org" target="_blank" rel="noreferrer" className="hover:text-ieee-blue transition flex items-center justify-between">
                  <span>IEEE Global</span> <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://ieeexplore.ieee.org" target="_blank" rel="noreferrer" className="hover:text-ieee-blue transition flex items-center justify-between">
                  <span>IEEE Xplore Library</span> <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://students.ieee.org" target="_blank" rel="noreferrer" className="hover:text-ieee-blue transition flex items-center justify-between">
                  <span>IEEE Students</span> <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://standards.ieee.org" target="_blank" rel="noreferrer" className="hover:text-ieee-blue transition flex items-center justify-between">
                  <span>IEEE Standards</span> <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
            </ul>
          </div>

          {/* Developers Corner Card (or Contact Details Fallback) */}
          {showDevCornerCard ? (
            <DevelopersCornerCard
              profiles={devProfiles}
              title={devSection?.title || 'Developers Corner'}
            />
          ) : (address || email) ? (
            <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 space-y-3">
              <CardGlow />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-ieee-blue">Branch Contact</h4>
              <BranchContactRows address={address} email={email} />
            </div>
          ) : (
            <div className="relative p-6 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 flex flex-col justify-center items-center text-center">
              <CardGlow />
              <span className="text-xs text-slate-500 font-medium">IEEE Student Branch KIET</span>
              <span className="text-[11px] text-slate-400 mt-1">Advancing Technology for Humanity</span>
            </div>
          )}
        </div>

        {/* Bottom Bar, Contact Us & Developers Credit */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium">
          <p className="text-center md:text-left">{copyright}</p>
          <a
            href="mailto:ieee_stb@kiet.edu"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] hover:shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] border border-white/80 text-[11px] text-slate-600 hover:text-ieee-blue transition"
          >
            <Mail className="w-3.5 h-3.5 text-ieee-blue shrink-0" />
            <span className="font-semibold text-slate-700">Contact Us:</span>
            <span className="font-bold text-ieee-blue">ieee_stb@kiet.edu</span>
          </a>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] border border-white/80 text-[11px] text-slate-600">
            <Code2 className="w-3.5 h-3.5 text-ieee-blue" />
            <span>Designed & Engineered for IEEE STB KIET</span>
          </div>
        </div>
        </div>
      </motion.div>
    </footer>
  );
};
