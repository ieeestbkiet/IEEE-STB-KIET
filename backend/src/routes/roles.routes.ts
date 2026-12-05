import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { requirePermission, requireSuperAdmin } from '../middleware/rbacMiddleware';
import {
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
} from '../controllers/roles.controller';

const router = Router();

// Authorized role/admin viewers only
router.get('/', authenticate, requirePermission('roles', 'view'), listRoles);
router.get('/:id', authenticate, requirePermission('roles', 'view'), getRoleById);

// Custom Role Builder: Super Admin only
router.post('/', authenticate, requireSuperAdmin, createRole);
router.put('/:id', authenticate, requireSuperAdmin, updateRole);
router.delete('/:id', authenticate, requireSuperAdmin, deleteRole);

export default router;

