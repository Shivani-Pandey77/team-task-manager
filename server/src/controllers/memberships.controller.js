import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';

function projectIdOf(req) {
  return req.projectId || req.params.id;
}

export async function listMembers(req, res, next) {
  try {
    const memberships = await Membership.find({ project: projectIdOf(req) })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });
    res.json({
      members: memberships.map((m) => ({
        membershipId: m._id.toString(),
        user: {
          id: m.user._id.toString(),
          name: m.user.name,
          email: m.user.email,
          role: m.user.role,
        },
        joinedAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function addMember(req, res, next) {
  try {
    const projectId = projectIdOf(req);
    const { userId } = req.body;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: 'Invalid userId' });
    }

    const [project, user] = await Promise.all([
      Project.findById(projectId).select('_id'),
      User.findById(userId).select('_id name email role'),
    ]);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (!user) return res.status(404).json({ error: 'User not found' });

    try {
      const membership = await Membership.create({
        user: user._id,
        project: project._id,
        addedBy: req.user.id,
      });
      return res.status(201).json({
        membership: {
          membershipId: membership._id.toString(),
          user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
          joinedAt: membership.createdAt,
        },
      });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'User already a member' });
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req, res, next) {
  try {
    const projectId = projectIdOf(req);
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: 'Invalid userId' });
    }

    const deleted = await Membership.findOneAndDelete({ project: projectId, user: userId });
    if (!deleted) return res.status(404).json({ error: 'Membership not found' });

    // Unassign this user from any of the project's tasks (Task model arrives in Phase 4).
    const Task = mongoose.models.Task;
    if (Task) {
      await Task.updateMany(
        { project: projectId, assignee: userId },
        { $set: { assignee: null } },
      );
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
