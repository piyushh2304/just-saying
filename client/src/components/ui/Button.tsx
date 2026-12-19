import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export const buttonVariants = cva(
  'ink-btn inline-flex items-center justify-center gap-gutter-sm font-label cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet focus-visible:ring-offset-2',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary',
        secondary: 'bg-toxic-lime text-dark-ink',
        amber: 'bg-flame-amber text-dark-ink',
        destructive: 'bg-chili-red text-dark-ink',
        surface: 'bg-surface-card text-deep-ink',
        icon: 'bg-surface-card text-deep-ink w-11 h-11 p-0 rounded',
      },
      size: {
        sm: 'px-3 py-1.5 text-label-sm rounded-sm',
        md: 'px-5 py-2.5 text-label-lg rounded',
        lg: 'px-6 py-4 text-title-md rounded',
        icon: 'w-11 h-11 p-0 rounded',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Renders child element directly via Radix Slot (shadcn/ui pattern). */
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const resolvedSize = variant === 'icon' ? 'icon' : size;
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size: resolvedSize }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
