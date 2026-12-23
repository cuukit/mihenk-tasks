import { useApi } from '../api/ApiContext.tsx';
import { TicketForm } from '../components/TicketForm.tsx';
import { emptyFormValues } from '../lib/ticketFormValues.ts';
import { useRouter } from '../router.tsx';

export function NewTicketPage() {
  const api = useApi();
  const { navigate } = useRouter();
  return (
    <section>
      <h1>New ticket</h1>
      <TicketForm
        initialValues={emptyFormValues()}
        submitLabel="Create ticket"
        onSubmit={async (input) => {
          const ticket = await api.createTicket(input);
          navigate(`/tickets/${ticket.id}`);
        }}
        onCancel={() => navigate('/tickets')}
      />
    </section>
  );
}
