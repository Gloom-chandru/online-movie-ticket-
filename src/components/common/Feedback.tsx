import React from 'react';
import { cn } from '@/utils/cn';

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded-xl bg-[var(--surface)]', className)} />
);

export const MovieCardSkeleton: React.FC = () => (
  <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
    <Skeleton className="aspect-[2/3] w-full rounded-xl" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-3 w-1/2" />
    <Skeleton className="h-9 w-full" />
  </div>
);

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--primary)]/30 bg-[var(--surface)] text-[var(--primary)]">
      {icon}
    </div>
    <h3 className="font-heading text-xl font-semibold text-[var(--text-heading)]">{title}</h3>
    <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
