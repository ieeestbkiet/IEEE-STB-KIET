"use client";

import React, { useCallback } from "react";
import { Calendar } from "lucide-react";
import { CardGlow } from "./CardGlow";
import { SpotlightCarousel } from "./SpotlightCarousel";

export interface GalleryEventItem {
  _id: string;
  title: string;
  description?: string;
  eventDate: string;
  venue?: string;
  mode?: string;
  status?: string;
  coverImage?: string;
  registrationLink?: string;
}

interface DisintegratingEventsGalleryProps {
  events: GalleryEventItem[];
  onSelectEvent: (event: GalleryEventItem) => void;
  speed?: number;
  cardWidth?: number;
  gap?: number;
}

const formatEventDate = (dateStr?: string): string => {
  if (!dateStr) return "IEEE EVENT";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return "IEEE EVENT";
  return parsed
    .toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
};

/**
 * Focused 3-card right-to-left Event carousel: crisp enlarged center card flanked by half-diffused side cards.
 */
export const DisintegratingEventsGallery: React.FC<DisintegratingEventsGalleryProps> = ({
  events,
  onSelectEvent,
  speed = 42,
  cardWidth = 376,
  gap = 28,
}) => {
  const getKey = useCallback((evt: GalleryEventItem) => evt._id, []);
  const getSlideAttributes = useCallback(
    (evt: GalleryEventItem) => ({ "data-event-id": evt._id }),
    []
  );

  return (
    <SpotlightCarousel
      items={events}
      getKey={getKey}
      getSlideAttributes={getSlideAttributes}
      direction="rtl"
      speed={speed}
      cardWidth={cardWidth}
      gap={gap}
      viewportMaxWidthClassName="max-w-[1040px]"
      controlsMaxWidthClassName="max-w-[1040px]"
      viewportPaddingClassName="py-14 sm:py-16"
      cardClassName="w-[290px] sm:w-[376px] h-[455px] sm:h-[505px]"
      ariaLabel="IEEE Events Carousel showing centered spotlight card with diffused side cards moving from right to left"
      hintText="Hover to pause · Drag or use arrows to scroll · Click any card for details"
      prevAriaLabel="Scroll previous events"
      nextAriaLabel="Scroll next events"
      onCardClick={onSelectEvent}
      renderItem={(evt) => {
        const isRegister = Boolean(evt.registrationLink && evt.status !== "past");
        return (
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectEvent(evt);
              }
            }}
            className="relative w-full h-full rounded-3xl p-4 bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-left transition-shadow duration-300 group focus:outline-none focus:ring-2 focus:ring-ieee-blue"
          >
            <CardGlow className="z-20" />

            <div className="space-y-3">
              {/* Cover Photo */}
              <div className="h-56 sm:h-[264px] w-full rounded-2xl overflow-hidden bg-gradient-to-br from-[#dbe5f2] to-[#cbd8ea] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/80">
                {evt.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={evt.coverImage}
                    alt={evt.title}
                    draggable={false}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-ieee-blue font-extrabold text-sm tracking-widest">
                    IEEE EVENT
                  </div>
                )}
              </div>

              {/* Date Pill */}
              <span className="inline-block px-3 py-1 rounded-xl bg-[#e1e8f3] border border-[#c5d0e0]/80 text-[11px] font-bold text-ieee-blue tracking-wide">
                {formatEventDate(evt.eventDate)}
              </span>

              {/* Title & Venue */}
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-ieee-blue transition-colors">
                  {evt.title}
                </h3>
                {evt.venue && (
                  <p className="text-xs text-slate-500 font-medium line-clamp-1">
                    {evt.venue}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Action Button */}
            <div
              className={`w-full py-2.5 rounded-2xl text-xs font-bold text-center transition ${
                isRegister
                  ? "text-white bg-gradient-to-r from-[#00629b] to-[#0072ce] shadow-md"
                  : "text-ieee-blue bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/90 group-hover:text-ieee-dark"
              }`}
            >
              {isRegister ? "Register Now ↗" : "View Event Summary"}
            </div>
          </div>
        );
      }}
      accessibleFallback={
        <ul className="sr-only">
          {events.map((evt) => (
            <li key={evt._id}>
              <button type="button" onClick={() => onSelectEvent(evt)}>
                <Calendar className="inline w-3 h-3" /> {evt.title} —{" "}
                {new Date(evt.eventDate).toLocaleDateString()}
              </button>
            </li>
          ))}
        </ul>
      }
    />
  );
};
