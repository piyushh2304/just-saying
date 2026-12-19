import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export const badgeVariants = cva(
  'ink-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full shrink-0',
  {
    variants: {
      tone: {
        lime: 'bg-toxic-lime text-dark-ink',
        amber: 'bg-flame-amber text-dark-ink',
        chili: 'bg-chili-red text-dark-ink',
        violet: 'bg-violet-soft text-deep-ink',
        cream: 'bg-warm-cream text-deep-ink',
        'soft-lime': 'bg-lime-soft text-deep-ink',
        'soft-amber': 'bg-amber-soft text-deep-ink',
        'soft-chili': 'bg-chili-soft text-deep-ink',
      },
      mono: {
        true: 'font-mono text-mono-sm tabular-nums',
        false: 'font-label text-label-sm',
      },
    },
    defaultVariants: {
      tone: 'cream',
      mono: false,
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, mono, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, mono }), className)} {...props} />;
}
