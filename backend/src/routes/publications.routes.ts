import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/rbacMiddleware';
import { upload } from '../utils/fileUpload';
import {
  getPublicPublications,
  getAllPublicationsAdmin,
  createPublication,
  updatePublication,
  uploadPublicationPdf,
  streamPublicationPdf,
  trackPublicationRead,
  trackPublicationDownload,
  deletePublication,
} from '../controllers/publications.controller';

const router = Router();

// Public
router.get('/', getPublicPublications);
router.get('/:id/pdf', streamPublicationPdf);
router.post('/:id/read', trackPublicationRead);
router.post('/:id/download', trackPublicationDownload);

// Admin & Permitted Subadmins
router.get('/admin/all', authenticate, requirePermission('publications', 'view'), getAllPublicationsAdmin);
router.post('/', authenticate, requirePermission('publications', 'create'), createPublication);
router.put('/:id', authenticate, requirePermission('publications', 'edit'), updatePublication);
router.post(
  '/:id/pdf',
  authenticate,
  requirePermission('publications', 'edit'),
  upload.single('file'),
  uploadPublicationPdf
);
router.delete('/:id', authenticate, requirePermission('publications', 'delete'), deletePublication);

export default router;
