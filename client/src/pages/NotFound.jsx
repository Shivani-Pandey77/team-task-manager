import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="container">
      <h1>Not found</h1>
      <p className="muted">The page you’re looking for doesn’t exist.</p>
      <Link to="/">Go to dashboard</Link>
    </main>
  );
}
