import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, apiError } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskCard from '../components/TaskCard.jsx';
import MemberPicker from '../components/MemberPicker.jsx';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [{ data: projData }, { data: taskData }] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/tasks`),
      ]);
      setProject(projData.project);
      setMembers(projData.members);
      setTasks(taskData.tasks);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleTaskCreated = (task) => setTasks((prev) => [task, ...prev]);
  const handleTaskChange = (task) =>
    setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
  const handleTaskDelete = (taskId) =>
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

  const handleMemberAdded = (membership) =>
    setMembers((prev) => [...prev, membership]);

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      setMembers((prev) => prev.filter((m) => m.user.id !== userId));
      // Refresh tasks to reflect unassignments.
      const { data } = await api.get(`/projects/${id}/tasks`);
      setTasks(data.tasks);
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete project "${project.name}"? Tasks will be removed.`)) return;
    try {
      await api.delete(`/projects/${id}`);
      navigate('/projects');
    } catch (err) {
      setError(apiError(err));
    }
  };

  if (loading) return <main className="container muted">Loading…</main>;
  if (error) return <main className="container"><div className="error">{error}</div></main>;
  if (!project) return null;

  const grouped = {
    todo: tasks.filter((t) => t.status === 'todo'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    done: tasks.filter((t) => t.status === 'done'),
  };
  const overdueCount = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done',
  ).length;

  return (
    <main className="container">
      <header className="project-head">
        <div>
          <h1>{project.name}</h1>
          {project.description && <p className="muted">{project.description}</p>}
        </div>
        {user.role === 'admin' && (
          <button className="btn danger" onClick={handleDeleteProject}>Delete project</button>
        )}
      </header>

      <section className="card">
        <h2>Team ({members.length})</h2>
        <ul className="member-list">
          {members.map((m) => (
            <li key={m.user.id}>
              <span>{m.user.name} <span className="muted">({m.user.email})</span></span>
              <span className="badge">{m.user.role}</span>
              {user.role === 'admin' && (
                <button className="btn-link danger" onClick={() => handleRemoveMember(m.user.id)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        {user.role === 'admin' && (
          <MemberPicker
            projectId={id}
            currentMembers={members}
            onAdded={handleMemberAdded}
          />
        )}
      </section>

      <TaskForm projectId={id} members={members} onCreated={handleTaskCreated} />

      <section>
        <h2>
          Tasks ({tasks.length})
          {overdueCount > 0 && (
            <span className="pill overdue-pill"> {overdueCount} overdue</span>
          )}
        </h2>
        <div className="board">
          {['todo', 'in_progress', 'done'].map((status) => (
            <div key={status} className="board-col">
              <h3>{status.replace('_', ' ')} ({grouped[status].length})</h3>
              <div className="stack">
                {grouped[status].map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    members={members}
                    currentUser={user}
                    onChange={handleTaskChange}
                    onDelete={handleTaskDelete}
                  />
                ))}
                {grouped[status].length === 0 && <p className="muted">No tasks.</p>}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
