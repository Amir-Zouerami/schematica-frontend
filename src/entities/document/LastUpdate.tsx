import { useQuery } from '@tanstack/react-query';

import { useGateways } from '@/entities/gateways/gateways';

const format = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });

/** When the document was last saved, in both calendars. Shown where two people's edits meet. */
export function LastUpdate({ projectId }: { projectId: string }) {
  const { documents } = useGateways();
  const revisions = useQuery({
    queryKey: ['revisions', projectId],
    queryFn: ({ signal }) => documents.revisions(projectId, signal),
    staleTime: 0,
  });
  const latest = [...(revisions.data ?? [])].sort((a, b) => b.revision - a.revision)[0];
  if (latest === undefined) return null;

  return (
    <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4">
      <dt className="hint-text">Last update</dt>
      <dd>{format(latest.createdAt, 'en-GB')}</dd>
      <dt className="hint-text" lang="fa" dir="rtl">
        آخرین تغییر
      </dt>
      <dd lang="fa">
        <bdi dir="rtl">{format(latest.createdAt, 'fa-IR')}</bdi>
      </dd>
    </dl>
  );
}
