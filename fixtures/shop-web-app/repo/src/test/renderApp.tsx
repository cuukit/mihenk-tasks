import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createMemorySink } from '../analytics/sinks';
import { createMemoryClient, type MemoryClient } from '../api/memoryClient';
import { AppProviders } from '../app/AppProviders';
import { routes } from '../app/routes';
import { FIXED_NOW } from './factories';

interface RenderAppOptions {
  /** Defaults to a memory API over the seed data, on the same clock as the app. */
  api?: MemoryClient;
  /** The app's clock. Defaults to FIXED_NOW. */
  now?: Date;
}

/** Renders the whole app (layout, providers, routes) at `path`, the way a visitor meets it. */
export function renderApp(path = '/', { now = FIXED_NOW, api }: RenderAppOptions = {}) {
  const clock = () => now;
  const client = api ?? createMemoryClient({ now: clock });
  const analytics = createMemorySink();
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const result = render(
    <AppProviders api={client} now={clock} analytics={analytics}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...result, api: client, router, user, events: analytics.events };
}
