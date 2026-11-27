import { useInfiniteQuery } from '@tanstack/react-query';

import { useGateways } from '@/entities/gateways/gateways';
import { activityQuery } from '@/features/activity/activity';
import { ChangelogList } from '@/features/activity/ChangelogList';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

export function ChangelogSection({ projectId }: { projectId: string }) {
  const { collaboration } = useGateways();
  const changelog = useInfiniteQuery(activityQuery(collaboration, projectId));

  return (
    <section className="card-porcelain mx-auto max-w-3xl p-5">
      <h1 className="text-lg font-bold text-[var(--strong)]">Changelog</h1>
      <ErrorText errors={[changelog.error]} />
      {changelog.isPending ? (
        <p className="empty">Loading…</p>
      ) : (
        <ChangelogList
          events={changelog.data?.pages.flatMap((page) => page.items) ?? []}
          empty="No changelog entries found for this project."
        />
      )}
      {changelog.hasNextPage ? (
        <button
          type="button"
          className="link-button"
          onClick={() => void changelog.fetchNextPage()}
        >
          Load older entries
        </button>
      ) : null}
    </section>
  );
}
