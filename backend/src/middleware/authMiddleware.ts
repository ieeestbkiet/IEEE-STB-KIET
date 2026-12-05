import { Request, Response, NextFunction } from 'express';
import { getAuth } from '../config/firebase';
import { User, IUser } from '../models/User';
import { Role, IRole } from '../models/Role';
import {
  DEVELOPER_ACCESS_EMAIL,
  FACULTY_SUPERADMIN_EMAIL,
  isAllowedSuperAdminEmail,
  verifyDeveloperAdminToken,
} from '../utils/adminAuth';

export interface AuthenticatedRequest extends Request {
  user?: {
    _id: string;
    firebaseUid: string;
    email: string;
    name: string;
    isSuperAdmin: boolean;
    role?: IRole;
    rawUser: IUser;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authorization token missing or invalid format (Bearer token required)',
      });
    }

    const token = authHeader.split('Bearer ')[1].trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Empty authorization token provided',
      });
    }

    // Verify signed Developer Super Admin token OR Firebase ID token
    let user;
    const devSession = verifyDeveloperAdminToken(token);
    if (devSession) {
      user = await User.findOne({ email: DEVELOPER_ACCESS_EMAIL }).populate('roleId');
      if (!user) {
        const superAdminRole = await Role.findOne({ name: 'Super Admin' });
        user = await User.create({
          firebaseUid: 'developer-access-admin',
          email: DEVELOPER_ACCESS_EMAIL,
          name: 'Developer Access',
          roleId: superAdminRole?._id,
          isSuperAdmin: true,
          isActive: true,
        });
        user = await User.findById(user._id).populate('roleId');
      } else if (!user.isSuperAdmin || !user.isActive) {
        user.isSuperAdmin = true;
        user.isActive = true;
        await user.save();
      }
    } else {
      // Verify token using Firebase Admin SDK
      const auth = getAuth();
      const decodedToken = await auth.verifyIdToken(token);
      const decodedEmail = (decodedToken.email || '').toLowerCase().trim();

      // Find user in MongoDB by firebaseUid first, then fallback by verified email (binds pre-provisioned sub-admins on first Google/Firebase login)
      user = await User.findOne({ firebaseUid: decodedToken.uid }).populate('roleId');

      if (!user && decodedEmail) {
        user = await User.findOne({ email: decodedEmail }).populate('roleId');
        if (user) {
          user.firebaseUid = decodedToken.uid;
          if (!user.name && decodedToken.name) {
            user.name = decodedToken.name;
          }
          await user.save();
        }
      }

      if (!user) {
        const isFacultySuperAdmin = decodedEmail === FACULTY_SUPERADMIN_EMAIL;
        const superAdminRole = isFacultySuperAdmin ? await Role.findOne({ name: 'Super Admin' }) : null;
        try {
          user = await User.create({
            firebaseUid: decodedToken.uid,
            email: decodedEmail,
            name:
              decodedToken.name ||
              (isFacultySuperAdmin ? 'Dr. Nitin Kumar Saxena' : decodedEmail.split('@')[0] || 'User'),
            roleId: superAdminRole?._id,
            isSuperAdmin: isFacultySuperAdmin,
            isActive: true,
          });
          if (superAdminRole) {
            user = await User.findById(user._id).populate('roleId');
          }
        } catch (createErr: any) {
          // Concurrent requests from the same first-time user can race on unique uid/email indexes
          if (createErr?.code === 11000) {
            user =
              (await User.findOne({ firebaseUid: decodedToken.uid }).populate('roleId')) ||
              (decodedEmail ? await User.findOne({ email: decodedEmail }).populate('roleId') : null);
          } else {
            throw createErr;
          }
        }
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Unable to resolve user session',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    const effectiveSuperAdmin = Boolean(user.isSuperAdmin && isAllowedSuperAdminEmail(user.email));

    req.user = {
      _id: (user._id as any).toString(),
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      isSuperAdmin: effectiveSuperAdmin,
      role: user.roleId as IRole,
      rawUser: user,
    };

    next();
  } catch (error: any) {
    console.error('Authentication Error:', error.message || error);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
      error: error.message,
    });
  }
};

// Optional auth: populates req.user if token is present, but doesn't block request if not
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authHeader.split('Bearer ')[1].trim();
    const devSession = verifyDeveloperAdminToken(token);
    let user: any = null;

    if (devSession) {
      user = await User.findOne({ email: DEVELOPER_ACCESS_EMAIL }).populate('roleId');
    } else {
      const auth = getAuth();
      const decodedToken = await auth.verifyIdToken(token);
      user =
        (await User.findOne({ firebaseUid: decodedToken.uid }).populate('roleId')) ||
        (decodedToken.email
          ? await User.findOne({ email: decodedToken.email.toLowerCase().trim() }).populate('roleId')
          : null);
    }

    if (user && user.isActive) {
      req.user = {
        _id: (user._id as any).toString(),
        firebaseUid: user.firebaseUid,
        email: user.email,
        name: user.name,
        isSuperAdmin: Boolean(user.isSuperAdmin && isAllowedSuperAdminEmail(user.email)),
        role: user.roleId as IRole,
        rawUser: user,
      };
    }
  } catch {
    // Silently continue for optional auth
  }

  next();
};

