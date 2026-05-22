import { useEffect, useState } from 'react';
import { api, apiError } from '../api/client.js';

export default function MemberPicker({ projectId, currentMembers, onAdded }) {
  const [allUsers, setAllUsers] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/users')
      .then((r) => setAllUsers(r.data.users))
      .catch((e) => setError(apiError(e)));
  }, []);

  const memberIds = new Set(currentMembers.map((m) => m.user.id));
  const available = allUsers.filter((u) => !memberIds.has(u.id));

  const add = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post(`/projects/${projectId}/members`, { userId: selected });
      onAdded?.(data.membership);
      setSelected('');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="row">
      <select value={selected} onChange={(e) => setSelected(e.target.value)} disabled={busy}>
        <option value="">Select a user…</option>
        {available.map((u) => (
          <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
        ))}
      </select>
      <button className="btn primary" type="button" onClick={add} disabled={!selected || busy}>
        {busy ? 'Adding…' : 'Add member'}
      </button>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
