import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiError } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

function StatusPill({ status }) {
  return <span className={`pill status-${status}`}>{status.replace('_', ' ')}</span>;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString();
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((r) => setData(r.data))
      .catch((e) => setError(apiError(e)));
  }, []);

  if (error) return <main className="container"><div className="error">{error}</div></main>;
  if (!data) return <main className="container muted">Loading dashboard…</main>;

  const { counts, myTasks, upcoming, projects, scope } = data;

  return (
    <main className="container">
      <h1>Dashboard</h1>
      <p className="muted">
        Welcome, {user.name}. Scope: <strong>{scope === 'org' ? 'organization-wide' : 'your projects'}</strong>.
      </p>

      <section className="counts-grid">
        <div className="card stat"><div className="stat-label">To do</div><div className="stat-num">{counts.todo}</div></div>
        <div className="card stat"><div className="stat-label">In progress</div><div className="stat-num">{counts.in_progress}</div></div>
        <div className="card stat"><div className="stat-label">Done</div><div className="stat-num">{counts.done}</div></div>
        <div className="card stat overdue">
          <div className="stat-label">Overdue</div>
          <div className="stat-num">{counts.overdue}</div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>My tasks</h2>
          {myTasks.length === 0 ? (
            <p className="muted">Nothing assigned to you.</p>
          ) : (
            <ul className="task-list">
              {myTasks.map((t) => (
                <li key={t.id} className={t.overdue ? 'overdue-row' : ''}>
                  <Link to={`/projects/${t.project}`}>{t.title}</Link>
                  <span className="muted">due {formatDate(t.dueDate)}</span>
                  <StatusPill status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="muted">Nothing upcoming.</p>
          ) : (
            <ul className="task-list">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <Link to={`/projects/${t.project}`}>{t.title}</Link>
                  <span className="muted">due {formatDate(t.dueDate)}</span>
                  <StatusPill status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card">
        <h2>Projects</h2>
        {projects.length === 0 ? (
          <p className="muted">No projects yet. <Link to="/projects">Go to projects</Link>.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Project</th>
                <th>To do</th>
                <th>In progress</th>
                <th>Done</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/projects/${p.id}`}>{p.name}</Link></td>
                  <td>{p.counts.todo}</td>
                  <td>{p.counts.in_progress}</td>
                  <td>{p.counts.done}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
