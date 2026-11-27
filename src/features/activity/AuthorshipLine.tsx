import { useQuery } from '@tanstack/react-query';

import type { RequestTarget } from '@/entities/collaboration/collaborationGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDateTime } from '@/shared/lib/formatDate';

/** Who created a request and who changed it last, when that is known. */
export function AuthorshipLine({
  projectId,
  target,
}: {
  projectId: string;
  target: RequestTarget;
}) {
  const { collaboration } = useGateways();
  const authorship = useQuery({
    // Under `activity`, so saving a request refreshes it along with the history.
    queryKey: queryKeys.authorship(projectId, target.method, target.path),
    queryFn: ({ signal }) => collaboration.authorship(projectId, target, signal),
  });
  const entries = [
    ['Created by', authorship.data?.createdBy],
    ['Last edited by', authorship.data?.updatedBy],
  ] as const;

  return (
    <>
      {entries.map(([label, author]) =>
        author ? (
          <span key={label} className="hint-text" title={formatDateTime(author.at)}>
            {label} <bdi>{author.displayName ?? 'someone'}</bdi>
          </span>
        ) : null,
      )}
    </>
  );
}
