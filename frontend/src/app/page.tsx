'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  ArrowRight,
  Calendar,
  Quote,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Share2,
  Users,
  BookOpen,
  DollarSign,
  UserPlus,
  Bell,
  Instagram,
  MapPin,
  Mail,
} from 'lucide-react';
import { fetcher } from '../lib/api';
import { SectionHeader } from '../components/SectionHeader';
import { EmptyState } from '../components/EmptyState';
import { HeroScrollShowcase } from '../components/HeroScrollShowcase';
import { ScrollReveal, ScrollStoryRail, StoryStep } from '../components/ScrollReveal';
import { CoreLeadCard, RegularMemberCard } from '../components/TeamCards';
import { EventModal } from '../components/EventModal';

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
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);

  // Core site configuration & content
  const { data: contentData } = useSWR('/content', fetcher, { revalidateOnFocus: true });
  const { data: sectionsData } = useSWR('/sections', fetcher, { revalidateOnFocus: true });

  // Priority Sections Data: Events -> Social -> Team -> Research -> Sponsors -> Join -> Dignitaries
  const { data: upcomingEventsRes } = useSWR('/events?status=upcoming&limit=3', fetcher, { revalidateOnFocus: true });
  const { data: pastEventsRes } = useSWR('/events?status=past&limit=3', fetcher, { revalidateOnFocus: true });
  const { data: socialRes } = useSWR('/social?limit=4', fetcher, { revalidateOnFocus: true });
  const { data: membersRes } = useSWR('/members', fetcher, { revalidateOnFocus: true });
  const { data: researchRes } = useSWR('/research', fetcher, { revalidateOnFocus: true });
  const { data: sponsorsRes } = useSWR('/sponsors', fetcher, { revalidateOnFocus: true });
  const { data: driveRes } = useSWR('/recruitment/drive', fetcher, { revalidateOnFocus: true });
  const { data: dignitariesRes } = useSWR('/dignitaries', fetcher, { revalidateOnFocus: true });

  const dict = contentData?.dictionary || {};
  const heroContent = dict.hero || {};
  const aboutContent = dict.about || {};
  const highlightsContent = dict.highlights || {};

  const sectionsList = sectionsData?.data || [];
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

  // Derived data lists
  const upcomingEvents = upcomingEventsRes?.data || [];
  const pastEvents = pastEventsRes?.data || [];
  const events = upcomingEvents.length > 0 ? upcomingEvents : pastEvents;
  const showingUpcoming = upcomingEvents.length > 0;

  const socialPosts = socialRes?.data || [];
  const coreTeam = (membersRes?.grouped?.core_team || []).slice(0, 4);
  const regularMembers = [
    ...(membersRes?.grouped?.regular_member || []),
    ...(membersRes?.grouped?.content_member || []),
  ].slice(0, 4);
  const totalMembersCount =
    (membersRes?.grouped?.core_team?.length || 0) +
    (membersRes?.grouped?.regular_member?.length || 0) +
    (membersRes?.grouped?.content_member?.length || 0);

  const papers = (researchRes?.data || []).slice(0, 3);
  const sponsors = sponsorsRes?.data || [];
  const isRecruitmentOpen = Boolean(driveRes?.isOpen);
  const activeDrive = driveRes?.data;
  const dignitaries = dignitariesRes?.data || [];

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const storySteps: StoryStep[] = useMemo(() => {
    const steps: StoryStep[] = [];
    if (isSectionVisible('hero')) steps.push({ id: 'home', label: 'Home' });
    if (isSectionVisible('events')) steps.push({ id: 'events', label: 'Events' });
    if (isSectionVisible('social')) steps.push({ id: 'social', label: 'Social' });
    if (isSectionVisible('team')) steps.push({ id: 'team', label: 'Team' });
    if (isSectionVisible('research')) steps.push({ id: 'research', label: 'Research' });
    if (isSectionVisible('sponsors')) steps.push({ id: 'sponsors', label: 'Sponsors' });
    if (isSectionVisible('recruitment')) steps.push({ id: 'join', label: 'Join Team' });
    return steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionsList]);

  return (
    <div className="flex flex-col min-h-screen bg-[#e8edf5]">
      <ScrollStoryRail steps={storySteps} />

      {/* ===================================================================== */}
      {/* 1. HOME HERO SHOWCASE (Full-screen Photo -> Docks at top on scroll)   */}
      {/* ===================================================================== */}
      {isSectionVisible('hero') && (
        <HeroScrollShowcase
          photoUrl={heroContent.hero_image || DEFAULT_HERO_PHOTO}
          badgeText={heroContent.badge_text || 'IEEE Student Branch KIET'}
          headline={heroContent.headline || 'Empowering Technical Innovation & Leadership'}
          subtitle={
            heroContent.subtitle ||
            'KIET Group of Institutions Student Branch. Driving excellence across research, engineering, and student development.'
          }
          primaryCta={heroContent.primary_cta || 'Explore Events'}
          secondaryCta={heroContent.secondary_cta || 'Join Branch'}
          onExploreClick={() => scrollToId('events')}
          onJoinClick={() => scrollToId('join')}
        />
      )}

      {/* ===================================================================== */}
      {/* 2. EVENTS SECTION                                                     */}
      {/* ===================================================================== */}
      {isSectionVisible('events') && (
        <section id="events" className="scroll-mt-20 py-20 border-b border-white/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {events.map((evt: any, idx: number) => (
                  <ScrollReveal key={evt._id} variant="fade-scale" delay={idx * 100}>
                    <div className="h-full rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 overflow-hidden flex flex-col justify-between hover:shadow-[10px_10px_22px_#c5d0e0,-10px_-10px_22px_#ffffff] hover:-translate-y-1 transition-all duration-300">
                      <div>
                        {evt.coverImage ? (
                          <div className="h-52 w-full p-3 pb-0">
                            <div className="w-full h-full rounded-2xl overflow-hidden relative shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={evt.coverImage}
                                alt={evt.title}
                                className="w-full h-full object-cover object-top"
                              />
                              <span className="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#e8edf5]/90 text-slate-800 backdrop-blur-sm border border-white/80 shadow-sm">
                                {evt.status === 'past' ? 'Conducted' : evt.status}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-32 w-full flex items-center justify-center text-slate-400">
                            <Calendar className="w-8 h-8" />
                          </div>
                        )}

                        <div className="p-6 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ieee-blue">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#e8edf5] shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff]">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{new Date(evt.eventDate).toLocaleDateString()}</span>
                            </span>
                            {evt.venue && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-[180px]">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span className="truncate">{evt.venue}</span>
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug">
                            {evt.title}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                            {evt.description}
                          </p>
                        </div>
                      </div>

                      <div className="p-6 pt-0">
                        {evt.registrationLink && evt.status !== 'past' ? (
                          <a
                            href={evt.registrationLink}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-3 rounded-xl text-xs font-bold text-white neu-btn-primary text-center block transition shadow-md"
                          >
                            Register Now ↗
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedEvent(evt)}
                            className="w-full py-3 rounded-xl text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[4px_4px_8px_#c5d0e0,-4px_-4px_8px_#ffffff] text-center block hover:text-ieee-dark border border-white/80 transition"
                          >
                            View Event Summary
                          </button>
                        )}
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
      {/* 3. SOCIAL MEDIA SECTION                                               */}
      {/* ===================================================================== */}
      {isSectionVisible('social') && (
        <section id="social" className="scroll-mt-20 py-20 border-b border-white/80">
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
                {socialPosts.map((post: any, idx: number) => (
                  <ScrollReveal key={post._id} variant="fade-scale" delay={idx * 90}>
                    <div className="h-full p-4 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between group">
                      <div>
                        <div className="h-52 w-full rounded-2xl overflow-hidden bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.imageUrl}
                            alt={post.caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <div className="p-3">
                          <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                            {post.caption}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 pt-0">
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff] border border-white/80"
                        >
                          <span>View on {post.platform}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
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
      {/* 4. TEAM SECTION (Executive Core Leads + Regular Members Preview)      */}
      {/* ===================================================================== */}
      {isSectionVisible('team') && (
        <section id="team" className="scroll-mt-20 py-20 border-b border-white/80">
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
                    label={`View Full Team (${totalMembersCount || 'All'})`}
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
                        <Link
                          href="/team"
                          className="text-xs font-bold text-ieee-blue hover:underline flex items-center gap-1"
                        >
                          <span>All Leads</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </ScrollReveal>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                      {coreTeam.map((member: any, idx: number) => (
                        <ScrollReveal key={member._id} variant="fade-scale" delay={idx * 100}>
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
                        <Link
                          href="/team"
                          className="text-xs font-bold text-ieee-blue hover:underline flex items-center gap-1"
                        >
                          <span>Meet All Members</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </ScrollReveal>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
                      {regularMembers.map((member: any, idx: number) => (
                        <ScrollReveal key={member._id} variant="fade-up" delay={idx * 90}>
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
      {isSectionVisible('research') && (
        <section id="research" className="scroll-mt-20 py-20 border-b border-white/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
                <SectionHeader
                  badge="Scholarly Impact"
                  title={getSectionTitle('research', 'Research & Publications')}
                  subtitle={getSectionSubtitle('research', 'Peer-reviewed IEEE papers and technical literature by branch researchers')}
                  centered={false}
                />
                <div className="mb-12">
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
                    <div className="h-full neu-card rounded-3xl p-6 border border-white/70 flex flex-col justify-between space-y-4 hover:-translate-y-1 transition-all duration-300">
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

                      {paper.paperUrl && (
                        <a
                          href={paper.paperUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="neu-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-ieee-blue hover:text-ieee-dark transition"
                        >
                          <span>Read Paper</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 6. SPONSORS SECTION                                                   */}
      {/* ===================================================================== */}
      {isSectionVisible('sponsors') && (
        <section id="sponsors" className="scroll-mt-20 py-20 border-b border-white/80">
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
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 items-center">
                {sponsors.map((sp: any, idx: number) => (
                  <ScrollReveal key={sp._id} variant="fade-scale" delay={idx * 60}>
                    <div className="p-5 rounded-2xl bg-[#e8edf5] shadow-[5px_5px_12px_#c5d0e0,-5px_-5px_12px_#ffffff] border border-white/80 flex items-center justify-center h-24 hover:shadow-[7px_7px_15px_#c5d0e0,-7px_-7px_15px_#ffffff] transition">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sp.logoUrl}
                        alt={sp.name}
                        className="max-h-12 max-w-full object-contain filter grayscale hover:grayscale-0 transition"
                      />
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 7. JOIN TEAM / RECRUITMENT SECTION                                    */}
      {/* ===================================================================== */}
      {isSectionVisible('recruitment') && (
        <section id="join" className="scroll-mt-20 py-20 border-b border-white/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <SectionHeader
                badge="Be Part of IEEE"
                title={getSectionTitle('recruitment', 'Join Our Branch & Team')}
                subtitle={getSectionSubtitle(
                  'recruitment',
                  'Grow with the global engineering community through leadership, research, and hands-on projects.'
                )}
              />
            </ScrollReveal>

            <ScrollReveal variant="fade-scale" delay={120}>
              <div className="neu-card rounded-3xl p-8 sm:p-12 border border-white/70 text-center space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c4d0e0,inset_-3px_-3px_6px_#ffffff] text-ieee-blue flex items-center justify-center mx-auto">
                  {isRecruitmentOpen ? (
                    <UserPlus className="w-8 h-8 text-ieee-blue" />
                  ) : (
                    <Bell className="w-8 h-8 text-ieee-blue" />
                  )}
                </div>

                <div>
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-widest neu-pill px-3.5 py-1 inline-block mb-3 ${
                      isRecruitmentOpen ? 'text-emerald-700' : 'text-amber-800'
                    }`}
                  >
                    {isRecruitmentOpen ? 'Induction Drive Open' : 'Membership Drive Status'}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {isRecruitmentOpen
                      ? activeDrive?.title || 'Recruitment Applications Are Open!'
                      : 'Ready to Shape Technology with IEEE-STB KIET?'}
                  </h3>
                  <p className="mt-3 text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                    {isRecruitmentOpen
                      ? activeDrive?.description ||
                        'Apply now to join our technical, management, research, design, or PR teams.'
                      : 'Explore open domains, stay connected for the next induction drive, or join the IEEE global network today.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  <Link
                    href="/recruitment"
                    className="neu-btn-primary px-7 py-3.5 rounded-2xl text-xs sm:text-sm font-bold text-white inline-flex items-center gap-2 shadow-md transition"
                  >
                    <span>{isRecruitmentOpen ? 'Apply to Join Team' : 'Check Recruitment Portal'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/social"
                    className="neu-btn px-7 py-3.5 rounded-2xl text-xs sm:text-sm font-bold text-slate-700 hover:text-ieee-blue inline-flex items-center gap-2 transition"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Follow Updates</span>
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 8. INSTITUTIONAL DIGNITARIES (Preserved at #dignitaries)              */}
      {/* ===================================================================== */}
      {isSectionVisible('dignitaries') && dignitaries.length > 0 && (
        <section id="dignitaries" className="scroll-mt-20 py-20 border-b border-white/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal variant="fade-up">
              <SectionHeader
                badge="Institutional Leadership"
                title={getSectionTitle('dignitaries', 'Our Honorable Dignitaries')}
                subtitle={getSectionSubtitle('dignitaries', 'Guiding Vision & Mentorship')}
              />
            </ScrollReveal>

            <div
              className={`grid grid-cols-1 md:grid-cols-2 gap-8 justify-center ${
                dignitaries.length >= 3 ? 'lg:grid-cols-3' : 'max-w-4xl mx-auto'
              }`}
            >
              {dignitaries.map((dig: any, idx: number) => (
                <ScrollReveal key={dig._id} variant="fade-scale" delay={idx * 100}>
                  <div className="h-full p-6 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between hover:shadow-[10px_10px_22px_#c5d0e0,-10px_-10px_22px_#ffffff] transition-all">
                    <div>
                      <div className="flex items-center gap-4 mb-4">
                        {dig.photoUrl ? (
                          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#e8edf5] p-1 shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] shrink-0 border border-white/80">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={dig.photoUrl}
                              alt={dig.name}
                              className="w-full h-full object-cover object-top rounded-xl"
                            />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-2xl bg-[#e8edf5] shadow-[5px_5px_12px_#c5d0e0,-5px_-5px_12px_#ffffff] text-ieee-blue font-bold flex items-center justify-center shrink-0 text-xl border border-white/80">
                            {dig.name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-slate-900">{dig.name}</h3>
                          <p className="text-xs font-semibold text-ieee-blue">{dig.designation}</p>
                          {dig.institution && (
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">{dig.institution}</p>
                          )}
                          {dig.email && (
                            <a
                              href={`mailto:${dig.email}`}
                              className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 hover:text-ieee-blue font-medium mt-1.5 transition"
                            >
                              <Mail className="w-3 h-3 text-ieee-blue shrink-0" />
                              <span className="truncate">{dig.email}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {dig.quote && (
                        <div className="p-4 bg-[#e8edf5] rounded-2xl text-xs italic text-slate-600 flex items-start gap-2.5 shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60">
                          <Quote className="w-4 h-4 text-ieee-blue shrink-0 mt-0.5" />
                          <p className="leading-relaxed">&quot;{dig.quote}&quot;</p>
                        </div>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 9. ABOUT OUR BRANCH & HIGHLIGHTS                                      */}
      {/* ===================================================================== */}
      {isSectionVisible('about') && (
        <section id="about" className="scroll-mt-20 py-20 border-b border-white/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <ScrollReveal variant="slide-left">
                <div className="p-8 sm:p-10 rounded-3xl bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80">
                  <span className="inline-block px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#e8edf5] text-ieee-blue shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] border border-white/80 mb-4">
                    {aboutContent.badge || 'About Our Branch'}
                  </span>
                  <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    {aboutContent.section_title || 'Advancing Technology for Humanity'}
                  </h2>
                  <p className="mt-4 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {aboutContent.description ||
                      'IEEE Student Branch at KIET Group of Institutions is dedicated to cultivating technical excellence, research capability, and leadership among students through workshops, hackathons, and global networking opportunities.'}
                  </p>

                  {(aboutContent.point_1 || aboutContent.point_2) && (
                    <div className="mt-6 space-y-3 text-xs text-slate-700">
                      {aboutContent.point_1 && (
                        <div className="flex items-center gap-2.5">
                          <div className="p-1 rounded-lg bg-[#e8edf5] shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff]">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          </div>
                          <span className="font-medium">{aboutContent.point_1}</span>
                        </div>
                      )}
                      {aboutContent.point_2 && (
                        <div className="flex items-center gap-2.5">
                          <div className="p-1 rounded-lg bg-[#e8edf5] shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff]">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          </div>
                          <span className="font-medium">{aboutContent.point_2}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-8">
                    <Link
                      href="/team"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-ieee-blue bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] hover:shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff] border border-white/80 transition"
                    >
                      <span>{aboutContent.cta_text || 'Meet Our Core Team & Leads'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </ScrollReveal>

              {(highlightsContent.members_count ||
                highlightsContent.events_count ||
                highlightsContent.papers_count ||
                highlightsContent.awards_count) && (
                <ScrollReveal variant="slide-right">
                  <div className="grid grid-cols-2 gap-6">
                    {[
                      { val: highlightsContent.members_count, label: 'Student Members' },
                      { val: highlightsContent.events_count, label: 'Events & Workshops' },
                      { val: highlightsContent.papers_count, label: 'Research Publications' },
                      { val: highlightsContent.awards_count, label: 'Section Awards' },
                    ]
                      .filter((m) => m.val)
                      .map((metric) => (
                        <div
                          key={metric.label}
                          className="p-7 rounded-3xl bg-[#e8edf5] shadow-[6px_6px_14px_#c5d0e0,-6px_-6px_14px_#ffffff] border border-white/80 text-center"
                        >
                          <p className="text-3xl sm:text-4xl font-black text-ieee-blue">{metric.val}</p>
                          <p className="text-xs font-semibold text-slate-600 mt-2">{metric.label}</p>
                        </div>
                      ))}
                  </div>
                </ScrollReveal>
              )}
            </div>
          </div>
        </section>
      )}

      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
