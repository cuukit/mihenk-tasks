import { useEffect, useState } from 'react';

/**
 * State mirrored to localStorage under `key`. Falls back to `initial` when the
 * stored value is missing or not valid JSON (an old format, a manual edit).
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or quota: the state still works for this visit.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
