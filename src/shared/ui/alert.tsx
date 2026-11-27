import type { HTMLAttributes } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/shared/lib/cn';

const alertVariants = cva('rounded-xl border px-4 py-3 text-sm', {
  variants: {
    tone: {
      info: 'border-border bg-muted/50 text-foreground',
      success: 'border-emerald-500/40 bg-emerald-500/10 text-foreground',
      warning: 'border-amber-500/40 bg-amber-500/10 text-foreground',
      danger: 'border-destructive/50 bg-destructive/10 text-foreground',
    },
  },
  defaultVariants: { tone: 'info' },
});

interface AlertProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {}

function Alert({ className, tone, ...props }: AlertProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    />
  );
}

export { Alert };
