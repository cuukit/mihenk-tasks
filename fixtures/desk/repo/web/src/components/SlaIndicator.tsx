import { slaRemainingMs, slaState } from '../../../shared/sla.ts';
import type { Ticket } from '../../../shared/types.ts';
import { useNow } from '../hooks/useClock.tsx';
import { formatDateTime, formatDuration } from '../lib/format.ts';

type SlaTicket = Pick<Ticket, 'slaDueAt' | 'resolvedAt'>;

export function SlaIndicator({ ticket }: { ticket: SlaTicket }) {
  const now = useNow();
  const state = slaState(ticket, now);
  const title = `Target: ${formatDateTime(ticket.slaDueAt)}`;
  let text: string;
  switch (state) {
    case 'met':
      text = 'Met';
      break;
    case 'breached':
      text = 'Breached';
      break;
    default:
      text = `Due in ${formatDuration(slaRemainingMs(ticket, now))}`;
  }
  return (
    <span className={`sla sla-${state}`} title={title}>
      {text}
    </span>
  );
}
