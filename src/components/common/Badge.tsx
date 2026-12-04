import React from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'outline';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  children,
  ...props
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#1F1F28] text-[#D4D4D8] border border-white/10',
    primary: 'bg-[#E11D48]/15 text-[#FB7185] border border-[#E11D48]/30',
    gold: 'bg-[#F59E0B]/15 text-[#FBBF24] border border-[#F59E0B]/30',
    success: 'bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/30',
    warning: 'bg-[#F59E0B]/15 text-[#FBBF24] border border-[#F59E0B]/30',
    danger: 'bg-[#EF4444]/15 text-[#F87171] border border-[#EF4444]/30',
    outline: 'bg-transparent text-[#A1A1AA] border border-white/15',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-wide',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
