import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/rbacMiddleware';
import {
  getCurrentDrive,
  updateDriveSettings,
  getApplications,
} from '../controllers/recruitment.controller';

const router = Router();

// Legacy read endpoints preserved; public form submissions handled by /api/forms
router.get('/drive', getCurrentDrive);
router.put('/drive', authenticate, requirePermission('recruitment', 'edit'), updateDriveSettings);
router.get('/applications', authenticate, requirePermission('recruitment', 'view'), getApplications);

export default router;
