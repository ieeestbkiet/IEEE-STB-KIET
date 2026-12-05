import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requireSuperAdmin, requireVerifiedMember } from '../middleware/rbacMiddleware';
import {
  getTeamMessagesAdmin,
  createTeamMessage,
  deleteTeamMessage,
  getMyInbox,
  markMessageRead,
  acknowledgeMessage,
  getEmailEngineStatus,
  composeOrSendEmail,
} from '../controllers/connectTeam.controller';

const router = Router();

// Logged-in Members & Core Leads: Inbox notifications + read/acknowledge receipts
router.get('/inbox', authenticate, requireVerifiedMember, getMyInbox);
router.post('/inbox/:id/read', authenticate, requireVerifiedMember, markMessageRead);
router.post('/inbox/:id/acknowledge', authenticate, requireVerifiedMember, acknowledgeMessage);

// Super Admin: Connect with Team Composer + KIET Student Email Engine
router.get('/messages', authenticate, requireSuperAdmin, getTeamMessagesAdmin);
router.post('/messages', authenticate, requireSuperAdmin, createTeamMessage);
router.delete('/messages/:id', authenticate, requireSuperAdmin, deleteTeamMessage);
router.get('/email/status', authenticate, requireSuperAdmin, getEmailEngineStatus);
router.post('/email/send', authenticate, requireSuperAdmin, composeOrSendEmail);

export default router;
