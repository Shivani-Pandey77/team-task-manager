import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { Membership } from '../models/Membership.js';

export async function listProjects(req, res, next) {
  try {
    let filter = {};
    if (req.user.role !== 'admin') {
      const memberships = await Membership.find({ user: req.user.id }).select('project').lean();
      const ids = memberships.map((m) => m.project);
      filter = { _id: { $in: ids } };
    }
    const projects = await Project.find(filter).sort({ createdAt: -1 });
    res.json({ projects: projects.map((p) => p.toPublic()) });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req, res, next) {
  const session = await mongoose.startSession();
  try {
    let created;
    await session.withTransaction(async () => {
      const [project] = await Project.create(
        [{ name: req.body.name, description: req.body.description || '', createdBy: req.user.id }],
        { session },
      );
      await Membership.create(
        [{ user: req.user.id, project: project._id, addedBy: req.user.id }],
        { session },
      );
      created = project;
    });
    res.status(201).json({ project: created.toPublic() });
  } catch (err) {
    // Fallback if the cluster doesn't support transactions (Atlas M0 does, but be defensive).
    if (err?.code === 20 || /Transaction numbers/i.test(err?.message || '')) {
      try {
        const project = await Project.create({
          name: req.body.name,
          description: req.body.description || '',
          createdBy: req.user.id,
        });
        await Membership.create({ user: req.user.id, project: project._id, addedBy: req.user.id });
        return res.status(201).json({ project: project.toPublic() });
      } catch (e2) {
        return next(e2);
      }
    }
    next(err);
  } finally {
    session.endSession();
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const memberships = await Membership.find({ project: project._id })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });

    res.json({
      project: project.toPublic(),
      members: memberships.map((m) => ({
        membershipId: m._id.toString(),
        user: {
          id: m.user._id.toString(),
          name: m.user.name,
          email: m.user.email,
          role: m.user.role,
        },
        addedBy: m.addedBy?.toString?.() ?? null,
        joinedAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.description !== undefined) updates.description = req.body.description;

    const project = await Project.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ project: project.toPublic() });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Cascade: memberships + tasks. (Task model lands in Phase 4; deleteMany on a
    // non-existent collection is a no-op, so this is safe to wire in now.)
    const Task = mongoose.models.Task;
    await Membership.deleteMany({ project: project._id });
    if (Task) await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
