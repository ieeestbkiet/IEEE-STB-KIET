export const FULL_PERMS = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  publish: true,
};

export const ALL_ROLE_SECTIONS = [
  'site_content',
  'section_config',
  'dignitaries',
  'members',
  'events',
  'expert_talks',
  'activities',
  'research_papers',
  'social_posts',
  'sponsors',
  'recruitment',
  'certificates',
  'dev_corner',
  'audit_logs',
  'subadmins',
  'roles',
] as const;

export interface RoleTemplateDef {
  name: string;
  description: string;
  permissions: Record<string, typeof FULL_PERMS>;
}

/**
 * Authoritative role templates shared across seeding and Core Lead assignment scripts
 * so running either script preserves expert_talks, research_papers, and all lead privileges.
 */
export const CORE_ROLE_TEMPLATES: RoleTemplateDef[] = [
  {
    name: 'Research Lead',
    description: 'Manages research papers publication and literature records',
    permissions: {
      research_papers: { ...FULL_PERMS },
    },
  },
  {
    name: 'Membership Lead',
    description: 'Manages membership directory, member details, and registration forms',
    permissions: {
      recruitment: { ...FULL_PERMS },
      members: { ...FULL_PERMS },
      events: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Secretary & Chairperson',
    description:
      'Executive branch oversight for events, expert talks, social feed, dignitaries, sponsors, and team members',
    permissions: {
      events: { ...FULL_PERMS },
      activities: { ...FULL_PERMS },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      dignitaries: { view: true, create: true, edit: true, delete: false, publish: true },
      members: { ...FULL_PERMS },
      sponsors: { view: true, create: true, edit: true, delete: false, publish: true },
      research_papers: { view: true, create: false, edit: false, delete: false, publish: false },
      social_posts: { view: true, create: true, edit: true, delete: false, publish: true },
    },
  },
  {
    name: 'Marketing Head',
    description: 'Manages "What\'s Happening at IEEE" social updates, expert talks, and event outreach',
    permissions: {
      social_posts: { ...FULL_PERMS },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      events: { view: true, create: true, edit: true, delete: false, publish: true },
      sponsors: { view: true, create: true, edit: true, delete: false, publish: true },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Social Media Head',
    description: 'Manages "What\'s Happening at IEEE" social media insights and expert talk highlights',
    permissions: {
      social_posts: { ...FULL_PERMS },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      events: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Technical Advisor',
    description: 'Guides technical events, expert talks, activities, research publications, and member records',
    permissions: {
      events: { view: true, create: true, edit: true, delete: false, publish: true },
      activities: { view: true, create: true, edit: true, delete: false, publish: true },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      research_papers: { ...FULL_PERMS },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Treasurer',
    description: 'Manages branch sponsors, funding partnerships, and views event & member records',
    permissions: {
      sponsors: { ...FULL_PERMS },
      events: { view: true, create: false, edit: true, delete: false, publish: false },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Management Head',
    description: 'Manages event operations, expert talks, activities, sponsor coordination, and member view',
    permissions: {
      events: { ...FULL_PERMS },
      activities: { ...FULL_PERMS },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      sponsors: { view: true, create: true, edit: true, delete: false, publish: true },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
  {
    name: 'Graphics Head',
    description:
      'Manages visual banners, "What\'s Happening at IEEE" social posts, event creatives, and views member directory',
    permissions: {
      social_posts: { ...FULL_PERMS },
      events: { view: true, create: true, edit: true, delete: false, publish: true },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      site_content: { view: true, create: false, edit: true, delete: false, publish: true },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
];

export const buildSuperAdminPermissions = (): Record<string, typeof FULL_PERMS> => {
  const perms: Record<string, typeof FULL_PERMS> = {};
  for (const sec of ALL_ROLE_SECTIONS) {
    perms[sec] = { ...FULL_PERMS };
  }
  return perms;
};
