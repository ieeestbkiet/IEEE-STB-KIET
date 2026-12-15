'use client';

import React from 'react';
import { X, BookOpen, ExternalLink, Calendar, MapPin, Hash, Building2 } from 'lucide-react';
import { safeExternalUrl } from '../lib/format';

interface ResearchDetailsModalProps {
  paper: any | null;
  onClose: () => void;
}

export const ResearchDetailsModal: React.FC<ResearchDetailsModalProps> = ({ paper, onClose }) => {
  if (!paper) return null;

  const ieeeHref = paper.paperUrl ? safeExternalUrl(paper.paperUrl) : '#';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#e8edf5] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/80 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-300/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#e8edf5] shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] text-ieee-blue">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-ieee-blue">
                IEEE Research Publication
              </span>
              <p className="text-xs font-semibold text-slate-500">{paper.year}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close paper details"
            className="neu-btn p-2 rounded-xl text-slate-500 hover:text-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
            {paper.title}
          </h2>

          <p className="text-slate-700 font-semibold">
            <span className="text-slate-500">Authors: </span>
            {Array.isArray(paper.authors) ? paper.authors.join(', ') : paper.authors}
          </p>

          <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(paper.publishedIn || paper.venue) && (
              <div className="sm:col-span-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Published In
                </p>
                <p className="font-bold text-slate-900 mt-0.5">{paper.publishedIn || paper.venue}</p>
              </div>
            )}

            {paper.department && (
              <div className="sm:col-span-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-ieee-blue" /> Department
                </p>
                <p className="font-bold text-ieee-blue mt-0.5">{paper.department}</p>
              </div>
            )}

            {paper.conferenceDate && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-ieee-blue" /> Date of Conference
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{paper.conferenceDate}</p>
              </div>
            )}

            {paper.ieeeXploreDate && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Date Added to IEEE Xplore
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{paper.ieeeXploreDate}</p>
              </div>
            )}

            {paper.doi && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-ieee-blue" /> DOI
                </p>
                <p className="font-mono font-semibold text-slate-800 mt-0.5 break-all">{paper.doi}</p>
              </div>
            )}

            {paper.publisher && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Publisher
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{paper.publisher}</p>
              </div>
            )}

            {paper.conferenceLocation && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-ieee-blue" /> Conference Location
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{paper.conferenceLocation}</p>
              </div>
            )}

            {(paper.electronicIsbn || paper.podIsbn) && (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  ISBN Information
                </p>
                {paper.electronicIsbn && (
                  <p className="text-slate-700 mt-0.5">
                    <span className="font-semibold">Electronic ISBN:</span> {paper.electronicIsbn}
                  </p>
                )}
                {paper.podIsbn && (
                  <p className="text-slate-700 mt-0.5">
                    <span className="font-semibold">Print on Demand (PoD) ISBN:</span> {paper.podIsbn}
                  </p>
                )}
              </div>
            )}
          </div>

          {ieeeHref !== '#' && (
            <div className="pt-2 flex justify-end">
              <a
                href={ieeeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white bg-ieee-blue hover:bg-ieee-dark shadow-md transition"
              >
                <span>View Original Paper on IEEE Xplore</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
