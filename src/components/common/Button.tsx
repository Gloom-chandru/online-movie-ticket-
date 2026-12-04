import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B46A] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#D6B46A] text-[#0B0B0D] font-semibold hover:bg-[#E8D5A3] shadow-goldGlow',
        secondary:
          'bg-[#202026] text-[#F5F1E8] border border-[#343238] hover:bg-[#29292F] hover:border-[#D6B46A]/50',
        gold:
          'bg-gradient-to-r from-[#D6B46A] to-[#E8D5A3] text-[#0B0B0D] font-semibold hover:opacity-95 shadow-goldGlow',
        burgundy:
          'bg-[#701C35] text-[#F5F1E8] border border-[#8D2645]/60 hover:bg-[#84223F] shadow-burgundyGlow',
        ghost:
          'bg-transparent text-[#A7A5A1] hover:text-[#F5F1E8] hover:bg-[#202026]',
        outline:
          'border border-[#343238] bg-[#151519]/80 text-[#F5F1E8] hover:border-[#D6B46A]/60 hover:bg-[#202026]',
        danger:
          'bg-[#701C35]/25 text-[#E8A5B5] border border-[#701C35]/60 hover:bg-[#701C35]/40',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-sm font-semibold',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
