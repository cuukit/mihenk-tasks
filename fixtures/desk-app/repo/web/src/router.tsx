import { createContext, useCallback, useContext, useEffect, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

interface RouterValue {
  path: string;
  navigate(to: string, options?: { replace?: boolean }): void;
}

const RouterContext = createContext<RouterValue | null>(null);

interface RouterProviderProps {
  initialPath: string;
  /** Mirror the path in the address bar. Off in tests, where each render has its own history. */
  syncWithBrowser?: boolean;
  children: ReactNode;
}

export function RouterProvider({ initialPath, syncWithBrowser = false, children }: RouterProviderProps) {
  const [path, setPath] = useState(initialPath);

  useEffect(() => {
    if (!syncWithBrowser) return;
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [syncWithBrowser]);

  const navigate = useCallback(
    (to: string, options: { replace?: boolean } = {}) => {
      if (syncWithBrowser) {
        if (options.replace) window.history.replaceState(null, '', to);
        else window.history.pushState(null, '', to);
      }
      setPath(to);
    },
    [syncWithBrowser],
  );

  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error('useRouter must be used inside <RouterProvider>');
  return value;
}

export type RouteParams = Record<string, string>;

/** Matches "/tickets/:id" style patterns against a path. */
export function matchPath(pattern: string, path: string): RouteParams | null {
  const expected = pattern.split('/').filter(Boolean);
  const actual = path.split('?')[0].split('/').filter(Boolean);
  if (expected.length !== actual.length) return null;
  const params: RouteParams = {};
  for (let i = 0; i < expected.length; i++) {
    if (expected[i].startsWith(':')) params[expected[i].slice(1)] = decodeURIComponent(actual[i]);
    else if (expected[i] !== actual[i]) return null;
  }
  return params;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate(to);
  }
  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
