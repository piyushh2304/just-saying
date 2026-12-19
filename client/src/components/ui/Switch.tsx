import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '../../lib/utils';

export const Switch = forwardRef<
  ElementRef<typeof SwitchPrimitive.Root>,
  ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'ink-pill relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-cream-muted transition-colors data-[state=checked]:bg-toxic-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className="pointer-events-none block h-5 w-5 rounded-full bg-surface-card border-2 border-dark-ink transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]"
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = 'Switch';
