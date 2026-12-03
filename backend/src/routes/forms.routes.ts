import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/authMiddleware';
import { requirePermission } from '../middleware/rbacMiddleware';
import {
  getActivePublicForms,
  getPublicFormByIdentifier,
  submitPublicForm,
  listAdminForms,
  createCustomForm,
  updateCustomForm,
  deleteCustomForm,
  getFormSubmissions,
  deleteFormSubmission,
} from '../controllers/forms.controller';

const router = Router();

// Public: only active forms & public submission
router.get('/active', getActivePublicForms);
router.get('/public/:identifier', getPublicFormByIdentifier);
router.post('/public/:id/submit', optionalAuth, submitPublicForm);

// Admin: Form Builder + Submission Viewer / Delete (NO accept/reject workflow)
router.get('/admin', authenticate, requirePermission('recruitment', 'view'), listAdminForms);
router.post('/', authenticate, requirePermission('recruitment', 'create'), createCustomForm);
router.put('/:id', authenticate, requirePermission('recruitment', 'edit'), updateCustomForm);
router.delete('/:id', authenticate, requirePermission('recruitment', 'delete'), deleteCustomForm);
router.get('/:id/submissions', authenticate, requirePermission('recruitment', 'view'), getFormSubmissions);
router.delete(
  '/submissions/:submissionId',
  authenticate,
  requirePermission('recruitment', 'delete'),
  deleteFormSubmission
);

export default router;
