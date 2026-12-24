import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApiClient } from './api/client.ts';
import { App } from './App.tsx';
import './styles.css';

// There is no sign-in yet: the desk acts as the first agent on the team.
const client = createApiClient({ userId: 'u1' });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App client={client} initialPath={window.location.pathname} syncWithBrowser />
  </StrictMode>,
);
