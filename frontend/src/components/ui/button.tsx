import { cva, type VariantProps } from 'class-variance-authority';
import { motion, type HTMLMotionProps } from 'motion/react';
import { pressable } from '@/lib/motion';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
  {
    variants: {
      variant: {
        default: 'primary',
        outline: 'border border-line bg-panel hover:bg-soft',
        ghost: 'text-muted hover:bg-soft hover:text-ink',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export function Button({
  className,
  variant,
  type = 'button',
  ...props
}: HTMLMotionProps<'button'> & VariantProps<typeof buttonVariants>) {
  return (
    <motion.button
      {...pressable}
      data-motion-control=""
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
