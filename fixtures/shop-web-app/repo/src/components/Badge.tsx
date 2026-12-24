import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'brand' | 'muted' | 'warning' | 'success';
  children: ReactNode;
}

export function Badge({ tone = 'brand', children }: BadgeProps) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
