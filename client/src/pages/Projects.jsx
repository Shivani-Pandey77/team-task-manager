import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiError } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ProjectForm from '../components/ProjectForm.jsx';

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreated = (p) => setProjects((prev) => [p, ...prev]);

  return (
    <main className="container">
      <h1>Projects</h1>
      {error && <div className="error">{error}</div>}

      {user.role === 'admin' && <ProjectForm onCreated={handleCreated} />}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : projects.length === 0 ? (
        <p className="muted">
          {user.role === 'admin' ? 'Create your first project above.' : 'You haven’t been added to any projects yet.'}
        </p>
      ) : (
        <ul className="project-list">
          {projects.map((p) => (
            <li key={p.id} className="card">
              <Link to={`/projects/${p.id}`} className="project-link">
                <strong>{p.name}</strong>
                {p.description && <div className="muted">{p.description}</div>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
