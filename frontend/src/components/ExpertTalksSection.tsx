'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Play, Pause, Volume2, VolumeX, UserCheck, Video } from 'lucide-react';
import { fetcher } from '../lib/api';
import { SectionHeader } from './SectionHeader';
import { CardGlow } from './CardGlow';
import { ScrollReveal } from './ScrollReveal';
import { SpotlightCarousel } from './SpotlightCarousel';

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

interface ExpertTalkCardProps {
  talk: ExpertTalkItem;
  isCentered: boolean;
  sectionInView: boolean;
  soundEnabled: boolean;
  singleTalk: boolean;
  onToggleSound: () => void;
  onSoundEnded: () => void;
}

/**
 * Individual Expert Talk video card rendered inside the 3-card spotlight carousel.
 */
const ExpertTalkCard: React.FC<ExpertTalkCardProps> = ({
  talk,
  isCentered,
  sectionInView,
  soundEnabled,
  singleTalk,
  onToggleSound,
  onSoundEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [thumbBroken, setThumbBroken] = useState(false);

  // Reset manual pause when leaving center so re-entering center starts smoothly
  useEffect(() => {
    if (!isCentered) {
      setIsPausedByUser(false);
    }
  }, [isCentered]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !(isCentered && soundEnabled);

    if (isCentered && sectionInView && !isPausedByUser) {
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err: any) => {
          if (err?.name === 'NotAllowedError') {
            video.muted = true;
            video.play().catch(() => {});
          }
        });
      }
    } else {
      video.pause();
    }
  }, [isCentered, sectionInView, isPausedByUser, soundEnabled, talk.videoUrl]);

  const togglePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setIsPausedByUser(false);
      setIsPlaying(true);
      video.play().catch(() => {});
    } else {
      setIsPausedByUser(true);
      setIsPlaying(false);
      video.pause();
    }
  };

  return (
    <div className="relative w-full h-full rounded-3xl p-4 bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-left group">
      <CardGlow className="z-20" />

      {/* Video Stage */}
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/80 shrink-0">
        {isPortrait && talk.thumbnailUrl && !thumbBroken && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={talk.thumbnailUrl}
            alt=""
            aria-hidden="true"
            onError={() => setThumbBroken(true)}
            className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 scale-110 pointer-events-none"
          />
        )}

        <video
          ref={videoRef}
          src={talk.videoUrl}
          poster={talk.thumbnailUrl || undefined}
          playsInline
          muted={!(isCentered && soundEnabled)}
          loop={singleTalk || !(isCentered && soundEnabled)}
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
            if (!singleTalk && isCentered && soundEnabled) {
              onSoundEnded();
            }
          }}
          className={`relative z-10 w-full h-full ${isPortrait ? 'object-contain' : 'object-cover'}`}
        />

        {/* Sound & Playback Controls on Center Spotlight Card */}
        {isCentered && (
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isPausedByUser) setIsPausedByUser(false);
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Mute video' : 'Unmute video'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md border transition shadow ${
                soundEnabled
                  ? 'bg-ieee-blue text-white border-cyan-300/40'
                  : 'bg-white/90 text-slate-900 border-white hover:bg-white'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3 h-3" />
                  <span>Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3 h-3 text-ieee-blue" />
                  <span>Tap for Sound</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white backdrop-blur-md border border-white/15 transition"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          </div>
        )}
      </div>

      {/* Guest Details Footer */}
      <div className="pt-3 flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-start gap-1.5 text-[11px] font-extrabold text-ieee-blue max-w-full">
            <UserCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-snug">{talk.guestName}</span>
          </div>

          {talk.guestDesignation && (
            <p className="text-[11px] text-slate-500 font-semibold line-clamp-1">
              {talk.guestDesignation}
            </p>
          )}

          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 line-clamp-2 leading-snug">
            {talk.title}
          </h3>

          {talk.topic && (
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {talk.topic}
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-slate-300/40 flex items-center justify-between text-[11px] font-bold text-slate-500">
          <span className="inline-flex items-center gap-1 text-ieee-blue">
            <Video className="w-3.5 h-3.5" />
            <span>{isCentered && soundEnabled ? 'Audio Playing · Scroll Paused' : 'IEEE Expert Talk'}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Focused 3-card left-to-right Expert Talk carousel matching the Event spotlight layout.
 * Completely hidden from Home when zero visible videos exist.
 */
export const ExpertTalksSection: React.FC<ExpertTalksSectionProps> = ({
  title = 'Expert Talk',
  subtitle = 'Candid insights with industry leaders, researchers, and IEEE mentors',
  isVisible = true,
}) => {
  const { data: res } = useSWR('/expert-talks', fetcher, { revalidateOnFocus: true });
  const talks: ExpertTalkItem[] = useMemo(() => res?.data || [], [res?.data]);

  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [activeSoundKey, setActiveSoundKey] = useState<string | null>(null);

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
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [talks.length]);

  const getKey = useCallback((talk: ExpertTalkItem) => talk._id, []);
  const getSlideAttributes = useCallback(
    (talk: ExpertTalkItem) => ({ 'data-talk-id': talk._id }),
    []
  );

  const handleCenteredChange = useCallback((cloneKey: string | null) => {
    setActiveSoundKey((prev) => (prev && prev !== cloneKey ? null : prev));
  }, []);

  // Hidden until at least one visible talk is published
  if (!isVisible || talks.length === 0) {
    return null;
  }

  return (
    <section
      id="expert-talks"
      ref={sectionRef}
      className="scroll-mt-20 py-20 border-b border-white/80 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="fade-scale">
          <SectionHeader title={title} subtitle={subtitle} centered={false} />
        </ScrollReveal>

        {talks.length === 1 ? (
          <div className="max-w-[360px] mx-auto h-[355px] sm:h-[375px]">
            <ExpertTalkCard
              talk={talks[0]}
              isCentered={true}
              sectionInView={inView}
              soundEnabled={activeSoundKey === 'single'}
              singleTalk={true}
              onToggleSound={() => setActiveSoundKey((prev) => (prev ? null : 'single'))}
              onSoundEnded={() => setActiveSoundKey(null)}
            />
          </div>
        ) : (
          <SpotlightCarousel
            items={talks}
            getKey={getKey}
            getSlideAttributes={getSlideAttributes}
            direction="ltr"
            speed={42}
            cardWidth={340}
            gap={24}
            viewportMaxWidthClassName="max-w-[920px]"
            controlsMaxWidthClassName="max-w-[920px]"
            cardClassName="w-[270px] sm:w-[340px] h-[355px] sm:h-[375px]"
            ariaLabel="Expert Talk Carousel showing centered video card with diffused side cards sliding from left to right"
            hintText="Hover to pause · Drag or use arrows to scroll · Tap sound on center video"
            prevAriaLabel="Scroll previous expert talks"
            nextAriaLabel="Scroll next expert talks"
            pauseAuto={Boolean(activeSoundKey)}
            onCenteredChange={handleCenteredChange}
            renderItem={(talk, { cloneKey, isCentered }) => (
              <ExpertTalkCard
                talk={talk}
                isCentered={isCentered}
                sectionInView={inView}
                soundEnabled={isCentered && activeSoundKey === cloneKey}
                singleTalk={false}
                onToggleSound={() =>
                  setActiveSoundKey((prev) => (prev === cloneKey ? null : cloneKey))
                }
                onSoundEnded={() => setActiveSoundKey(null)}
              />
            )}
          />
        )}
      </div>
    </section>
  );
};
