import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { User } from '../models/User';
import { Role } from '../models/Role';
import { Member } from '../models/Member';
import { MembershipRecord } from '../models/MembershipRecord';
import { getAuth } from '../config/firebase';
import { logAudit } from '../utils/auditLogger';

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const user = await User.findById(req.user._id).populate('roleId');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const emailLower = user.email.toLowerCase().trim();
    const memberDoc = await Member.findOne({ email: emailLower });
    const membershipRecord = await MembershipRecord.findOne({ userEmail: emailLower });

    // A user is verified if they are in the Member roster, have a MembershipRecord, or are a SuperAdmin / SubAdmin
    const isMember = Boolean(memberDoc || membershipRecord || user.isSuperAdmin || user.roleId);

    if (!isMember) {
      return res.status(403).json({
        success: false,
        isMember: false,
        message: 'You are not a registered member of IEEE STB. Only verified members can access this portal.',
      });
    }

    const isCoreMember = Boolean(memberDoc?.tier === 'core_team' || user.isSuperAdmin || user.roleId);
    const designation =
      memberDoc?.designation ||
      (membershipRecord ? membershipRecord.designation : user.isSuperAdmin ? 'Super Administrator' : 'IEEE Member');
    const tier = memberDoc?.tier || (user.isSuperAdmin ? 'core_team' : 'regular_member');

    // Sync member roster details to user document if changed
    if (memberDoc) {
      let needsSave = false;
      if (memberDoc.name && user.name !== memberDoc.name) {
        user.name = memberDoc.name;
        needsSave = true;
      }
      if (memberDoc.department && user.department !== memberDoc.department) {
        user.department = memberDoc.department;
        needsSave = true;
      }
      if (memberDoc.membershipId && user.membershipId !== memberDoc.membershipId) {
        user.membershipId = memberDoc.membershipId;
        needsSave = true;
      }
      if (needsSave) {
        await user.save();
      }
    }

    return res.status(200).json({
      success: true,
      isMember: true,
      isCoreMember,
      data: {
        _id: user._id,
        firebaseUid: user.firebaseUid,
        email: user.email,
        name: user.name,
        department: user.department || memberDoc?.department,
        membershipId: user.membershipId || memberDoc?.membershipId || membershipRecord?.membershipId,
        isSuperAdmin: user.isSuperAdmin,
        isActive: user.isActive,
        roleId: user.roleId || null,
        isCoreMember,
        designation,
        tier,
        memberDoc,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const syncUser = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const { name, department, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User record not found' });
    }

    const emailLower = user.email.toLowerCase().trim();
    const memberDoc = await Member.findOne({ email: emailLower });
    const membershipRecord = await MembershipRecord.findOne({ userEmail: emailLower });
    const isMember = Boolean(memberDoc || membershipRecord || user.isSuperAdmin || user.roleId);

    if (!isMember) {
      return res.status(403).json({
        success: false,
        isMember: false,
        message: 'You are not a registered member of IEEE STB. Only verified members can access this portal.',
      });
    }

    if (name) user.name = name;
    if (department) user.department = department;
    if (phone) user.phone = phone;

    await user.save();
    return res.status(200).json({ success: true, data: user, isMember: true });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const listSubAdmins = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const coreMembers = await Member.find({ tier: 'core_team', isActive: true })
      .select('email')
      .lean();
    const coreEmails = coreMembers
      .map((m) => (m.email || '').toLowerCase().trim())
      .filter(Boolean);

    const subadmins = await User.find({
      $or: [
        { roleId: { $exists: true, $ne: null } },
        { isSuperAdmin: true },
        ...(coreEmails.length > 0 ? [{ email: { $in: coreEmails } }] : []),
      ],
    })
      .populate('roleId')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: subadmins,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createSubAdmin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password, name, roleId } = req.body;

    if (!email || !password || !name || !roleId) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, name, and roleId are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.roleId) {
      return res.status(400).json({
        success: false,
        message: 'A sub-admin account with this email already exists',
      });
    }

    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Specified role not found' });
    }

    const auth = getAuth();
    let firebaseUser: { uid: string };

    try {
      // Check if user already exists in Firebase Auth
      const existingFbUser = await auth.getUserByEmail(email);
      // Update password
      await auth.updateUser(existingFbUser.uid, {
        password,
        displayName: name,
      });
      firebaseUser = existingFbUser;
    } catch (fbErr: any) {
      if (fbErr.code === 'auth/user-not-found') {
        // Create new user in Firebase Auth
        firebaseUser = await auth.createUser({
          email,
          password,
          displayName: name,
        });
      } else if (fbErr.code === 'app/invalid-credential' || fbErr.message?.includes('credential')) {
        console.warn('⚠️ Firebase Admin service account key not configured. Creating local sub-admin record.');
        firebaseUser = { uid: `subadmin-${Date.now()}` };
      } else {
        throw fbErr;
      }
    }

    let user = await User.findOne({
      $or: [{ firebaseUid: firebaseUser.uid }, { email: normalizedEmail }],
    });
    if (user) {
      if (!firebaseUser.uid.startsWith('subadmin-')) {
        user.firebaseUid = firebaseUser.uid;
      }
      user.name = name;
      user.roleId = role._id as any;
      user.isActive = true;
      await user.save();
    } else {
      user = await User.create({
        firebaseUid: firebaseUser.uid,
        email: normalizedEmail,
        name,
        roleId: role._id,
        isSuperAdmin: false,
        isActive: true,
      });
    }

    await logAudit(req, 'CREATE', 'subadmins', (user._id as any).toString(), {
      email,
      name,
      roleName: role.name,
    });

    const populatedUser = await User.findById(user._id).populate('roleId');

    return res.status(201).json({
      success: true,
      message: 'Sub-admin account created successfully',
      data: populatedUser,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSubAdmin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { roleId, isActive, name } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isSuperAdmin && req.user?._id !== (user._id as any).toString()) {
      return res.status(403).json({
        success: false,
        message: 'Cannot modify Super Admin account through sub-admin management',
      });
    }

    if (roleId !== undefined) {
      const role = await Role.findById(roleId);
      if (!role) {
        return res.status(404).json({ success: false, message: 'Role not found' });
      }
      user.roleId = role._id as any;
    }

    if (isActive !== undefined) {
      user.isActive = isActive;
      try {
        const auth = getAuth();
        await auth.updateUser(user.firebaseUid, { disabled: !isActive });
      } catch (err) {
        console.warn('Firebase user status update skipped:', err);
      }
    }

    if (name) user.name = name;

    await user.save();
    await logAudit(req, 'UPDATE', 'subadmins', (user._id as any).toString(), {
      email: user.email,
      isActive,
      roleId,
    });

    const populatedUser = await User.findById(user._id).populate('roleId');

    return res.status(200).json({
      success: true,
      message: 'Sub-admin updated successfully',
      data: populatedUser,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSubAdmin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete the Super Admin account',
      });
    }

    user.roleId = undefined;
    user.isActive = false;
    await user.save();

    try {
      const auth = getAuth();
      await auth.updateUser(user.firebaseUid, { disabled: true });
    } catch (err) {
      console.warn('Firebase user disable skipped:', err);
    }

    await logAudit(req, 'DELETE', 'subadmins', id, { email: user.email });

    return res.status(200).json({
      success: true,
      message: 'Sub-admin deactivated and privileges revoked',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

