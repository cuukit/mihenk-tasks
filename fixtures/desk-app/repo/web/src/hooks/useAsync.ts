import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data: T | undefined; error: undefined }
  | { status: 'success'; data: T; error: undefined }
  | { status: 'error'; data: T | undefined; error: Error };

/**
 * Runs `load` whenever `key` changes and keeps the last data while reloading,
 * so lists do not flash empty between pages.
 */
export function useAsync<T>(load: () => Promise<T>, key: string): AsyncState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading', data: undefined, error: undefined });
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    let ignore = false;
    setState((previous) => ({ status: 'loading', data: previous.data, error: undefined }));
    load().then(
      (data) => {
        if (!ignore) setState({ status: 'success', data, error: undefined });
      },
      (error: unknown) => {
        if (!ignore) {
          setState((previous) => ({
            status: 'error',
            data: previous.data,
            error: error instanceof Error ? error : new Error(String(error)),
          }));
        }
      },
    );
    return () => {
      ignore = true;
    };
    // `load` is a new function every render; `key` says when it asks for something else.
  }, [key, generation]);

  const reload = useCallback(() => setGeneration((n) => n + 1), []);
  return { ...state, reload };
}
