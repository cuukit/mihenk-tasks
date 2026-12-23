import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { User } from '../../../shared/types.ts';
import { useApi } from '../api/ApiContext.tsx';
import { useAsync } from './useAsync.ts';

interface UsersValue {
  /** Everyone, including people who left: old tickets still name them. */
  users: User[];
  /** The people who can be given tickets. */
  activeUsers: User[];
  byId: Map<string, User>;
  loaded: boolean;
  reload(): void;
}

const UsersContext = createContext<UsersValue>({ users: [], activeUsers: [], byId: new Map(), loaded: false, reload: () => {} });

/** Loads the team once for every page that shows or picks people. */
export function UsersProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { data, status, reload } = useAsync(() => api.listUsers(), 'users');
  const value = useMemo<UsersValue>(() => {
    const users = data ?? [];
    return {
      users,
      activeUsers: users.filter((user) => user.active),
      byId: new Map(users.map((user) => [user.id, user])),
      loaded: status === 'success',
      reload,
    };
  }, [data, status, reload]);
  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>;
}

export function useUsers(): UsersValue {
  return useContext(UsersContext);
}

export function useUserName(id: string | null): string {
  const { byId } = useUsers();
  if (id === null) return 'Unassigned';
  return byId.get(id)?.name ?? id;
}
