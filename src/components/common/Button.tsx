import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] disabled:pointer-events-none disabled:bg-[#F1F5F9] disabled:text-[var(--disabled)] disabled:border-[var(--border)] active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--primary)] text-[var(--surface)] hover:bg-[var(--primary-hover)] shadow-goldGlow',
        secondary:
          'bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] hover:bg-[var(--primary-soft)] hover:border-[var(--primary)] hover:text-[var(--primary-hover)]',
        gold:
          'bg-[var(--primary)] text-[var(--surface)] hover:bg-[var(--primary-hover)] shadow-goldGlow',
        burgundy:
          'bg-[var(--primary-hover)] text-[var(--surface)] border border-[var(--primary-hover)] hover:bg-[var(--primary)] shadow-burgundyGlow',
        ghost:
          'bg-transparent text-[var(--text-body)] hover:text-[var(--primary-hover)] hover:bg-[var(--primary-soft)]',
        outline:
          'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-hover)]',
        danger:
          'bg-[var(--primary-soft)] text-[var(--primary-hover)] border border-[var(--primary)]/35 hover:bg-[#FFE4E6]',
      },
      size: {
        sm: 'h-9 px-3.5 text-[13px]',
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
