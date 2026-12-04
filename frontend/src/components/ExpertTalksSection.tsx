'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipForward,
  Clock,
  Sparkles,
  UserCheck,
  Repeat,
} from 'lucide-react';
import { fetcher } from '../lib/api';
import { SectionHeader } from './SectionHeader';
import { CardGlow } from './CardGlow';
import { ScrollReveal } from './ScrollReveal';

export interface ExpertTalkItem {
  _id: string;
  title: string;
  guestName: string;
  guestDesignation?: string;
  topic?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  durationLabel?: string;
  durationSeconds?: number;
  orderIndex?: number;
}

interface ExpertTalksSectionProps {
  title?: string;
  subtitle?: string;
  isVisible?: boolean;
}

/**
 * Interactive 60-90s Guest Discussion spotlight with circular right-side queue & slide-left transitions.
 * Completely hidden from Home when zero visible videos exist.
 */
export const ExpertTalksSection: React.FC<ExpertTalksSectionProps> = ({
  title = 'Expert Talk',
  subtitle = '60-90 second candid insights with industry leaders, researchers, and IEEE mentors',
  isVisible = true,
}) => {
  const { data: res } = useSWR('/expert-talks', fetcher, { revalidateOnFocus: true });
  const talks: ExpertTalkItem[] = useMemo(() => res?.data || [], [res?.data]);

  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [inView, setInView] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isPortrait, setIsPortrait] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // Keep activeIndex valid if talks list shrinks in real time
  useEffect(() => {
    if (talks.length > 0 && activeIndex >= talks.length) {
      setActiveIndex(0);
    }
  }, [talks.length, activeIndex]);

  // Autoplay only while section is in view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [talks.length]);

  const activeTalk = talks.length > 0 ? talks[activeIndex % talks.length] : null;

  // Reset portrait check whenever active talk changes
  useEffect(() => {
    setIsPortrait(false);
  }, [activeTalk?._id]);

  // Sync HTML5 video play/pause & muted state smoothly
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeTalk) return;

    video.muted = !soundEnabled;
    if (inView && isPlaying) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err: any) => {
          // Only revert to muted preview when the browser blocks unmuted autoplay (NotAllowedError)
          if (err?.name === 'NotAllowedError' && soundEnabled) {
            video.muted = true;
            setSoundEnabled(false);
            video.play().catch(() => {});
          }
        });
      }
    } else {
      video.pause();
    }
  }, [activeTalk?._id, activeTalk?.videoUrl, inView, isPlaying, soundEnabled]);

  const advanceNext = useCallback(() => {
    if (talks.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % talks.length);
    setIsPlaying(true);
  }, [talks.length]);

  const selectTalk = (index: number) => {
    setActiveIndex(index);
    setIsPlaying(true);
    setSoundEnabled(true);
  };

  const toggleSound = () => {
    const nextSound = !soundEnabled;
    setSoundEnabled(nextSound);
    const video = videoRef.current;
    if (video) {
      video.muted = !nextSound;
      if (nextSound && video.paused) {
        setIsPlaying(true);
        video.play().catch(() => {});
      }
    }
  };

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setIsPlaying(true);
      video.play().catch(() => {});
    } else {
      setIsPlaying(false);
      video.pause();
    }
  };

  // Visibility rule: hidden completely until at least one video is uploaded
  if (!isVisible || talks.length === 0 || !activeTalk) {
    return null;
  }

  const waitingQueue =
    talks.length > 1
      ? Array.from({ length: talks.length - 1 }, (_, offset) => {
          const idx = (activeIndex + 1 + offset) % talks.length;
          return { talk: talks[idx], idx, slot: offset + 1 };
        })
      : [];

  return (
    <section
      id="expert-talks"
      ref={sectionRef}
      className="scroll-mt-20 py-20 border-b border-white/80 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="fade-scale">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <SectionHeader
              badge="60-90s Guest Insights"
              title={title}
              subtitle={subtitle}
              centered={false}
            />
            {talks.length > 1 && (
              <div className="mb-12 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] border border-white/80 shrink-0">
                <Repeat className="w-3.5 h-3.5 text-ieee-cyan" />
                <span>
                  Talk {(activeIndex % talks.length) + 1} of {talks.length} • Circular Queue
                </span>
              </div>
            )}
          </div>
        </ScrollReveal>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 24 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 220, damping: 24 }
          }
          className={`grid gap-8 items-start ${
            talks.length > 1 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1 max-w-4xl mx-auto'
          }`}
        >
          {/* Main Active Video Stage (Left) */}
          <div className={talks.length > 1 ? 'lg:col-span-8 min-w-0' : 'w-full min-w-0'}>
            <div className="relative overflow-hidden rounded-3xl p-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={activeTalk._id}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, x: 72, scale: 0.95 }
                  }
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: '-105%', scale: 0.92 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.15 }
                      : { type: 'spring', stiffness: 250, damping: 26 }
                  }
                  className="relative rounded-3xl bg-[#e8edf5] shadow-[10px_10px_24px_#c5d0e0,-10px_-10px_24px_#ffffff] border border-white/80 overflow-hidden"
                >
                  <CardGlow className="z-30" />

                  {/* 16:9 Stage Container (adapts cleanly for both 16:9 and 9:16 portrait videos) */}
                  <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                    {/* Ambient backdrop for 9:16 portrait clips so framing stays seamless */}
                    {isPortrait && activeTalk.thumbnailUrl && !brokenThumbs[activeTalk._id] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeTalk.thumbnailUrl}
                        alt=""
                        aria-hidden="true"
                        onError={() =>
                          setBrokenThumbs((prev) => ({ ...prev, [activeTalk._id]: true }))
                        }
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 scale-110 pointer-events-none"
                      />
                    )}

                    <video
                      ref={videoRef}
                      src={activeTalk.videoUrl}
                      poster={activeTalk.thumbnailUrl || undefined}
                      playsInline
                      muted={!soundEnabled}
                      loop={!soundEnabled || talks.length === 1}
                      preload="metadata"
                      onLoadedMetadata={(e) => {
                        const v = e.currentTarget;
                        if (v.videoWidth && v.videoHeight) {
                          setIsPortrait(v.videoHeight > v.videoWidth);
                        }
                      }}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => {
                        // Advances to next talk automatically when playing unmuted in multi-talk queue
                        if (talks.length > 1 && soundEnabled) {
                          advanceNext();
                        }
                      }}
                      className={`relative z-10 w-full h-full ${
                        isPortrait ? 'object-contain' : 'object-cover'
                      }`}
                    />

                    {/* Subtle Top Gradient Scrim for Control Badges */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-slate-950/70 to-transparent" />

                    {/* Top Status Badges */}
                    <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-md text-white text-[11px] font-bold border border-white/15">
                          <Sparkles className="w-3 h-3 text-cyan-300" />
                          <span>Now Playing</span>
                        </span>
                        {activeTalk.durationLabel && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md text-slate-200 text-[11px] font-bold border border-white/15">
                            <Clock className="w-3 h-3 text-cyan-300" />
                            <span>{activeTalk.durationLabel}</span>
                          </span>
                        )}
                      </div>

                      {/* Playback & Sound Controls */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleSound}
                          aria-label={soundEnabled ? 'Mute video' : 'Unmute video'}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md border transition shadow ${
                            soundEnabled
                              ? 'bg-ieee-blue text-white border-cyan-300/40'
                              : 'bg-white/90 text-slate-900 border-white hover:bg-white'
                          }`}
                        >
                          {soundEnabled ? (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Sound On</span>
                            </>
                          ) : (
                            <>
                              <VolumeX className="w-3.5 h-3.5 text-ieee-blue" />
                              <span>Tap for Sound</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={togglePlayPause}
                          aria-label={isPlaying ? 'Pause video' : 'Play video'}
                          className="p-2 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white backdrop-blur-md border border-white/15 transition"
                        >
                          {isPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {talks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSoundEnabled(true);
                              advanceNext();
                            }}
                            aria-label="Next expert talk"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white text-[11px] font-bold backdrop-blur-md border border-white/15 transition"
                          >
                            <span>Next</span>
                            <SkipForward className="w-3.5 h-3.5 text-cyan-300" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Guest Details Card Footer */}
                  <div className="p-5 sm:p-6 bg-[#e8edf5] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-extrabold text-ieee-blue">
                        <UserCheck className="w-4 h-4 shrink-0" />
                        <span>{activeTalk.guestName}</span>
                        {activeTalk.guestDesignation && (
                          <span className="text-slate-500 font-semibold">
                            • {activeTalk.guestDesignation}
                          </span>
                        )}
                      </div>
                      {!soundEnabled && talks.length > 1 && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Muted preview looping • Unmute to auto-play queue
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                      {activeTalk.title}
                    </h3>

                    {activeTalk.topic && (
                      <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                        {activeTalk.topic}
                      </p>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Right Circular Queue Rail (Waiting Thumbnails) */}
          {waitingQueue.length > 0 && (
            <div className="lg:col-span-4 space-y-3.5 min-w-0">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-600">
                  Up Next in Queue
                </h4>
                <span className="text-[11px] font-bold text-ieee-blue">
                  {waitingQueue.length} waiting
                </span>
              </div>

              <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1 py-1">
                {waitingQueue.map(({ talk, idx, slot }) => (
                  <motion.button
                    key={talk._id}
                    layout
                    type="button"
                    onClick={() => selectTalk(idx)}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.015, y: -2 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.1 }
                        : { type: 'spring', stiffness: 280, damping: 26 }
                    }
                    className="relative w-full text-left rounded-2xl p-3 bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] hover:shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex items-center gap-3.5 group transition-shadow"
                  >
                    <CardGlow className="z-20" />

                    {/* Thumbnail Preview */}
                    <div className="relative w-28 sm:w-32 aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-[#002855] shrink-0 shadow-inner border border-white/60">
                      {talk.thumbnailUrl && !brokenThumbs[talk._id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={talk.thumbnailUrl}
                          alt={talk.title}
                          onError={() =>
                            setBrokenThumbs((prev) => ({ ...prev, [talk._id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <video
                          src={`${talk.videoUrl}#t=0.5`}
                          muted
                          preload="metadata"
                          playsInline
                          className="w-full h-full object-cover pointer-events-none"
                        />
                      )}
                      <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center group-hover:bg-slate-950/15 transition">
                        <span className="w-8 h-8 rounded-full bg-white/90 text-ieee-blue flex items-center justify-center shadow">
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </span>
                      </div>
                      {talk.durationLabel && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-bold">
                          {talk.durationLabel}
                        </span>
                      )}
                    </div>

                    {/* Waiting Metadata */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <span
                        className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          slot === 1
                            ? 'bg-ieee-blue text-white'
                            : 'bg-[#e8edf5] text-ieee-blue shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff]'
                        }`}
                      >
                        {slot === 1 ? 'Up Next' : `Queue #${slot}`}
                      </span>
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-ieee-blue transition">
                        {talk.title}
                      </h5>
                      <p className="text-[11px] font-semibold text-slate-600 truncate">
                        {talk.guestName}
                      </p>
                      {talk.guestDesignation && (
                        <p className="text-[10px] text-slate-400 truncate">
                          {talk.guestDesignation}
                        </p>
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};
