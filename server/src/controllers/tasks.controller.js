import mongoose from 'mongoose';
import { Task, TASK_STATUSES } from '../models/Task.js';
import { Membership } from '../models/Membership.js';

async function assigneeIsMember(projectId, userId) {
  if (!userId) return true;
  return Boolean(await Membership.exists({ project: projectId, user: userId }));
}

export async function listTasks(req, res, next) {
  try {
    const projectId = req.projectId || req.params.id;
    const filter = { project: projectId };

    if (req.query.status) {
      const statuses = String(req.query.status)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => TASK_STATUSES.includes(s));
      if (statuses.length) filter.status = { $in: statuses };
    }

    if (req.query.assignee) {
      const a = req.query.assignee === 'me' ? req.user.id : req.query.assignee;
      if (mongoose.isValidObjectId(a)) filter.assignee = a;
    }

    if (req.query.overdue === 'true') {
      filter.dueDate = { $lt: new Date() };
      filter.status = filter.status
        ? { ...filter.status, $ne: 'done' }
        : { $ne: 'done' };
    }

    const tasks = await Task.find(filter).sort({ dueDate: 1, createdAt: -1 });
    res.json({ tasks: tasks.map((t) => t.toPublic()) });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const projectId = req.projectId || req.params.id;
    const { title, description, status, dueDate, assignee } = req.body;

    if (assignee && !(await assigneeIsMember(projectId, assignee))) {
      return res.status(400).json({ error: 'Assignee is not a member of this project' });
    }

    const task = await Task.create({
      title,
      description: description || '',
      status: status || 'todo',
      dueDate: dueDate || null,
      project: projectId,
      assignee: assignee || null,
      createdBy: req.user.id,
    });

    res.status(201).json({ task: task.toPublic() });
  } catch (err) {
    next(err);
  }
}

// loadTask: fetches the task and attaches it; 404 if not found.
export async function loadTask(req, res, next) {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({ error: 'Invalid task id' });
    }
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    req.task = task;
    next();
  } catch (err) {
    next(err);
  }
}

// requireTaskMember: admin OR member of the task's project.
export async function requireTaskMember(req, res, next) {
  try {
    if (req.user.role === 'admin') return next();
    const ok = await Membership.exists({ project: req.task.project, user: req.user.id });
    if (!ok) return res.status(403).json({ error: 'Not a project member' });
    next();
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    const task = req.task;
    const { title, description, status, dueDate, assignee } = req.body;

    if (assignee !== undefined && assignee !== null) {
      if (!(await assigneeIsMember(task.project, assignee))) {
        return res.status(400).json({ error: 'Assignee is not a member of this project' });
      }
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (assignee !== undefined) task.assignee = assignee || null;

    await task.save();
    res.json({ task: task.toPublic() });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const task = req.task;
    const isAdmin = req.user.role === 'admin';
    const isCreator = task.createdBy.toString() === req.user.id;
    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: 'Only the task creator or an admin can delete' });
    }
    await task.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
