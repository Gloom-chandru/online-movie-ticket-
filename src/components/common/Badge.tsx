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
    default: 'bg-[#202026] text-[#E8D5A3] border border-[#343238]',
    primary: 'bg-[#D6B46A]/15 text-[#E8D5A3] border border-[#D6B46A]/40',
    gold: 'bg-[#D6B46A]/20 text-[#D6B46A] border border-[#D6B46A]/45',
    burgundy: 'bg-[#701C35]/35 text-[#F5F1E8] border border-[#701C35]/80',
    success: 'bg-[#79A88A]/15 text-[#79A88A] border border-[#79A88A]/35',
    warning: 'bg-[#D6B46A]/15 text-[#E8D5A3] border border-[#D6B46A]/35',
    danger: 'bg-[#701C35]/30 text-[#E5A3B3] border border-[#701C35]/60',
    outline: 'bg-transparent text-[#A7A5A1] border border-[#343238]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wider',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
