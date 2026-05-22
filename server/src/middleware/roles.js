import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  next();
};

// Reads the project id from :id (preferred) or :projectId. Admins skip the check.
export async function requireProjectMember(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    const projectId = req.params.id || req.params.projectId;
    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ error: 'Invalid project id' });
    }

    if (req.user.role === 'admin') {
      req.projectId = projectId;
      return next();
    }

    const exists = await Membership.exists({ user: req.user.id, project: projectId });
    if (!exists) return res.status(403).json({ error: 'Not a project member' });

    req.projectId = projectId;
    next();
  } catch (err) {
    next(err);
  }
}
