import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './utils.js';

/**
 * Accessible Badge / Status pill.
 * Never communicate status by colour alone — always pair with text label/icon.
 * Navy on yellow (#17345C on #F2C400) has high contrast (~8.9:1).
 */
export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
  {
    variants: {
      variant: {
        neutral: 'border-[#D9E1EC] bg-[#F5F7FA] text-[#17345C]',
        blue: 'border-[#C4DAF8] bg-[#EEF4FC] text-[#1456B8]',
        accent: 'border-[#E6BA00] bg-[#F2C400] text-[#17345C]',
        success: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]',
        warning: 'border-[#FDE68A] bg-[#FEF9C3] text-[#854D0E]',
        danger: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
