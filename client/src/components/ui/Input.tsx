import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'ink-input bg-warm-cream text-deep-ink placeholder:text-ink-muted rounded px-3.5 py-2.5 font-body text-body-md disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
