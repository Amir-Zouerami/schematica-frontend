import { cn } from '@/shared/lib/cn';

const methodTone: Readonly<Record<string, string>> = {
  get: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  post: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  put: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  patch: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  delete: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
};

export function MethodBadge({ method, className }: { method: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-w-14 justify-center rounded-md px-2 py-0.5 font-mono text-xs font-semibold uppercase',
        methodTone[method.toLowerCase()] ?? 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {method}
    </span>
  );
}
