import React from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'gold' | 'burgundy' | 'success' | 'warning' | 'danger' | 'outline';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  children,
  ...props
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#F8FAFC] text-[var(--text-heading)] border border-[var(--border)]',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary-hover)] border border-[var(--primary)]/35 font-bold',
    gold: 'bg-[var(--primary-soft)] text-[var(--primary-hover)] border border-[var(--primary)]/35 font-bold',
    burgundy: 'bg-[var(--primary)] text-[var(--surface)] border border-[var(--primary)] font-bold',
    success: 'bg-[#ECFDF5] text-[var(--success)] border border-[var(--success)]/30 font-semibold',
    warning: 'bg-[var(--primary-soft)] text-[var(--primary-hover)] border border-[var(--primary)]/30 font-semibold',
    danger: 'bg-[var(--primary-soft)] text-[var(--primary-hover)] border border-[var(--primary)]/35 font-semibold',
    outline: 'bg-[var(--surface)] text-[var(--text-body)] border border-[var(--border)]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-semibold tracking-wide',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
