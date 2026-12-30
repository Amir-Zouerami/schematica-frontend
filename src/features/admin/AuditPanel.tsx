import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AuditFilter } from '@/entities/administration/adminGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { adminUsersQuery } from '@/features/admin/queries';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDateTime } from '@/shared/lib/formatDate';
import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { Drawer } from '@/shared/ui/porcelain/Drawer';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Pager } from '@/shared/ui/porcelain/Pager';

export function AuditPanel() {
  const { admin } = useGateways();
  const users = useQuery(adminUsersQuery(admin));
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<AuditFilter>({});
  const [details, setDetails] = useState<string | null>(null);
  const events = useQuery({
    queryKey: queryKeys.admin.audit(page, filter),
    queryFn: ({ signal }) => admin.auditEvents(page, filter, signal),
    placeholderData: (previous) => previous,
  });

  /** An empty box means the filter is not applied. */
  const set = (key: keyof AuditFilter, value: string) => {
    const next = { ...filter };
    if (value.trim() === '') delete next[key];
    else next[key] = value.trim();
    setFilter(next);
    setPage(1);
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Audit trail</h1>
          <p>Immutable log of administrative, access, project and import actions.</p>
        </div>
      </div>

      <ErrorText errors={[events.error]} />

      <div className="admin-card overflow-hidden">
        <div className="admin-toolbar">
          <select
            className="control control-small"
            aria-label="Filter by actor"
            value={filter.actorId ?? ''}
            onChange={(event) => set('actorId', event.target.value)}
          >
            <option value="">Every actor</option>
            {users.data?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.displayName}
              </option>
            ))}
          </select>
          <input
            className="control control-small w-56"
            aria-label="Filter by action"
            placeholder="Action, e.g. project.created"
            dir="ltr"
            value={filter.action ?? ''}
            onChange={(event) => set('action', event.target.value)}
          />
          <input
            className="control control-small w-48"
            aria-label="Filter by target"
            placeholder="Target id"
            dir="ltr"
            value={filter.targetId ?? ''}
            onChange={(event) => set('targetId', event.target.value)}
          />
        </div>

        <div className="table-scroll">
          <table className="data-table data-table-stack">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>What happened</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {events.data?.items.map((event) => (
                <tr key={event.id}>
                  <td className="whitespace-nowrap hint-text">{formatDateTime(event.occurredAt)}</td>
                  <td dir="auto" className="font-semibold text-[var(--strong)]">
                    {event.actor.displayName ?? 'Someone'}
                  </td>
                  <td>
                    <code className="admin-action-code" dir="ltr">
                      {event.action}
                    </code>
                  </td>
                  <td dir="auto">{event.summary}</td>
                  <td className="cell-actions">
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => setDetails(JSON.stringify(event, null, 2))}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {events.data?.items.length === 0 ? <p className="empty">No events found.</p> : null}

        <div className="admin-card-footer">
          <span>
            Page {page} of {events.data?.meta.totalPages ?? 1}
          </span>
          <Pager page={page} totalPages={events.data?.meta.totalPages ?? 1} onPage={setPage} />
        </div>
      </div>

      {details === null ? null : (
        <Drawer title="Audit event" onClose={() => setDetails(null)}>
          <CodeBlock code={details} language="json" />
        </Drawer>
      )}
    </>
  );
}
