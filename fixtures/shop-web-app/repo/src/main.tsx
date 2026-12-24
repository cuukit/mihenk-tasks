import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { createBeaconSink, noopSink } from './analytics/sinks';
import { createHttpClient } from './api/httpClient';
import { AppProviders } from './app/AppProviders';
import { routes } from './app/routes';
import './index.css';

// Without VITE_API_URL the app talks to the API the dev server carries (see README).
const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
const api = createHttpClient(apiUrl);
const collectorUrl = import.meta.env.VITE_COLLECTOR_URL as string | undefined;
const analytics = collectorUrl ? createBeaconSink(collectorUrl) : noopSink;
const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders api={api} analytics={analytics}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
