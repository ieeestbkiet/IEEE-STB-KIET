'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, ExternalLink, MapPin, Tag, X } from 'lucide-react';
import { formatSafeDate, safeExternalUrl } from '../lib/format';

interface EventModalProps {
  event: any | null;
  onClose: () => void;
}

/**
 * Full-detail Neumorphic modal for inspecting an event summary and cover photo.
 */
export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [event?._id, event?.coverImage]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const hasCover = Boolean(event.coverImage && !imgFailed);
  const registrationUrl = event.registrationLink ? safeExternalUrl(event.registrationLink) : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={event.title || 'Event summary'}
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-xl w-full rounded-3xl bg-[#e8edf5] shadow-[12px_12px_28px_rgba(15,23,42,0.25),-8px_-8px_20px_rgba(255,255,255,0.6)] border border-white/80 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {hasCover && (
          <div className="w-full max-h-72 bg-slate-900/5 overflow-hidden relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.coverImage}
              alt={event.title}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event summary"
              className="absolute top-3 right-3 p-2 rounded-xl bg-[#e8edf5]/90 text-slate-700 hover:text-slate-900 shadow-md border border-white/80 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-6 space-y-4 overflow-y-auto">
          {!hasCover && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close event summary"
                className="p-2 rounded-xl text-slate-600 neu-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ieee-blue">
            <Calendar className="w-3.5 h-3.5" />
            <span>{formatSafeDate(event.eventDate)}</span>
            <span className="px-2.5 py-0.5 rounded-full neu-pill text-[10px] uppercase tracking-wider text-slate-600">
              {event.status === 'past' ? 'Conducted' : event.status}
            </span>
          </div>

          <h2 className="text-xl font-extrabold text-slate-900 leading-snug">{event.title}</h2>

          <div className="p-4 rounded-2xl neu-inset text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {event.description}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 neu-inset px-3 py-2.5 rounded-xl">
              <MapPin className="w-3.5 h-3.5 text-ieee-blue shrink-0" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2 neu-inset px-3 py-2.5 rounded-xl">
              <Tag className="w-3.5 h-3.5 text-ieee-cyan shrink-0" />
              <span className="capitalize font-semibold">Mode: {event.mode}</span>
            </div>
          </div>

          {registrationUrl !== '#' && event.status !== 'past' && (
            <a
              href={registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 rounded-xl text-xs font-bold text-white neu-btn-primary text-center flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>Register Now</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
