import { Skeleton } from '@/shared/ui/skeleton';

export function PageLoading() {
  return (
    <div className="grid gap-4 p-6">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}
