import type { ReactNode } from 'react';

import type { Activity } from '@/entities/collaboration/collaborationGateway';

import { formatDate } from '@/shared/lib/formatDate';
import { initials } from '@/shared/lib/initials';
import { ByPerson } from '@/shared/ui/porcelain/ByPerson';

export function ChangelogList(props: {
  events: readonly Activity[];
  empty: string;
  action?: (event: Activity) => ReactNode;
}) {
  if (props.events.length === 0) return <p className="empty">{props.empty}</p>;
  return (
    <ul>
      {props.events.map((event) => (
        <li key={event.id} className="entry">
          <span className="avatar">{initials(event.actor.displayName ?? '?')}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[var(--strong)]">
              <ByPerson sentence={event.summary} person={event.actor.displayName ?? ''} />
            </p>
            <small className="text-[var(--dim)]">
              <bdi>{event.actor.displayName ?? 'Someone'}</bdi> · {formatDate(event.occurredAt)}
            </small>
          </div>
          {props.action?.(event)}
        </li>
      ))}
    </ul>
  );
}
