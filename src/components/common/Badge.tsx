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
    default: 'bg-[#242838] text-[#FF8A9D] border border-[#363B4E]',
    primary: 'bg-[#F84464]/15 text-[#FF8A9D] border border-[#F84464]/45',
    gold: 'bg-[#F84464]/20 text-[#FF8A9D] border border-[#F84464]/45',
    burgundy: 'bg-[#B81D3A]/35 text-white border border-[#B81D3A]/80',
    success: 'bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/35',
    warning: 'bg-[#F59E0B]/15 text-[#FCD34D] border border-[#F59E0B]/35',
    danger: 'bg-[#B81D3A]/30 text-[#FCA5A5] border border-[#B81D3A]/60',
    outline: 'bg-transparent text-[#B2B8C8] border border-[#363B4E]',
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
