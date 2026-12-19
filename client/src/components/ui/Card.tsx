import { forwardRef, type HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export const cardVariants = cva('rounded-xl transition-transform duration-press', {
  variants: {
    tone: {
      surface: 'bg-surface-card text-deep-ink',
      cream: 'bg-warm-cream text-deep-ink',
      violet: 'bg-violet-soft text-deep-ink',
      amber: 'bg-amber-soft text-deep-ink',
      chili: 'bg-chili-soft text-deep-ink',
      lime: 'bg-lime-soft text-deep-ink',
    },
    large: {
      true: 'ink-card-lg',
      false: 'ink-card',
    },
    interactive: {
      true: 'hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer',
      false: '',
    },
  },
  defaultVariants: {
    tone: 'surface',
    large: false,
    interactive: false,
  },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, tone, large, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ tone, large, interactive }), className)}
      {...props}
    />
  )
);
Card.displayName = 'Card';
