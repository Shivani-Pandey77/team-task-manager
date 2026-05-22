import { useState } from 'react';
import { api, apiError } from '../api/client.js';

const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString();
}

export default function TaskCard({ task, members, currentUser, onChange, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const overdue =
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  const patch = async (updates) => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.patch(`/tasks/${task.id}`, updates);
      onChange?.(data.task);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/tasks/${task.id}`);
      onDelete?.(task.id);
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  };

  const assigneeName =
    members.find((m) => m.user.id === task.assignee)?.user.name || 'Unassigned';

  const canDelete =
    currentUser?.role === 'admin' || task.createdBy === currentUser?.id;

  return (
    <div className={`card task-card ${overdue ? 'overdue-row' : ''}`}>
      <div className="task-card-head">
        <strong>{task.title}</strong>
        <span className={`pill status-${task.status}`}>{task.status.replace('_', ' ')}</span>
      </div>
      {task.description && <p className="muted">{task.description}</p>}
      <div className="task-meta">
        <span>Due: {formatDate(task.dueDate) || '—'}</span>
        <span>Assignee: {assigneeName}</span>
      </div>
      <div className="row">
        <label>
          Status
          <select
            value={task.status}
            disabled={busy}
            onChange={(e) => patch({ status: e.target.value })}
          >
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        <label>
          Assignee
          <select
            value={task.assignee || ''}
            disabled={busy}
            onChange={(e) => patch({ assignee: e.target.value || null })}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
            ))}
          </select>
        </label>
        {canDelete && (
          <button className="btn danger" type="button" onClick={remove} disabled={busy}>
            Delete
          </button>
        )}
      </div>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
