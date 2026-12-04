import React from 'react';
import { cn } from '@/utils/cn';

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded-xl bg-[#202026]', className)} />
);

export const MovieCardSkeleton: React.FC = () => (
  <div className="space-y-3 rounded-2xl border border-[#343238] bg-[#151519] p-3">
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
  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#343238] bg-[#151519] px-6 py-16 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D6B46A]/30 bg-[#202026] text-[#D6B46A]">
      {icon}
    </div>
    <h3 className="font-heading text-xl font-semibold text-[#F5F1E8]">{title}</h3>
    <p className="mt-2 max-w-md text-sm text-[#A7A5A1]">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
