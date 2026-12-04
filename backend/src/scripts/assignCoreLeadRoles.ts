import 'dotenv/config';
import mongoose from 'mongoose';
import { initFirebase, getAuth } from '../config/firebase';
import { Role } from '../models/Role';
import { User } from '../models/User';
import { Member } from '../models/Member';
import { Dignitary } from '../models/Dignitary';

const FULL_PERMS = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  publish: true,
};

const ROLE_TEMPLATES = [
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
    description: 'Executive branch oversight for events, expert talks, social feed, dignitaries, sponsors, and team members',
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
    description: 'Manages visual banners, "What\'s Happening at IEEE" social posts, event creatives, and views member directory',
    permissions: {
      social_posts: { ...FULL_PERMS },
      events: { view: true, create: true, edit: true, delete: false, publish: true },
      expert_talks: { view: true, create: true, edit: true, delete: false, publish: true },
      site_content: { view: true, create: false, edit: true, delete: false, publish: true },
      members: { view: true, create: false, edit: false, delete: false, publish: false },
    },
  },
];

const resolveRoleForDesignation = (designation: string): string => {
  const lower = designation.toLowerCase();
  if (lower.includes('membership')) return 'Membership Lead';
  if (lower.includes('chairperson') || lower.includes('secretary')) return 'Secretary & Chairperson';
  if (lower.includes('marketing')) return 'Marketing Head';
  if (lower.includes('social')) return 'Social Media Head';
  if (lower.includes('technical')) return 'Technical Advisor';
  if (lower.includes('treasurer')) return 'Treasurer';
  if (lower.includes('management')) return 'Management Head';
  if (lower.includes('graphics')) return 'Graphics Head';
  if (lower.includes('research')) return 'Research Lead';
  return 'Secretary & Chairperson';
};

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 10000 });
  initFirebase();
  const fbAuth = getAuth();

  // 1. Ensure Role Templates exist cleanly
  const roleByName = new Map<string, any>();
  for (const tpl of ROLE_TEMPLATES) {
    const roleDoc = await Role.findOneAndUpdate(
      { name: tpl.name },
      { name: tpl.name, description: tpl.description, isSystem: true, permissions: tpl.permissions },
      { upsert: true, new: true }
    );
    roleByName.set(tpl.name, roleDoc);
  }

  // Also load any existing roles (Research Lead, Social Media Head, etc.)
  const allRoles = await Role.find();
  allRoles.forEach((r) => roleByName.set(r.name, r));

  // 2. Assign sub-admin roles to all core team members
  const coreLeads = await Member.find({ tier: 'core_team', isActive: true }).sort({ orderIndex: 1 });
  console.log(`\nFound ${coreLeads.length} active core team leads:`);

  for (const lead of coreLeads) {
    const email = (lead.email || '').toLowerCase().trim();
    if (!email) {
      console.log(`⚠️ Skipping ${lead.name} (${lead.designation}) — no email configured.`);
      continue;
    }

    const targetRoleName = resolveRoleForDesignation(lead.designation);
    const targetRole = roleByName.get(targetRoleName);
    if (!targetRole) {
      console.log(`⚠️ Role '${targetRoleName}' not found for ${lead.name}`);
      continue;
    }

    let firebaseUid = `corelead-${lead._id.toString()}`;
    try {
      const fbUser = await fbAuth.getUserByEmail(email);
      firebaseUid = fbUser.uid;
    } catch {
      // Member hasn't signed in with Firebase/Google yet; authMiddleware will bind UID on first sign-in.
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        firebaseUid,
        email,
        name: lead.name,
        roleId: targetRole._id,
        isSuperAdmin: false,
        isActive: true,
        department: lead.department || '',
        membershipId: lead.membershipId || '',
      });
    } else {
      if (!firebaseUid.startsWith('corelead-') && user.firebaseUid !== firebaseUid) {
        user.firebaseUid = firebaseUid;
      }
      if (!user.isSuperAdmin) {
        user.roleId = targetRole._id as any;
      }
      user.isActive = true;
      user.name = lead.name || user.name;
      user.department = lead.department || user.department;
      user.membershipId = lead.membershipId || user.membershipId;
      await user.save();
    }

    console.log(`✅ ${lead.name} (${lead.designation}) [${email}] -> Role: ${targetRole.name}`);
  }

  // 3. Update Dr. Nitin Kumar Saxena's post to Branch Counselor
  const updatedDig = await Dignitary.findOneAndUpdate(
    { name: /nitin.*saxena/i },
    { designation: 'Branch Counselor' },
    { new: true }
  );

  if (updatedDig) {
    console.log(`\n✅ Updated Dignitary: ${updatedDig.name} -> "${updatedDig.designation}"`);
  } else {
    console.log('\n⚠️ Dignitary Dr. Nitin Kumar Saxena not found.');
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('❌ Script failed:', err);
  process.exit(1);
});
