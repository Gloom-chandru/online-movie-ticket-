import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#E11D48] text-white hover:bg-[#BE123C] shadow-glow',
        secondary:
          'bg-[#18181F] text-[#FAFAFA] border border-[#272730] hover:bg-[#23232D] hover:border-[#3A3A48]',
        gold:
          'bg-[#F59E0B] text-[#09090B] font-semibold hover:bg-[#D97706] shadow-goldGlow',
        ghost:
          'bg-transparent text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/5',
        outline:
          'border border-white/15 bg-white/[0.03] text-[#FAFAFA] hover:bg-white/[0.08]',
        danger:
          'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 hover:bg-[#EF4444]/25',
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
