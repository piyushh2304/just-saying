import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '../../lib/utils';

export const Slider = forwardRef<
  ElementRef<typeof SliderPrimitive.Root>,
  ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn('relative flex w-full touch-none select-none items-center', className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden rounded-full bg-cream-muted border-2 border-dark-ink">
      <SliderPrimitive.Range className="absolute h-full bg-flame-amber" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      className="block h-6 w-6 rounded-full bg-toxic-lime border-2 border-dark-ink shadow-[2px_2px_0px_#1A1A2E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet"
    />
  </SliderPrimitive.Root>
));
Slider.displayName = 'Slider';
