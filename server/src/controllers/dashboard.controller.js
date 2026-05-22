import mongoose from 'mongoose';
import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { Membership } from '../models/Membership.js';

export async function getDashboard(req, res, next) {
  try {
    const now = new Date();

    // Resolve project scope: admins see everything; members see projects they belong to.
    let projectIds = null;
    if (req.user.role !== 'admin') {
      const memberships = await Membership.find({ user: req.user.id }).select('project').lean();
      projectIds = memberships.map((m) => m.project);
    }

    const baseMatch = projectIds === null ? {} : { project: { $in: projectIds } };

    // Status counts (todo/in_progress/done) + overdue.
    const [statusAgg, overdueCount, myTasks, upcoming, projects, perProjectAgg] = await Promise.all([
      Task.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.countDocuments({
        ...baseMatch,
        status: { $ne: 'done' },
        dueDate: { $ne: null, $lt: now },
      }),
      Task.find({ ...baseMatch, assignee: new mongoose.Types.ObjectId(req.user.id) })
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(20)
        .lean(),
      Task.find({
        ...baseMatch,
        status: { $ne: 'done' },
        dueDate: { $gte: now },
      })
        .sort({ dueDate: 1 })
        .limit(10)
        .lean(),
      projectIds === null
        ? Project.find({}).sort({ createdAt: -1 }).lean()
        : Project.find({ _id: { $in: projectIds } }).sort({ createdAt: -1 }).lean(),
      Task.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: { project: '$project', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const counts = { todo: 0, in_progress: 0, done: 0, overdue: overdueCount };
    for (const row of statusAgg) {
      if (row._id in counts) counts[row._id] = row.count;
    }

    // Per-project breakdown
    const byProject = new Map();
    for (const p of projects) {
      byProject.set(p._id.toString(), {
        id: p._id.toString(),
        name: p.name,
        counts: { todo: 0, in_progress: 0, done: 0 },
      });
    }
    for (const row of perProjectAgg) {
      const pid = row._id.project.toString();
      const entry = byProject.get(pid);
      if (entry && row._id.status in entry.counts) {
        entry.counts[row._id.status] = row.count;
      }
    }

    res.json({
      scope: req.user.role === 'admin' ? 'org' : 'member',
      counts,
      myTasks: myTasks.map((t) => ({
        id: t._id.toString(),
        title: t.title,
        status: t.status,
        dueDate: t.dueDate,
        project: t.project.toString(),
        overdue: t.dueDate && t.dueDate < now && t.status !== 'done',
      })),
      upcoming: upcoming.map((t) => ({
        id: t._id.toString(),
        title: t.title,
        status: t.status,
        dueDate: t.dueDate,
        project: t.project.toString(),
      })),
      projects: Array.from(byProject.values()),
    });
  } catch (err) {
    next(err);
  }
}
