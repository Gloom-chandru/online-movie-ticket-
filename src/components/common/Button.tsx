import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F84464] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#F84464] text-white font-semibold hover:bg-[#E03453] shadow-goldGlow',
        secondary:
          'bg-[#242838] text-[#FFFFFF] border border-[#363B4E] hover:bg-[#2E3346] hover:border-[#F84464]/50',
        gold:
          'bg-gradient-to-r from-[#F84464] to-[#E03453] text-white font-semibold hover:opacity-95 shadow-goldGlow',
        burgundy:
          'bg-[#B81D3A] text-white border border-[#D92B4B]/60 hover:bg-[#9E1630] shadow-burgundyGlow',
        ghost:
          'bg-transparent text-[#B2B8C8] hover:text-[#FFFFFF] hover:bg-[#242838]',
        outline:
          'border border-[#363B4E] bg-[#1B1E2B]/80 text-[#FFFFFF] hover:border-[#F84464]/60 hover:bg-[#242838]',
        danger:
          'bg-[#B81D3A]/25 text-[#FCA5A5] border border-[#B81D3A]/60 hover:bg-[#B81D3A]/40',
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
