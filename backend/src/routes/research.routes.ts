import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/rbacMiddleware';
import {
  getPublicPapers,
  lookupPaperByDoiOrUrl,
  submitPublicPaper,
  getAllPapers,
  createPaper,
  updatePaper,
  reviewPaper,
  deletePaper,
} from '../controllers/research.controller';

const router = Router();

// Public
router.get('/', getPublicPapers);
router.get('/lookup', lookupPaperByDoiOrUrl);
router.post('/submit', submitPublicPaper);

// Research Lead & Super Admin
router.get('/admin/all', authenticate, requirePermission('research_papers', 'view'), getAllPapers);
router.post('/', authenticate, requirePermission('research_papers', 'create'), createPaper);
router.put('/:id', authenticate, requirePermission('research_papers', 'edit'), updatePaper);
router.patch('/:id/review', authenticate, requirePermission('research_papers', 'edit'), reviewPaper);
router.delete('/:id', authenticate, requirePermission('research_papers', 'delete'), deletePaper);

export default router;

