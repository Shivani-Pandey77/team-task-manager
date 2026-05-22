/**
 * Seed script: creates 3 dummy users, 1 project, memberships, and 5 tasks.
 * Run from the repo root or server/:  node server/src/seed.js
 *
 * Idempotent: users/project are upserted by a stable key, and the project's
 * seeded tasks are replaced on each run, so re-running won't create duplicates.
 */
import bcrypt from 'bcryptjs';
import { connectDb } from './db.js';
import { User } from './models/User.js';
import { Project } from './models/Project.js';
import { Membership } from './models/Membership.js';
import { Task } from './models/Task.js';
import mongoose from 'mongoose';

const DUMMY_PASSWORD = 'Password123!';

// 2-3 genuine-looking dummy users. The first is the project owner (admin).
const userSeeds = [
  { name: 'John Doe', email: 'john.doe@example.com', role: 'admin' },
  { name: 'Jane Smith', email: 'jane.smith@example.com', role: 'member' },
  { name: 'Michael Chen', email: 'michael.chen@example.com', role: 'member' },
];

// 5 IT software team tasks, each assigned (by email) to exactly one user.
const taskSeeds = [
  {
    title: 'Set up CI/CD pipeline for the staging environment',
    description:
      'Configure GitHub Actions to build, test, and deploy the app to the staging server on every merge to main.',
    status: 'in_progress',
    assigneeEmail: 'john.doe@example.com',
    dueInDays: 5,
  },
  {
    title: 'Fix login session timeout bug on the customer portal',
    description:
      'Users are being logged out after ~2 minutes of inactivity. Investigate the JWT expiry handling and refresh flow.',
    status: 'todo',
    assigneeEmail: 'jane.smith@example.com',
    dueInDays: 3,
  },
  {
    title: 'Migrate the user database to MongoDB Atlas',
    description:
      'Move the production user collection from the self-hosted Mongo instance to Atlas and verify connection pooling.',
    status: 'todo',
    assigneeEmail: 'michael.chen@example.com',
    dueInDays: 10,
  },
  {
    title: 'Implement two-factor authentication for admin accounts',
    description:
      'Add TOTP-based 2FA for users with the admin role, including enrollment, verification, and recovery codes.',
    status: 'todo',
    assigneeEmail: 'john.doe@example.com',
    dueInDays: 14,
  },
  {
    title: 'Write API documentation for the v2 endpoints',
    description:
      'Document all v2 REST endpoints with request/response examples and publish them to the internal developer portal.',
    status: 'done',
    assigneeEmail: 'jane.smith@example.com',
    dueInDays: -2,
  },
];

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function run() {
  await connectDb();
  console.log('[seed] connected');

  const passwordHash = await bcrypt.hash(DUMMY_PASSWORD, 10);

  // --- Users ---
  const usersByEmail = {};
  for (const u of userSeeds) {
    const user = await User.findOneAndUpdate(
      { email: u.email },
      { $set: { name: u.name, role: u.role }, $setOnInsert: { passwordHash } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    usersByEmail[u.email] = user;
    console.log(`[seed] user: ${user.name} <${user.email}> (${user.role})`);
  }
  const owner = usersByEmail['john.doe@example.com'];

  // --- Project ---
  const project = await Project.findOneAndUpdate(
    { name: 'IT Software Team', createdBy: owner._id },
    {
      $set: {
        description: 'Internal engineering project tracking the IT software team backlog.',
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  console.log(`[seed] project: ${project.name}`);

  // --- Memberships (every user belongs to the project) ---
  for (const u of userSeeds) {
    const user = usersByEmail[u.email];
    await Membership.findOneAndUpdate(
      { user: user._id, project: project._id },
      { $setOnInsert: { addedBy: owner._id } },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }
  console.log(`[seed] memberships: ${userSeeds.length}`);

  // --- Tasks (replace this project's tasks so re-runs stay clean) ---
  await Task.deleteMany({ project: project._id });
  for (const t of taskSeeds) {
    const assignee = usersByEmail[t.assigneeEmail];
    const task = await Task.create({
      title: t.title,
      description: t.description,
      status: t.status,
      dueDate: daysFromNow(t.dueInDays),
      project: project._id,
      assignee: assignee._id,
      createdBy: owner._id,
    });
    console.log(`[seed] task: "${task.title}" -> ${assignee.name} [${task.status}]`);
  }

  console.log(`\n[seed] Done. All dummy users share the password: ${DUMMY_PASSWORD}`);
  await mongoose.connection.close();
}

run().catch(async (err) => {
  console.error('[seed] failed:', err);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
