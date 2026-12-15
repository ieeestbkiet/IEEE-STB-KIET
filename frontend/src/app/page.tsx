'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import {
  Calendar,
  Quote,
  ChevronRight,
  ExternalLink,
  Share2,
  Users,
  BookOpen,
  DollarSign,
  Mail,
  Linkedin,
  Download,
} from 'lucide-react';
import { fetcher, api } from '../lib/api';
import { asArray, safeExternalUrl } from '../lib/format';
import { SectionHeader } from '../components/SectionHeader';
import { EmptyState } from '../components/EmptyState';
import { HeroScrollShowcase } from '../components/HeroScrollShowcase';
import { ScrollReveal } from '../components/ScrollReveal';
import { CoreLeadCard, RegularMemberCard } from '../components/TeamCards';
import { EventModal } from '../components/EventModal';
import { CardGlow } from '../components/CardGlow';
import { FallbackImage } from '../components/FallbackImage';
import { ExpertTalksSection } from '../components/ExpertTalksSection';
import { ActiveFormsSection } from '../components/ActiveFormsSection';
import { SubmitResearchModal } from '../components/SubmitResearchModal';
import { ResearchDetailsModal } from '../components/ResearchDetailsModal';
import { FlipbookModal, PublicMagazine, resolvePublicationPdfUrl } from '../components/FlipbookModal';
import { formatSafeDate } from '../lib/format';

const DEFAULT_HERO_PHOTO =
  'https://res.cloudinary.com/v1ap4ymi/image/upload/v1796162370/hero/ieee_branch_hero.jpg';

const SectionActionButton: React.FC<{ href: string; label: string }> = ({ href, label }) => (
  <Link
    href={href}
    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] border border-white/80 hover:shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] transition shrink-0"
  >
    <span>{label}</span>
    <ChevronRight className="w-4 h-4" />
  </Link>
);

