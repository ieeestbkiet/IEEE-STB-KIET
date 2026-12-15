'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Share2,
  Calendar,
  Video,
  Users,
  DollarSign,
  BookOpen,
  Award,
  ClipboardList,
  Shield,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CardGlow } from '../CardGlow';
import { SocialWorkspace } from './SocialWorkspace';
import { EventsWorkspace } from './EventsWorkspace';
import { ExpertTalksWorkspace } from './ExpertTalksWorkspace';
import { MembersWorkspace } from './MembersWorkspace';
import { SponsorsWorkspace } from './SponsorsWorkspace';
import { ResearchWorkspace } from './ResearchWorkspace';
import { PublicationsWorkspace } from './PublicationsWorkspace';
import { DignitariesWorkspace } from './DignitariesWorkspace';
import { FormsWorkspace } from './FormsWorkspace';
import { SiteContentWorkspace } from './SiteContentWorkspace';
import { AdminControlsWorkspace } from './AdminControlsWorkspace';

interface WorkspaceTab {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
  render: () => React.ReactNode;
}

/**
 * Role-filtered Sub-Admin Control Center embedded directly inside /dashboard.
 */
export const SubAdminControlCenter: React.FC = () => {
  const { isSuperAdmin, role, hasPermission } = useAuth();

  const tabs: WorkspaceTab[] = useMemo(
    () =>
      [
        {
          key: 'social_posts',
          label: "What's Happening at IEEE",
          icon: Share2,
          visible: isSuperAdmin || hasPermission('social_posts', 'view'),
          render: () => <SocialWorkspace />,
        },
        {
          key: 'events',
          label: 'Events',
          icon: Calendar,
          visible: isSuperAdmin || hasPermission('events', 'view'),
          render: () => <EventsWorkspace />,
        },
        {
          key: 'expert_talks',
          label: 'Expert Talks',
          icon: Video,
          visible: isSuperAdmin || hasPermission('expert_talks', 'view'),
          render: () => <ExpertTalksWorkspace />,
        },
        {
          key: 'members',
          label: 'Members & Team',
          icon: Users,
          visible: isSuperAdmin || hasPermission('members', 'view'),
          render: () => <MembersWorkspace />,
        },
        {
          key: 'sponsors',
          label: 'Sponsors',
          icon: DollarSign,
          visible: isSuperAdmin || hasPermission('sponsors', 'view'),
          render: () => <SponsorsWorkspace />,
        },
        {
          key: 'research_papers',
          label: 'Research Papers',
          icon: BookOpen,
          visible: isSuperAdmin || hasPermission('research_papers', 'view'),
          render: () => <ResearchWorkspace />,
        },
        {
          key: 'publications',
          label: 'Magazines & PDFs',
          icon: FileText,
          visible: isSuperAdmin || hasPermission('publications', 'view'),
          render: () => <PublicationsWorkspace />,
        },
        {
          key: 'forms',
          label: 'Forms & Responses',
          icon: ClipboardList,
          visible: isSuperAdmin || hasPermission('recruitment', 'view'),
          render: () => <FormsWorkspace />,
        },
        {
          key: 'dignitaries',
          label: 'Dignitaries',
          icon: Award,
          visible: isSuperAdmin || hasPermission('dignitaries', 'view'),
          render: () => <DignitariesWorkspace />,
        },
        {
          key: 'site_content',
          label: 'Site Content',
          icon: FileText,
          visible: isSuperAdmin || hasPermission('site_content', 'view'),
          render: () => <SiteContentWorkspace />,
        },
        {
          key: 'admin_controls',
          label: 'Roles & Notices',
          icon: Shield,
          visible: isSuperAdmin,
          render: () => <AdminControlsWorkspace />,
        },
      ].filter((t) => t.visible),
    [isSuperAdmin, role, hasPermission]
  );

  const [activeKey, setActiveKey] = useState<string>('');

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.key === activeKey)) {
      setActiveKey(tabs[0].key);
    }
  }, [tabs, activeKey]);

  if (!isSuperAdmin && !role) {
    return null;
  }

  const activeTab = tabs.find((t) => t.key === activeKey) || tabs[0] || null;

  return (
    <div
      id="subadmin-control-center"
      className="relative neu-card-lg rounded-3xl p-6 sm:p-8 bg-[#e8edf5] border border-white/80 space-y-6"
    >
      <CardGlow />
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-300/50">
        <div>
          <span className="neu-pill-active text-ieee-blue text-[10px] font-extrabold uppercase tracking-widest px-3 py-1">
            {isSuperAdmin ? 'Super Admin Controls' : `Role: ${role?.name}`}
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-2">
            Branch Management Workspace
          </h2>
        </div>
      </div>

      {tabs.length === 0 ? (
        <p className="text-xs text-slate-500 py-4">
          No section permissions are enabled on your role yet. Contact the Super Administrator.
        </p>
      ) : (
        <>
          {/* Permission-filtered workspace switcher */}
          <div className="flex flex-wrap items-center gap-2.5" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab?.key === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveKey(tab.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${
                    isSelected
                      ? 'neu-btn-primary text-white shadow'
                      : 'neu-btn text-slate-700 hover:text-ieee-blue'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Workspace Content */}
          <div className="pt-2">{activeTab?.render()}</div>
        </>
      )}
    </div>
  );
};
