import { useState } from 'react';
import type { User } from '../../../shared/types.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { useUsers } from '../hooks/useUsers.tsx';

export function TeamPage() {
  const api = useApi();
  const { users, loaded, reload } = useUsers();
  const [failure, setFailure] = useState<unknown>();
  const [busy, setBusy] = useState<string>();

  async function setActive(user: User, active: boolean) {
    setFailure(undefined);
    setBusy(user.id);
    try {
      await api.updateUser(user.id, { active });
      reload();
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <section>
      <h1>Team</h1>
      <p>People who leave are deactivated: they keep their name on old tickets but cannot be given new ones.</p>
      {failure !== undefined && <ErrorMessage error={failure} />}
      {!loaded && <Loading label="Loading the team…" />}
      {loaded && (
        <table className="team" aria-label="Team">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.active ? 'Active' : 'Left'}</td>
                <td>
                  <button
                    type="button"
                    disabled={busy === user.id}
                    aria-label={`${user.active ? 'Deactivate' : 'Reactivate'} ${user.name}`}
                    onClick={() => setActive(user, !user.active)}
                  >
                    {user.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
