import { NotFoundError } from '../errors.ts';

/** Route ids are positive integers; anything else cannot name a ticket. */
export function ticketIdParam(raw: string | undefined): number {
  if (raw === undefined || !/^\d+$/.test(raw)) throw new NotFoundError(`Ticket ${raw} was not found.`);
  return Number(raw);
}
