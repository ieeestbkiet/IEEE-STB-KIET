'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';

interface HeroScrollShowcaseProps {
  photoUrl: string;
  badgeText: string;
  headline: string;
  subtitle: string;
  primaryCta: string;
  secondaryCta: string;
  onExploreClick: () => void;
  onJoinClick: () => void;
}

const buildCloudinaryUrl = (url: string, transform: string) => {
  const marker = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return url;
  const [prefix, rest] = url.split(marker);
  // Avoid stacking transforms if already transformed
  if (/^[a-z]_[^/]+\//.test(rest)) return url;
  return `${prefix}${marker}${transform}/${rest}`;
};

const getHeroImageAttrs = (photoUrl: string) => {
  if (!photoUrl.includes('res.cloudinary.com') || !photoUrl.includes('/image/upload/')) {
    return { src: photoUrl };
  }
  const srcSet = [
    `${buildCloudinaryUrl(photoUrl, 'w_768,c_limit,f_auto,q_auto:best,e_sharpen:40')} 768w`,
    `${buildCloudinaryUrl(photoUrl, 'w_1280,c_scale,f_auto,q_auto:best,e_sharpen:40')} 1280w`,
    `${buildCloudinaryUrl(photoUrl, 'w_1920,c_scale,f_auto,q_auto:best,e_sharpen:40')} 1920w`,
    `${buildCloudinaryUrl(photoUrl, 'w_2560,c_limit,f_auto,q_auto:best,e_sharpen:30')} 2560w`,
  ].join(', ');

  return {
    src: buildCloudinaryUrl(photoUrl, 'w_1920,c_scale,f_auto,q_auto:best,e_sharpen:40'),
    srcSet,
    sizes: '100vw',
  };
};

/**
 * Full-screen hero showcase on load that smoothly frames into a compact top banner as the user scrolls down.
 */
export const HeroScrollShowcase: React.FC<HeroScrollShowcaseProps> = ({
  photoUrl,
  badgeText,
  headline,
  subtitle,
  primaryCta,
  secondaryCta,
  onExploreClick,
  onJoinClick,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [morphProgress, setMorphProgress] = useState(0);
  const [heroHeight, setHeroHeight] = useState(760);
  const [viewportWidth, setViewportWidth] = useState(1280);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let rafId: number | null = null;

    const measureAndUpdate = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const measuredH = sectionRef.current?.offsetHeight || Math.max(560, vh);
      setHeroHeight(measuredH);
      setViewportWidth(vw);

      const morphDistance = Math.max(220, Math.round(measuredH * 0.42));
      const p = Math.min(1, Math.max(0, window.scrollY / morphDistance));
      setMorphProgress(p);
      rafId = null;
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(measureAndUpdate);
      }
    };

    measureAndUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const p = reducedMotion ? 0 : morphProgress;

  // Target width shrinks smoothly from full viewport (100vw) to centered editorial frame
  const targetMaxWidth = Math.min(1080, Math.max(300, viewportWidth - 32));
  const frameWidth = viewportWidth - (viewportWidth - targetMaxWidth) * p;

  // Morphs height so remaining visible hero slice holds the framed banner cleanly below the 80px fixed navbar
  const morphDistance = Math.max(220, Math.round(heroHeight * 0.42));
  const targetHeight = Math.max(220, heroHeight - morphDistance - 104);
  const frameHeight = heroHeight - (heroHeight - targetHeight) * p;
  const bottomOffset = 12 * p;
  const radiusPx = 28 * p;

  const fullScreenOpacity = Math.max(0, 1 - p * 2.4);
  const dockedBarOpacity = Math.max(0, (p - 0.35) / 0.65);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative w-full h-screen min-h-[560px] bg-[#e8edf5] overflow-hidden"
    >
      {/* Animated Photo Frame: Fullscreen at scroll=0 -> Docked Framed Top Banner on scroll */}
      <div
        style={{
          width: p === 0 ? '100%' : `${frameWidth}px`,
          height: p === 0 ? '100%' : `${frameHeight}px`,
          bottom: `${bottomOffset}px`,
          borderRadius: `${radiusPx}px`,
          boxShadow:
            p > 0.05
              ? `12px 12px 28px rgba(197, 208, 224, ${p * 0.95}), -12px -12px 28px rgba(255, 255, 255, ${p * 0.95})`
              : 'none',
          borderWidth: p > 0.05 ? '2px' : '0px',
          borderColor: 'rgba(255, 255, 255, 0.85)',
        }}
        className="absolute left-1/2 -translate-x-1/2 overflow-hidden bg-[#001a38] border-solid transition-[box-shadow,border-width] duration-200 will-change-transform"
      >
        {/* Crisp Full-Bleed Branch Photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          {...getHeroImageAttrs(photoUrl)}
          alt="IEEE Student Branch KIET Group Photo"
          decoding="sync"
          fetchPriority="high"
          className="w-full h-full object-cover object-[center_12%] select-none"
        />

        {/* Subtle Top Vignette + Lower Scrim (keeps faces & wall banner crystal clear) */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#001a38]/25 via-transparent to-[#001228]/90 pointer-events-none" />

        {/* Expanded Full-Screen Hero Overlay (visible at load, fades cleanly as you scroll) */}
        <div
          style={{
            opacity: fullScreenOpacity,
            transform: `translateY(${p * 24}px)`,
            pointerEvents: fullScreenOpacity > 0.15 ? 'auto' : 'none',
          }}
          className="absolute inset-x-0 bottom-0 z-10 px-4 sm:px-8 lg:px-12 pb-8 sm:pb-10 pt-24 flex flex-col items-center text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/15 backdrop-blur-md text-cyan-100 border border-white/30 mb-3 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>{badgeText}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white max-w-4xl leading-tight drop-shadow-lg">
            {headline}
          </h1>

          <p className="mt-2.5 text-xs sm:text-sm lg:text-base text-slate-200 max-w-2xl font-normal leading-relaxed drop-shadow">
            {subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onExploreClick}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#00629b] to-[#0072ce] hover:from-[#005689] hover:to-[#0066b8] shadow-lg shadow-blue-950/40 border border-white/25 transition-all flex items-center gap-2 hover:scale-[1.02]"
            >
              <span>{primaryCta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJoinClick}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 transition-all shadow-lg"
            >
              {secondaryCta}
            </button>
          </div>

          <button
            type="button"
            onClick={onExploreClick}
            aria-label="Scroll to Events"
            className="mt-6 inline-flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-cyan-200/90 hover:text-white transition"
          >
            <span>Scroll to explore</span>
            <ChevronDown className="w-4 h-4 animate-bounce" />
          </button>
        </div>

        {/* Condensed Docked Banner Bar (fades in smoothly when settled at top of page) */}
        <div
          style={{
            opacity: dockedBarOpacity,
            pointerEvents: dockedBarOpacity > 0.2 ? 'auto' : 'none',
          }}
          className="absolute inset-x-0 bottom-0 z-10 px-5 sm:px-8 py-4 bg-gradient-to-t from-[#001228]/90 via-[#001a38]/60 to-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-300 block">
              {badgeText}
            </span>
            <p className="text-sm sm:text-base font-extrabold text-white truncate">
              {headline}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExploreClick}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 transition flex items-center gap-1.5"
            >
              <span>{primaryCta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