export default function HomePage() {
  const router = useRouter();
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<any | null>(null);
  const [isSubmitResearchOpen, setIsSubmitResearchOpen] = useState(false);
  const [activeMagazine, setActiveMagazine] = useState<PublicMagazine | null>(null);

  // Core site configuration & content
  const { data: contentData } = useSWR('/content', fetcher, { revalidateOnFocus: true });
  const { data: sectionsData } = useSWR('/sections', fetcher, { revalidateOnFocus: true });

  // Priority Sections Data: Events -> Social -> Team -> Research -> Sponsors -> Dignitaries
  const { data: upcomingEventsRes } = useSWR('/events?status=upcoming&limit=3', fetcher, { revalidateOnFocus: true });
  const { data: pastEventsRes } = useSWR('/events?status=past&limit=3', fetcher, { revalidateOnFocus: true });
  const { data: socialRes } = useSWR('/social?limit=4', fetcher, { revalidateOnFocus: true });
  const { data: membersRes } = useSWR('/members', fetcher, { revalidateOnFocus: true });
  const { data: researchRes } = useSWR('/research', fetcher, { revalidateOnFocus: true });
  const { data: sponsorsRes } = useSWR('/sponsors', fetcher, { revalidateOnFocus: true });
  const { data: dignitariesRes } = useSWR('/dignitaries', fetcher, { revalidateOnFocus: true });
  const { data: publicationsRes } = useSWR('/publications', fetcher, { revalidateOnFocus: true });

  const publications = asArray<PublicMagazine>(publicationsRes?.data);

  const handleOpenMagazine = (pub: PublicMagazine) => {
    setActiveMagazine(pub);
    api.post(`/publications/${pub._id}/read`, {}).catch(() => {});
  };

  const handleDownloadMagazine = (pub: PublicMagazine) => {
    api.post(`/publications/${pub._id}/download`, {}).catch(() => {});
    const resolved = resolvePublicationPdfUrl(pub.pdfUrl, pub._id);
    if (!resolved) return;
    const isProxiedOrStored = pub.pdfUrl.startsWith('/') || pub.pdfUrl.includes('drive.google.com');
    const downloadUrl = isProxiedOrStored
      ? `${resolved}${resolved.includes('?') ? '&' : '?'}download=1`
      : resolved;
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  };

  const dict = contentData?.dictionary || {};
  const heroContent = dict.hero || {};

  const sectionsList = asArray(sectionsData?.data);
  const sectionMap = useMemo(() => {
    const map = new Map<string, any>();
    sectionsList.forEach((s: any) => map.set(s.sectionKey, s));
    return map;
  }, [sectionsList]);

  const isSectionVisible = (key: string) => {
    if (!sectionMap.has(key)) return true;
    return sectionMap.get(key).isVisible;
  };

  const getSectionTitle = (key: string, defaultName: string) =>
    sectionMap.get(key)?.title || defaultName;

  const getSectionSubtitle = (key: string, defaultSub = '') =>
    sectionMap.get(key)?.subtitle || defaultSub;

  const getSectionOrder = (key: string, defaultOrder: number): number =>
    sectionMap.get(key)?.orderIndex ?? defaultOrder;

  // Derived data lists
  const upcomingEvents = asArray(upcomingEventsRes?.data);
  const pastEvents = asArray(pastEventsRes?.data);
  const events = upcomingEvents.length > 0 ? upcomingEvents : pastEvents;
  const showingUpcoming = upcomingEvents.length > 0;

  const socialPosts = asArray(socialRes?.data);
  const coreTeam = asArray(membersRes?.grouped?.core_team);
  const regularMembers = [
    ...asArray(membersRes?.grouped?.regular_member),
    ...asArray(membersRes?.grouped?.content_member),
  ];

  const papers = asArray(researchRes?.data).slice(0, 3);
  const sponsors = asArray(sponsorsRes?.data);
  const dignitaries = asArray(dignitariesRes?.data);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return false;
    const top = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    return true;
  };

  const handleExploreClick = () => {
    const candidateIds = [
      'events',
      'social',
      'team',
      'research',
      'sponsors',
      'open-forms',
      'dignitaries',
    ];
    for (const id of candidateIds) {
      if (scrollToId(id)) return;
    }
    router.push('/events');
  };

  return (
    <div className="relative flex flex-col min-h-screen bg-[#e8edf5] overflow-x-clip">
      <div className="relative z-10 flex flex-col">

      {/* ===================================================================== */}
      {/* 1. HOME HERO SHOWCASE (Full-screen Photo -> Docks at top on scroll)   */}
      {/* ===================================================================== */}
      {isSectionVisible('hero') && (() => {
        let slideUrls: string[] = [];
        if (heroContent.hero_slides) {
          try {
            const parsed = JSON.parse(String(heroContent.hero_slides));
            if (Array.isArray(parsed)) {
              slideUrls = parsed
                .filter((item: any) => item && typeof item.url === 'string' && item.url.trim())
                .sort((a: any, b: any) => (Number(a.order) || 999) - (Number(b.order) || 999))
                .map((item: any) => item.url.trim());
            }
          } catch {
            slideUrls = [];
          }
        }
        const primaryHeroPhoto = slideUrls[0] || heroContent.hero_image || DEFAULT_HERO_PHOTO;

        return (
          <div style={{ order: getSectionOrder('hero', 0) }}>
            <HeroScrollShowcase
              photoUrl={primaryHeroPhoto}
              photoUrls={slideUrls}
              badgeText={heroContent.badge_text || 'IEEE Student Branch KIET'}
              headline={heroContent.headline || 'Empowering Technical Innovation & Leadership'}
              subtitle={
                heroContent.subtitle ||
                'KIET Deemed to be University Student Branch. Driving excellence across research, engineering, and student development.'
              }
              primaryCta={heroContent.primary_cta || 'Explore Events'}
              onExploreClick={handleExploreClick}
            />
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* 2. EVENTS SECTION (Disintegrating WebGL Gallery)                      */}
      {/* ===================================================================== */}
      {isSectionVisible('events') && (
        <section
          id="events"
          style={{ order: getSectionOrder('events', 1) }}
          className="scroll-mt-20 pt-10 pb-20 border-b border-white/80 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <SectionHeader
                  badge={showingUpcoming ? "What's Next" : 'Branch Highlights'}
                  title={getSectionTitle('events', 'Events & Hackathons')}
                  subtitle={getSectionSubtitle('events', 'Workshops, Hackathons & Seminars')}
                  centered={false}
                />
                <div className="mb-12">
                  <SectionActionButton href="/events" label="Explore All Events" />
                </div>
              </div>
            </ScrollReveal>

            {events.length === 0 ? (
              <ScrollReveal variant="fade-scale">
                <EmptyState
                  icon={Calendar}
                  title="No Events Scheduled Yet"
                  description="Stay tuned! Our event team is preparing upcoming sessions and workshops."
                  actionHref="/events"
                  actionLabel="Visit Events Page"
                />
              </ScrollReveal>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {events.map((evt: any, idx: number) => (
                  <ScrollReveal key={evt._id} variant="fade-scale" delay={idx * 90}>
                    <div
                      onClick={() => setSelectedEvent(evt)}
                      className="relative h-full rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 overflow-hidden flex flex-col justify-between group cursor-pointer"
                    >
                      <CardGlow />
                      <div>
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#e8edf5] flex items-center justify-center">
                          <FallbackImage
                            src={evt.coverImage || evt.imageUrl}
                            alt={evt.title || 'IEEE Event'}
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                            fallback={<Calendar className="w-10 h-10 text-ieee-blue/60" />}
                          />
                        </div>
                        <div className="p-5 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ieee-blue">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5" />
                              {formatSafeDate(evt.eventDate)}
                            </span>
                            {evt.status && (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-slate-600 bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                                {evt.status}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug">
                            {evt.title}
                          </h3>
                          {evt.description && (
                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                              {evt.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(evt);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff] border border-white/80 hover:text-ieee-dark transition"
                        >
                          <span>View Details</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 2.5 EXPERT TALK SECTION (60-90s Guest Insights, auto-hidden if empty) */}
      {/* ===================================================================== */}
      <div style={{ order: getSectionOrder('expert_talks', 2) }}>
        <ExpertTalksSection
          title={getSectionTitle('expert_talks', 'Expert Talk')}
          subtitle={getSectionSubtitle(
            'expert_talks',
            'Candid insights with industry leaders, researchers, and IEEE mentors'
          )}
          isVisible={isSectionVisible('expert_talks')}
        />
      </div>

      {/* ===================================================================== */}
      {/* 3. SOCIAL MEDIA SECTION                                               */}
      {/* ===================================================================== */}
      {isSectionVisible('social') && (
        <section
          id="social"
          style={{ order: getSectionOrder('social', 3) }}
          className="scroll-mt-20 py-20 border-b border-white/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
                <SectionHeader
                  badge="Live Feed"
                  title={getSectionTitle('social', "What's Happening at IEEE")}
                  subtitle={getSectionSubtitle('social', 'Real-time updates from our Instagram, LinkedIn & Campus')}
                  centered={false}
                />
                <div className="mb-12">
                  <SectionActionButton href="/social" label="Open Social Hub" />
                </div>
              </div>
            </ScrollReveal>

            {socialPosts.length === 0 ? (
              <ScrollReveal variant="fade-scale">
                <EmptyState
                  icon={Share2}
                  title="Social Highlights Updating"
                  description="Catch live moments, member achievements, and announcements from our social channels."
                  actionHref="/social"
                  actionLabel="Visit Social Hub"
                />
              </ScrollReveal>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {socialPosts.map((post: any, idx: number) => {
                  const postUrl = post.postUrl ? safeExternalUrl(post.postUrl) : '#';
                  return (
                    <ScrollReveal key={post._id} variant="fade-scale" delay={idx * 90}>
                      <div className="relative h-full rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 overflow-hidden flex flex-col justify-between group">
                        <CardGlow />
                        <div>
                          <div className="aspect-[4/3] w-full overflow-hidden bg-[#e8edf5] flex items-center justify-center">
                            <FallbackImage
                              src={post.imageUrl}
                              alt={post.caption || 'IEEE Social Post'}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              fallback={<Share2 className="w-10 h-10 text-ieee-blue/60" />}
                            />
                          </div>
                          <div className="p-5 space-y-2">
                            {post.platform && (
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                                {post.platform}
                              </span>
                            )}
                            <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                              {post.caption}
                            </p>
                          </div>
                        </div>

                        {postUrl !== '#' && (
                          <div className="px-5 pb-5 pt-0">
                            <a
                              href={postUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff] border border-white/80 hover:text-ieee-dark transition"
                            >
                              <span>View on {post.platform || 'Social'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 4. TEAM SECTION (Executive Core Leads + Regular Members Preview)      */}
      {/* ===================================================================== */}
      {isSectionVisible('team') && (
        <section
          id="team"
          style={{ order: getSectionOrder('team', 4) }}
          className="scroll-mt-20 py-20 border-b border-white/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <SectionHeader
                  badge="Student Leadership"
                  title={getSectionTitle('team', 'Meet Our Branch Team')}
                  subtitle={getSectionSubtitle('team', 'Executive Council officers and active branch innovators')}
                  centered={false}
                />
                <div className="mb-12">
                  <SectionActionButton
                    href="/team"
                    label="Search Team Directory"
                  />
                </div>
              </div>
            </ScrollReveal>

            {coreTeam.length === 0 && regularMembers.length === 0 ? (
              <ScrollReveal variant="fade-scale">
                <EmptyState
                  icon={Users}
                  title="Team Directory Updating"
                  description="Student branch council officers and members will appear here soon."
                  actionHref="/team"
                  actionLabel="Open Team Directory"
                />
              </ScrollReveal>
            ) : (
              <>
                {coreTeam.length > 0 && (
                  <div className="space-y-6">
                    <ScrollReveal variant="slide-left">
                      <div className="flex items-center justify-between border-b border-slate-300/50 pb-3">
                        <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">
                          Executive Core Leads
                        </h3>
                        <span className="text-xs font-bold text-slate-500">
                          {coreTeam.length} {coreTeam.length === 1 ? 'Lead' : 'Leads'}
                        </span>
                      </div>
                    </ScrollReveal>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                      {coreTeam.map((member: any, idx: number) => (
                        <ScrollReveal key={member._id} variant="fade-scale" delay={(idx % 4) * 80}>
                          <CoreLeadCard member={member} index={idx} />
                        </ScrollReveal>
                      ))}
                    </div>
                  </div>
                )}

                {regularMembers.length > 0 && (
                  <div className="space-y-6 pt-4">
                    <ScrollReveal variant="slide-right">
                      <div className="flex items-center justify-between border-b border-slate-300/50 pb-3">
                        <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">
                          Members & Innovators
                        </h3>
                        <span className="text-xs font-bold text-slate-500">
                          {regularMembers.length} {regularMembers.length === 1 ? 'Member' : 'Members'}
                        </span>
                      </div>
                    </ScrollReveal>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
                      {regularMembers.map((member: any, idx: number) => (
                        <ScrollReveal key={member._id} variant="fade-up" delay={(idx % 4) * 80}>
                          <RegularMemberCard member={member} index={idx} />
                        </ScrollReveal>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 5. RESEARCH SECTION                                                   */}
      {/* ===================================================================== */}
      {isSectionVisible('research') && (() => {
        const researchContent = dict.research || {};
        return (
        <section
          id="research"
          style={{ order: getSectionOrder('research', 5) }}
          className="scroll-mt-20 py-20 border-b border-white/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
                <SectionHeader
                  badge={researchContent.research_badge || 'Scholarly Impact'}
                  title={getSectionTitle('research', 'Research & Publications')}
                  subtitle={getSectionSubtitle('research', 'Peer-reviewed IEEE papers and technical literature by branch researchers')}
                  centered={false}
                />
                <div className="mb-12 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSubmitResearchOpen(true)}
                    className="neu-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-ieee-blue hover:text-ieee-dark transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{researchContent.research_submit_cta || 'Submit IEEE Paper'}</span>
                  </button>
                  <SectionActionButton href="/research" label="Browse Publications" />
                </div>
              </div>
            </ScrollReveal>

            {papers.length === 0 ? (
              <ScrollReveal variant="fade-scale">
                <EmptyState
                  icon={BookOpen}
                  title="Research Archive Ready"
                  description="Verified IEEE Xplore publications and conference papers authored by our student researchers will be showcased here."
                  actionHref="/research"
                  actionLabel="Visit Research Portal"
                />
              </ScrollReveal>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {papers.map((paper: any, idx: number) => (
                  <ScrollReveal key={paper._id} variant="fade-up" delay={idx * 100}>
                    <div
                      onClick={() => setSelectedPaper(paper)}
                      className="relative h-full neu-card rounded-3xl p-6 border border-white/70 flex flex-col justify-between space-y-4 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                    >
                      <CardGlow />
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-ieee-blue neu-pill px-3 py-1">
                            {paper.year}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600 neu-pill px-3 py-1 truncate max-w-[200px]">
                            {paper.venue}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 leading-snug line-clamp-2">
                          {paper.title}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium line-clamp-2">
                          {Array.isArray(paper.authors) ? paper.authors.join(', ') : paper.authors}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPaper(paper);
                          }}
                          className="neu-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:text-ieee-blue transition"
                        >
                          <span>View Details</span>
                        </button>
                        {paper.paperUrl && safeExternalUrl(paper.paperUrl) !== '#' && (
                          <a
                            href={safeExternalUrl(paper.paperUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="neu-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-ieee-blue hover:text-ieee-dark transition"
                          >
                            <span>Read Paper</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
        );
      })()}

      {/* ===================================================================== */}
      {/* 5.5 DIGITAL MAGAZINES & PDF FLIPBOOKS                                 */}
      {/* ===================================================================== */}
      {isSectionVisible('publications') && publications.length > 0 && (() => {
        const pubContent = dict.publications || {};
        return (
        <section
          id="publications"
          style={{ order: getSectionOrder('publications', 6) }}
          className="scroll-mt-20 py-20 border-b border-white/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <SectionHeader
                badge={pubContent.publications_badge || 'Digital Library'}
                title={getSectionTitle('publications', 'Digital Magazines & Brochures')}
                subtitle={getSectionSubtitle(
                  'publications',
                  'Read our interactive flipbook editions or download the PDF'
                )}
              />
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 max-w-6xl mx-auto">
              {publications.map((pub, idx) => (
                <ScrollReveal key={pub._id} variant="fade-scale" delay={idx * 90}>
                  <div className="relative h-full rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 overflow-hidden flex flex-col justify-between group">
                    <CardGlow />
                    <div>
                      <div
                        onClick={() => handleOpenMagazine(pub)}
                        className="aspect-[3/4] w-full overflow-hidden bg-gradient-to-br from-[#001a38] via-[#002855] to-[#00629b] flex items-center justify-center cursor-pointer relative"
                      >
                        {pub.coverImageUrl ? (
                          <FallbackImage
                            src={pub.coverImageUrl}
                            alt={pub.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            fallback={<BookOpen className="w-12 h-12 text-white/70" />}
                          />
                        ) : (
                          <div className="p-6 text-center text-white space-y-3">
                            <BookOpen className="w-12 h-12 text-sky-300 mx-auto" />
                            <p className="text-sm font-extrabold line-clamp-3">{pub.title}</p>
                            {pub.edition && (
                              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                                {pub.edition}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="p-5 space-y-2">
                        {pub.edition && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                            {pub.edition}
                          </span>
                        )}
                        <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug">
                          {pub.title}
                        </h3>
                        {pub.description && (
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {pub.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-0 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenMagazine(pub)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-ieee-blue hover:bg-ieee-dark shadow-sm transition"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{pubContent.publications_read_label || 'Read Book'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadMagazine(pub)}
                        className="neu-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-ieee-blue hover:text-ieee-dark transition"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{pubContent.publications_download_label || 'PDF'}</span>
                      </button>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
        );
      })()}

      {/* ===================================================================== */}
      {/* 6. SPONSORS SECTION                                                   */}
      {/* ===================================================================== */}
      {isSectionVisible('sponsors') && (
        <section
          id="sponsors"
          style={{ order: getSectionOrder('sponsors', 7) }}
          className="scroll-mt-20 py-20 border-b border-white/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
                <SectionHeader
                  badge="Our Network"
                  title={getSectionTitle('sponsors', 'Our Partners & Sponsors')}
                  subtitle={getSectionSubtitle('sponsors', 'Industry partners and patrons supporting student innovation')}
                  centered={false}
                />
                <div className="mb-12">
                  <SectionActionButton href="/sponsors" label="View All Partners" />
                </div>
              </div>
            </ScrollReveal>

            {sponsors.length === 0 ? (
              <ScrollReveal variant="fade-scale">
                <EmptyState
                  icon={DollarSign}
                  title="Partnership Directory Updating"
                  description="Our outreach team collaborates with industry partners and technical sponsors across hackathons and summits."
                  actionHref="/sponsors"
                  actionLabel="Partner With IEEE STB"
                />
              </ScrollReveal>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-10 sm:gap-x-16 sm:gap-y-12 py-4">
                {sponsors.map((sp: any, idx: number) => {
                  const sponsorUrl = sp.websiteUrl ? safeExternalUrl(sp.websiteUrl) : '#';
                  const sponsorItem = (
                    <div className="group flex flex-col items-center justify-center text-center gap-3 px-2 py-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1">
                      <FallbackImage
                        src={sp.logoUrl}
                        alt={sp.name}
                        className="h-14 sm:h-16 w-auto max-w-[160px] object-contain opacity-85 grayscale-[25%] group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-sm"
                        fallback={
                          <div className="h-14 sm:h-16 px-4 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] flex items-center justify-center text-ieee-blue font-extrabold text-sm">
                            {(sp.name || 'S').charAt(0)}
                          </div>
                        }
                      />
                      <span className="text-sm font-bold tracking-tight text-slate-700 group-hover:text-ieee-blue transition-colors duration-300">
                        {sp.name}
                      </span>
                    </div>
                  );

                  return (
                    <ScrollReveal key={sp._id} variant="fade-up" delay={(idx % 4) * 70}>
                      {sponsorUrl !== '#' ? (
                        <a
                          href={sponsorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block focus:outline-none"
                        >
                          {sponsorItem}
                        </a>
                      ) : (
                        sponsorItem
                      )}
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 7. ACTIVE CUSTOM FORMS (Only visible on site when a form is active)   */}
      {/* ===================================================================== */}
      <div style={{ order: getSectionOrder('recruitment', 8) }}>
        <ActiveFormsSection embedded />
      </div>

      {/* ===================================================================== */}
      {/* 8. INSTITUTIONAL DIGNITARIES (Preserved at #dignitaries)              */}
      {/* ===================================================================== */}
      {isSectionVisible('dignitaries') && dignitaries.length > 0 && (
        <section
          id="dignitaries"
          style={{ order: getSectionOrder('dignitaries', 9) }}
          className="scroll-mt-20 py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <SectionHeader
                badge="Institutional Leadership"
                title={getSectionTitle('dignitaries', 'Our Honorable Dignitaries')}
                subtitle={getSectionSubtitle('dignitaries', 'Guiding Vision & Mentorship')}
              />
            </ScrollReveal>

            <div
              className={`grid gap-8 mx-auto ${
                dignitaries.length === 1
                  ? 'grid-cols-1 max-w-xs'
                  : dignitaries.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl'
              }`}
            >
              {dignitaries.map((dig: any, idx: number) => (
                <ScrollReveal key={dig._id} variant="fade-scale" delay={idx * 100}>
                  <div className="relative h-full p-5 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-center hover:shadow-[10px_10px_22px_#c5d0e0,-10px_-10px_22px_#ffffff] hover:-translate-y-1 transition-all duration-300">
                    <CardGlow />
                    <div>
                      {/* Vertical Framed Portrait */}
                      <div className="w-full h-60 rounded-2xl overflow-hidden bg-[#e8edf5] p-1.5 shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/80 mb-5">
                        <FallbackImage
                          src={dig.photoUrl}
                          alt={dig.name}
                          className="w-full h-full object-cover object-top rounded-xl"
                          fallback={
                            <div className="w-full h-full rounded-xl bg-[#e8edf5] text-ieee-blue font-black flex items-center justify-center text-4xl">
                              {(dig.name || 'D').charAt(0)}
                            </div>
                          }
                        />
                      </div>

                      <div className="px-2 space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-ieee-blue">
                          {dig.designation}
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                          {dig.name}
                        </h3>
                        {dig.academicTitle && (
                          <p className="text-xs font-semibold text-slate-700 leading-snug">
                            {dig.academicTitle}
                          </p>
                        )}
                        {dig.institution && (
                          <p className="text-xs text-slate-500 font-medium leading-relaxed">
                            {dig.institution}
                          </p>
                        )}
                      </div>

                      {dig.quote && (
                        <div className="mt-4 p-3.5 bg-[#e8edf5] rounded-2xl text-xs italic text-slate-600 flex items-start gap-2 text-left shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60">
                          <Quote className="w-4 h-4 text-ieee-blue shrink-0 mt-0.5" />
                          <p className="leading-relaxed">&quot;{dig.quote}&quot;</p>
                        </div>
                      )}
                    </div>

                    {(() => {
                      const lowerName = String(dig.name || '').toLowerCase();
                      const rawLinkedin =
                        dig.linkedinUrl ||
                        dig.socialLinks?.linkedin ||
                        (lowerName.includes('nitin')
                          ? 'https://www.linkedin.com/in/dr-nitin-kumar-saxena-b963111a/'
                          : lowerName.includes('neeraj')
                          ? 'https://www.linkedin.com/in/dr-neeraj-gupta-86538717/'
                          : '');
                      const linkedinHref = rawLinkedin ? safeExternalUrl(rawLinkedin) : '';
                      if (!dig.email && !linkedinHref) return null;

                      return (
                        <div className="mt-5 pt-3.5 border-t border-slate-300/40 w-full flex items-center justify-center gap-2">
                          {linkedinHref && (
                            <a
                              href={linkedinHref}
                              target="_blank"
                              rel="noreferrer"
                              title="LinkedIn"
                              aria-label={`${dig.name} LinkedIn`}
                              className="neu-btn p-1.5 rounded-xl text-slate-500 hover:text-ieee-blue transition"
                            >
                              <Linkedin className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {dig.email && (
                            <a
                              href={`mailto:${dig.email}`}
                              title={dig.email}
                              aria-label={`Email ${dig.name}`}
                              className="neu-btn p-1.5 rounded-xl text-slate-500 hover:text-ieee-blue transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 9. ACTIVE IEEE CHAPTERS & AFFINITIES AT KIET                          */}
      {/* ===================================================================== */}
      {isSectionVisible('chapters') && (() => {
        const chaptersContent = dict.chapters || {};
        return (
          <section
            id="chapters"
            style={{ order: getSectionOrder('chapters', 10) }}
            className="scroll-mt-20 py-20 border-t border-white/80"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <ScrollReveal variant="fade-up">
                <SectionHeader
                  badge={chaptersContent.chapters_badge || 'Active Chapters & Affinities'}
                  title={getSectionTitle('chapters', 'IEEE Chapters at KIET')}
                  subtitle={getSectionSubtitle(
                    'chapters',
                    'IEEE Student Branch at KIET is successfully running from 18 September 2025 and presently has active chapters, including IEEE Signal Processing Society (SPS) and IEEE Women in Engineering (WIE).'
                  )}
                />
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7 max-w-6xl mx-auto">
                <ScrollReveal variant="fade-scale" delay={0}>
                  <div className="relative h-full p-6 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between">
                    <CardGlow />
                    <div className="space-y-2.5">
                      <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                        Student Branch
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {chaptersContent.chapters_branch_name || 'KIET Group Of Institutions'}
                      </h3>
                      <p className="text-xs font-mono font-bold text-ieee-blue">
                        Branch Code: {chaptersContent.chapters_branch_code || 'STB11398'}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {chaptersContent.chapters_branch_desc ||
                          'Running actively since 18 September 2025, driving technical innovation, research, and student leadership.'}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>

                <ScrollReveal variant="fade-scale" delay={90}>
                  <div className="relative h-full p-6 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between">
                    <CardGlow />
                    <div className="space-y-2.5">
                      <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                        KIET Affinities
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {chaptersContent.chapters_wie_name || 'KIET Group Of Institutions, WIE'}
                      </h3>
                      <p className="text-xs font-mono font-bold text-ieee-blue">
                        Affinity Code: {chaptersContent.chapters_wie_code || 'SBA11398'}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {chaptersContent.chapters_wie_desc ||
                          'IEEE Women in Engineering (WIE) Affinity Group empowering women engineers and technologists at KIET.'}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>

                <ScrollReveal variant="fade-scale" delay={180}>
                  <div className="relative h-full p-6 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between">
                    <CardGlow />
                    <div className="space-y-3">
                      <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_4px_#c5d0e0,-2px_-2px_4px_#ffffff] border border-white/80">
                        Student Branch Chapters
                      </span>
                      <div className="space-y-2.5">
                        <div className="p-3 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/60">
                          <p className="text-xs font-extrabold text-slate-900">
                            {chaptersContent.chapters_cis_name || '1. KIET Group Of Institutions, CIS11'}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-ieee-blue mt-0.5">
                            {chaptersContent.chapters_cis_code || 'SBC11398'}
                          </p>
                        </div>
                        <div className="p-3 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/60">
                          <p className="text-xs font-extrabold text-slate-900">
                            {chaptersContent.chapters_sps_name || '2. KIET Group Of Institutions, SP01'}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-ieee-blue mt-0.5">
                            {chaptersContent.chapters_sps_code || 'SBC11398A · Signal Processing Society (SPS)'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              <div className="mt-10 flex justify-center">
                <a
                  href={
                    chaptersContent.chapters_linkedin_url ||
                    'https://www.linkedin.com/in/ieee-stb-kiet-664263433/'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-btn inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-extrabold text-ieee-blue hover:text-ieee-dark transition"
                >
                  <Linkedin className="w-4 h-4" />
                  <span>More Details on KIET IEEE Student Branch LinkedIn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </section>
        );
      })()}
      </div>

      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      <ResearchDetailsModal paper={selectedPaper} onClose={() => setSelectedPaper(null)} />
      <SubmitResearchModal
        isOpen={isSubmitResearchOpen}
        onClose={() => setIsSubmitResearchOpen(false)}
      />
      <FlipbookModal
        publication={activeMagazine}
        onClose={() => setActiveMagazine(null)}
        onDownload={handleDownloadMagazine}
      />
    </div>
  );
}
