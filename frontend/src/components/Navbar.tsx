'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useSWR from 'swr';
import { fetcher, api } from '../lib/api';
import { asArray } from '../lib/format';
import { FallbackImage } from './FallbackImage';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolledDown, setScrolledDown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api
      .get('/connect-team/inbox')
      .then((res) => {
        if (res?.success && res?.data) {
          setUnreadCount(Number(res.data.unreadCount || 0));
        }
      })
      .catch(() => {});
  }, [user, pathname]);

  useEffect(() => {
    if (!isHome) {
      setScrolledDown(true);
      return;
    }

    const onScroll = () => {
      const passed = window.scrollY > 40;
      setScrolledDown((prev) => (prev === passed ? prev : passed));
      if (!passed) setMobileMenuOpen((prev) => (prev ? false : prev));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  // Fetch dynamic content dictionary & section visibility for navbar/branding
  const { data: contentData } = useSWR('/content', fetcher, { revalidateOnFocus: true });
  const { data: sectionsData } = useSWR('/sections', fetcher, { revalidateOnFocus: true });
  const dict = contentData?.dictionary || {};
  const navbarContent = dict.navbar || {};
  const brandingContent = dict.branding || {};

  const heroSectionConfig = asArray(sectionsData?.data).find(
    (s: any) => s.sectionKey === 'hero'
  );
  const heroHidden = heroSectionConfig ? heroSectionConfig.isVisible === false : false;
  const shouldHideOnHeroTop = isHome && !heroHidden && !scrolledDown;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const brandTitle = brandingContent.branch_name || navbarContent.brand_title || 'IEEE Student Branch';
  const branchId = brandingContent.branch_id || navbarContent.branch_id || 'STB11398';
  const collegeName = brandingContent.college_name || navbarContent.college_name || 'KIET Deemed to be University';
  const logoUrl = brandingContent.logo_url || '/logo.jpg';

  const navLinks = [
    { label: navbarContent.nav_home || 'Home', href: '/' },
    { label: navbarContent.nav_events || 'Events', href: '/events' },
    { label: navbarContent.nav_social || 'Social Hub', href: '/social' },
    { label: navbarContent.nav_team || 'Our Team', href: '/team' },
    { label: navbarContent.nav_research || 'Research', href: '/research' },
    { label: navbarContent.nav_sponsors || 'Sponsors', href: '/sponsors' },
  ];

  const headerPositionClass = isHome
    ? `fixed top-0 left-0 right-0 z-50 bg-[#e8edf5]/95 backdrop-blur-md border-b border-white/80 shadow-[0_4px_16px_#c5d0e0] transition-all duration-300 ${
        !shouldHideOnHeroTop ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`
    : 'sticky top-0 z-50 bg-[#e8edf5]/95 backdrop-blur-md border-b border-white/80 shadow-[0_4px_16px_#c5d0e0] transition-all';

  return (
    <header
      aria-hidden={shouldHideOnHeroTop ? true : undefined}
      // @ts-expect-error inert boolean attribute supported in modern browsers
      inert={shouldHideOnHeroTop ? '' : undefined}
      className={headerPositionClass}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand in tactile well */}
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="p-1.5 rounded-2xl bg-[#e8edf5] shadow-[4px_4px_8px_#c5d0e0,-4px_4px_8px_#ffffff] border border-white/80 transition-transform group-hover:scale-105">
              <FallbackImage
                src={logoUrl}
                fallbackSrc="/logo.jpg"
                alt={brandTitle}
                className="h-10 w-auto object-contain rounded-xl"
              />
            </div>
            <div>
              <span className="font-extrabold text-slate-800 text-base sm:text-lg tracking-tight block leading-tight group-hover:text-ieee-blue transition">
                {brandTitle}
              </span>
              {branchId && (
                <span className="text-[10px] text-ieee-blue font-bold tracking-wider uppercase block leading-tight">
                  Branch ID: {branchId}
                </span>
              )}
              {collegeName && (
                <span className="text-[10.5px] sm:text-[11px] text-slate-500 font-medium block leading-tight">
                  {collegeName}
                </span>
              )}
            </div>
          </Link>

          {/* Desktop Nav Links in Neumorphic container */}
          <nav className="hidden lg:flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#e8edf5] shadow-[inset_3px_3px_6px_#c5d0e0,inset_-3px_-3px_6px_#ffffff] border border-white/60">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#e8edf5] text-ieee-blue shadow-[3px_3px_6px_#c5d0e0,-3px_-3px_6px_#ffffff] font-bold border border-white/80'
                      : 'text-slate-600 hover:text-ieee-blue hover:shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action: Auth / Dashboard */}
          <div className="hidden sm:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-ieee-blue bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] hover:shadow-[2px_2px_5px_#c5d0e0,-2px_-2px_5px_#ffffff] border border-white/80 transition"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                  {unreadCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-ieee-blue text-white text-[10px] font-extrabold leading-tight">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  aria-label="Sign Out"
                  title="Sign Out"
                  className="p-2.5 rounded-xl text-slate-500 hover:text-red-500 bg-[#e8edf5] shadow-[4px_4px_8px_#c5d0e0,-4px_-4px_8px_#ffffff] hover:shadow-[inset_2px_2px_4px_#c5d0e0,inset_-2px_-2px_4px_#ffffff] border border-white/80 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center">
                <Link
                  href="/login"
                  className="px-5 py-2 text-xs font-bold text-white rounded-xl neu-btn-primary transition shadow-md"
                >
                  {navbarContent.login_button_text || 'Log In'}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2.5 rounded-xl text-slate-600 bg-[#e8edf5] shadow-[4px_4px_8px_#c5d0e0,-4px_-4px_8px_#ffffff] border border-white/80"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#e8edf5] border-t border-white/80 px-4 pt-3 pb-6 space-y-2 shadow-[0_8px_20px_#c5d0e0]">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? 'page' : undefined}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-ieee-blue hover:shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] transition"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-4 border-t border-slate-300/40 flex flex-col gap-2.5">
            {user ? (
              <div className="space-y-2">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 text-center text-xs font-bold bg-[#e8edf5] text-ieee-blue shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] rounded-xl inline-flex items-center justify-center gap-2 border border-white/80"
                >
                  <span>Member Dashboard</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-ieee-blue text-white text-[10px] font-extrabold">
                      {unreadCount} new
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 text-center text-xs text-red-600 font-semibold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full py-2.5 text-center text-xs font-bold text-white neu-btn-primary rounded-xl"
                >
                  {navbarContent.login_button_text || 'Log In'}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
