import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireRole, requireProjectMember } from '../middleware/roles.js';
import {
  listMembers,
  addMember,
  removeMember,
} from '../controllers/memberships.controller.js';

// Mounted at /api/projects/:id/members — needs mergeParams to see :id.
const router = Router({ mergeParams: true });

router.get(
  '/',
  param('id').isMongoId(),
  validate,
  requireProjectMember,
  listMembers,
);

router.post(
  '/',
  requireRole('admin'),
  param('id').isMongoId(),
  body('userId').isMongoId().withMessage('userId must be a valid id'),
  validate,
  addMember,
);

router.delete(
  '/:userId',
  requireRole('admin'),
  param('id').isMongoId(),
  param('userId').isMongoId(),
  validate,
  removeMember,
);

export default router;
