import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClockProvider } from '../hooks/useClock.tsx';
import { SlaIndicator } from './SlaIndicator.tsx';

function renderAt(now: string, ticket: { slaDueAt: string; resolvedAt: string | null }) {
  return render(
    <ClockProvider value={() => new Date(now)}>
      <SlaIndicator ticket={ticket} />
    </ClockProvider>,
  );
}

describe('SlaIndicator', () => {
  const due = '2026-03-10T16:00:00.000Z';

  it('shows the time left', () => {
    renderAt('2026-03-10T12:40:00Z', { slaDueAt: due, resolvedAt: null });
    expect(screen.getByText('Due in 3h 20m')).toBeInTheDocument();
  });

  it('shows a breach', () => {
    renderAt('2026-03-10T17:00:00Z', { slaDueAt: due, resolvedAt: null });
    expect(screen.getByText('Breached')).toBeInTheDocument();
  });

  it('shows a met target for resolved tickets', () => {
    renderAt('2026-03-11T00:00:00Z', { slaDueAt: due, resolvedAt: '2026-03-10T15:00:00.000Z' });
    expect(screen.getByText('Met')).toBeInTheDocument();
  });
});
