import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="brand">Team Task Manager</Link>
        <div className="nav-links">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/projects">Projects</NavLink>
        </div>
        <div className="nav-user">
          <span className="muted">
            {user.name} <span className="badge">{user.role}</span>
          </span>
          <button className="btn-link" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </nav>
  );
}
