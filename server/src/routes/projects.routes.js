import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole, requireProjectMember } from '../middleware/roles.js';
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
} from '../controllers/projects.controller.js';
import membershipsRouter from './memberships.routes.js';
import { projectTasksRouter } from './tasks.routes.js';

const router = Router();

router.use(requireAuth);

router.get('/', listProjects);

router.post(
  '/',
  requireRole('admin'),
  body('name').isString().trim().isLength({ min: 1, max: 120 }).withMessage('name 1–120 chars'),
  body('description').optional().isString().isLength({ max: 2000 }),
  validate,
  createProject,
);

router.get(
  '/:id',
  param('id').isMongoId(),
  validate,
  requireProjectMember,
  getProject,
);

router.patch(
  '/:id',
  requireRole('admin'),
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 1, max: 120 }),
  body('description').optional().isString().isLength({ max: 2000 }),
  validate,
  updateProject,
);

router.delete(
  '/:id',
  requireRole('admin'),
  param('id').isMongoId(),
  validate,
  deleteProject,
);

// Nested team management: /api/projects/:id/members and /api/projects/:id/members/:userId
router.use('/:id/members', membershipsRouter);
// Nested tasks: /api/projects/:id/tasks (list, create)
router.use('/:id/tasks', projectTasksRouter);

export default router;
