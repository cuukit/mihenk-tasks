import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { TicketForm } from '../components/TicketForm.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { formValuesFromTicket } from '../lib/ticketFormValues.ts';
import { useRouter } from '../router.tsx';

export function EditTicketPage({ id }: { id: number }) {
  const api = useApi();
  const { navigate } = useRouter();
  const ticket = useAsync(() => api.getTicket(id), `ticket-${id}`);

  return (
    <section>
      <h1>Edit ticket</h1>
      {ticket.status === 'error' && <ErrorMessage error={ticket.error} />}
      {ticket.status === 'loading' && <Loading label="Loading ticket…" />}
      {ticket.status === 'success' && (
        <TicketForm
          initialValues={formValuesFromTicket(ticket.data)}
          submitLabel="Save changes"
          onSubmit={async (input) => {
            await api.updateTicket(id, input);
            navigate(`/tickets/${id}`);
          }}
          onCancel={() => navigate(`/tickets/${id}`)}
        />
      )}
    </section>
  );
}
