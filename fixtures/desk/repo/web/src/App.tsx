import { ApiProvider } from './api/ApiContext.tsx';
import type { ApiClient } from './api/client.ts';
import { Layout } from './components/Layout.tsx';
import { ClockProvider, type Now } from './hooks/useClock.tsx';
import { UsersProvider } from './hooks/useUsers.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { EditTicketPage } from './pages/EditTicketPage.tsx';
import { NewTicketPage } from './pages/NewTicketPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { OutboxPage } from './pages/OutboxPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { RequesterViewPage } from './pages/RequesterViewPage.tsx';
import { TeamPage } from './pages/TeamPage.tsx';
import { TicketDetailPage } from './pages/TicketDetailPage.tsx';
import { TicketListPage } from './pages/TicketListPage.tsx';
import { matchPath, RouterProvider, useRouter } from './router.tsx';

export interface AppProps {
  client: ApiClient;
  initialPath?: string;
  clock?: Now;
  syncWithBrowser?: boolean;
}

function ticketId(params: Record<string, string> | null): number | null {
  return params && /^\d+$/.test(params.id) ? Number(params.id) : null;
}

function Routes() {
  const { path } = useRouter();
  if (matchPath('/', path) || matchPath('/tickets', path)) return <TicketListPage />;
  if (matchPath('/tickets/new', path)) return <NewTicketPage />;
  if (matchPath('/dashboard', path)) return <DashboardPage />;
  if (matchPath('/reports', path)) return <ReportsPage />;
  if (matchPath('/team', path)) return <TeamPage />;
  if (matchPath('/outbox', path)) return <OutboxPage />;
  const edit = ticketId(matchPath('/tickets/:id/edit', path));
  if (edit !== null) return <EditTicketPage key={edit} id={edit} />;
  const requesterView = ticketId(matchPath('/tickets/:id/requester-view', path));
  if (requesterView !== null) return <RequesterViewPage key={requesterView} id={requesterView} />;
  const detail = ticketId(matchPath('/tickets/:id', path));
  if (detail !== null) return <TicketDetailPage key={detail} id={detail} />;
  return <NotFoundPage />;
}

const systemNow: Now = () => new Date();

export function App({ client, initialPath = '/tickets', clock = systemNow, syncWithBrowser = false }: AppProps) {
  return (
    <ApiProvider client={client}>
      <ClockProvider value={clock}>
        <UsersProvider>
          <RouterProvider initialPath={initialPath} syncWithBrowser={syncWithBrowser}>
            <Layout>
              <Routes />
            </Layout>
          </RouterProvider>
        </UsersProvider>
      </ClockProvider>
    </ApiProvider>
  );
}
