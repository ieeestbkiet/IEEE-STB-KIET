import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requireSuperAdmin } from '../middleware/rbacMiddleware';
import { createRateLimiter } from '../middleware/rateLimit';
import {
  adminCredentialLogin,
  getMe,
  syncUser,
  listSubAdmins,
  createSubAdmin,
  updateSubAdmin,
  deleteSubAdmin,
} from '../controllers/auth.controller';

const router = Router();
const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many Super Admin login attempts. Please wait 15 minutes and try again.',
});

router.post('/admin-login', adminLoginLimiter, adminCredentialLogin);
router.get('/me', authenticate, getMe);
router.post('/sync', authenticate, syncUser);

// Sub-admin provisioning (Super Admin only)
router.get('/subadmins', authenticate, requireSuperAdmin, listSubAdmins);
router.post('/subadmins', authenticate, requireSuperAdmin, createSubAdmin);
router.put('/subadmins/:id', authenticate, requireSuperAdmin, updateSubAdmin);
router.delete('/subadmins/:id', authenticate, requireSuperAdmin, deleteSubAdmin);

export default router;

