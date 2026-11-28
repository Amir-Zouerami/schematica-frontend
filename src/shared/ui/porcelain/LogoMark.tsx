import { cn } from '@/shared/lib/cn';

/** The product's mark, from the same file the tab icon and the documentation use. */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo.svg" alt="" className={cn('brand-mark', className)} />;
}
