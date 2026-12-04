import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/rbacMiddleware';
import {
  getPublicExpertTalks,
  getAllExpertTalks,
  getVideoUploadSignature,
  createExpertTalk,
  updateExpertTalk,
  deleteExpertTalk,
} from '../controllers/expertTalks.controller';

const router = Router();

// Public
router.get('/', getPublicExpertTalks);

// Admin
router.get('/admin', authenticate, requirePermission('expert_talks', 'view'), getAllExpertTalks);
router.post('/upload-signature', authenticate, getVideoUploadSignature);
router.post('/', authenticate, requirePermission('expert_talks', 'create'), createExpertTalk);
router.put('/:id', authenticate, requirePermission('expert_talks', 'edit'), updateExpertTalk);
router.delete('/:id', authenticate, requirePermission('expert_talks', 'delete'), deleteExpertTalk);

export default router;
