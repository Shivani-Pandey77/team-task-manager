import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

membershipSchema.index({ user: 1, project: 1 }, { unique: true });
membershipSchema.index({ project: 1 });

export const Membership = mongoose.model('Membership', membershipSchema);
