import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

/**
 * Permanently locked canonical Developers Corner data.
 * Cannot be modified or deleted through the Admin panel or API endpoints.
 */
export const LOCKED_DEV_PROFILES = Object.freeze([
  Object.freeze({
    _id: '6aea3004a2897c779c80f9aa',
    name: 'Ankit Singh Tomar',
    role: 'Full-Stack Developer',
    photoUrl:
      'https://res.cloudinary.com/v1ap4ymi/image/upload/v1793732302/ieee-stb/developers/lnnq5shlgwsb9gzwx54e.png',
    story:
      'Most college websites go stale the day the developer graduates. I wanted this one to outlive me.So built it in such a way that even I will no-loger part of the branch yet my juniors can manage and keep running the Branch. Because great branches deserve great tools.',
    githubUrl: 'https://github.com/TomHacker69',
    linkedinUrl: 'https://www.linkedin.com/in/-ankitomar/',
    portfolioUrl: '',
    orderIndex: 0,
    isVisible: true,
  }),
]);

export const getPublicDevProfiles = async (_req: Request, res: Response) => {
  return res.status(200).json({ success: true, locked: true, data: LOCKED_DEV_PROFILES });
};

export const getAllDevProfiles = async (_req: AuthenticatedRequest, res: Response) => {
  return res.status(200).json({ success: true, locked: true, data: LOCKED_DEV_PROFILES });
};

const rejectLockedMutation = (_req: AuthenticatedRequest, res: Response) =>
  res.status(403).json({
    success: false,
    message: 'Developers Corner is permanently locked and cannot be modified or removed.',
  });

export const createDevProfile = rejectLockedMutation;
export const updateDevProfile = rejectLockedMutation;
export const deleteDevProfile = rejectLockedMutation;
