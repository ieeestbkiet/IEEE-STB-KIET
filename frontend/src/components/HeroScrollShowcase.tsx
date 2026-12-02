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
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let rafId: number | null = null;

    const measureAndUpdate = () => {
      const vh = window.innerHeight;
      const measuredH = sectionRef.current?.offsetHeight || Math.max(560, vh);
      setHeroHeight(measuredH);

      const targetH = Math.max(300, Math.round(measuredH * 0.56));
      const morphDistance = Math.max(160, measuredH - targetH - 80);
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

  // Fits full width corner-to-corner on both sides while holding crisp 56% height right below the 80px navbar
  const targetHeight = Math.max(300, Math.round(heroHeight * 0.56));
  const frameHeight = heroHeight - (heroHeight - targetHeight) * p;

  const fullScreenOpacity = Math.max(0, 1 - p * 2.1);
  const darkScrimOpacity = Math.max(0, 1 - p * 1.5);
  const bottomFadeOpacity = p;
  const imgObjectY = Math.max(0, 6 - 6 * p);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative w-full h-screen min-h-[560px] bg-[#e8edf5] overflow-hidden"
    >
      {/* Full-Width Photo Container: Fits both left & right sides cleanly on scroll */}
      <div
        style={{
          height: p === 0 ? '100%' : `${frameHeight}px`,
        }}
        className="absolute inset-x-0 bottom-0 w-full overflow-hidden bg-[#e8edf5] will-change-transform"
      >
        {/* Crisp Full-Bleed Branch Photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          {...getHeroImageAttrs(photoUrl)}
          alt="IEEE Student Branch KIET Group Photo"
          decoding="sync"
          fetchPriority="high"
          style={{ objectPosition: `center ${imgObjectY}%` }}
          className="w-full h-full object-cover scale-[1.015] select-none"
        />

        {/* Initial Dark Readability Scrim (fades away smoothly as user scrolls) */}
        <div
          style={{ opacity: darkScrimOpacity }}
          className="absolute inset-0 bg-gradient-to-b from-[#001a38]/25 via-transparent to-[#001228]/90 pointer-events-none"
        />

        {/* Seamless Bottom Fade into Page Background (#e8edf5) on Scroll */}
        <div
          style={{ opacity: bottomFadeOpacity }}
          className="absolute inset-x-0 bottom-0 h-24 sm:h-28 bg-gradient-to-t from-[#e8edf5] via-[#e8edf5]/60 to-transparent pointer-events-none"
        />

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
      </div>
    </section>
  );
};
