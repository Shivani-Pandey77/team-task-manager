import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember } from '../middleware/roles.js';
import {
  listTasks,
  createTask,
  loadTask,
  requireTaskMember,
  updateTask,
  deleteTask,
} from '../controllers/tasks.controller.js';
import { TASK_STATUSES } from '../models/Task.js';

// ---------- Nested under /api/projects/:id/tasks ----------
export const projectTasksRouter = Router({ mergeParams: true });

projectTasksRouter.get(
  '/',
  param('id').isMongoId(),
  query('status').optional().isString(),
  query('assignee').optional().isString(),
  query('overdue').optional().isIn(['true', 'false']),
  validate,
  requireProjectMember,
  listTasks,
);

projectTasksRouter.post(
  '/',
  param('id').isMongoId(),
  body('title').isString().trim().isLength({ min: 1, max: 200 }).withMessage('title 1–200 chars'),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('status').optional().isIn(TASK_STATUSES),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('assignee').optional({ nullable: true }).isMongoId(),
  validate,
  requireProjectMember,
  createTask,
);

// ---------- Top-level /api/tasks/:taskId ----------
const router = Router();

router.use(requireAuth);

router.patch(
  '/:taskId',
  param('taskId').isMongoId(),
  body('title').optional().isString().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('status').optional().isIn(TASK_STATUSES),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('assignee').optional({ nullable: true }).custom((v) => v === null || /^[a-f\d]{24}$/i.test(v)),
  validate,
  loadTask,
  requireTaskMember,
  updateTask,
);

router.delete(
  '/:taskId',
  param('taskId').isMongoId(),
  validate,
  loadTask,
  deleteTask,
);

export default router;
