import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useGateways } from '@/entities/gateways/gateways';
import { queryKeys } from '@/shared/api/queryKeys';
import { counted } from '@/shared/lib/counted';
import { formatDateTime } from '@/shared/lib/formatDate';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { toast } from '@/shared/ui/porcelain/toast';

export function MaintenancePanel() {
  const { admin } = useGateways();
  const client = useQueryClient();
  const integrity = useQuery({
    queryKey: queryKeys.admin.integrity(),
    queryFn: ({ signal }) => admin.integrity(signal),
  });
  const backups = useQuery({
    queryKey: queryKeys.admin.backups(),
    queryFn: ({ signal }) => admin.backups(signal),
  });
  const backup = useMutation({
    mutationFn: () => admin.createBackup(),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.admin.backups() }),
  });
  const prune = useMutation({
    mutationFn: () => admin.pruneSessions(),
    onSuccess: () => toast('Expired sessions and tokens were removed'),
  });
  const report = integrity.data;

  return (
    <div className="stack">
      {report === undefined ? null : (
        <div className="inline-form">
          <b>
            {report.valid
              ? 'The database is healthy.'
              : `${counted(report.issues.length, 'integrity issue')} found.`}
          </b>
          <span className="hint-text">
            {report.provider} · schema {report.schemaVersion} ·{' '}
            {counted(report.recordCount, 'record')} · checked {formatDateTime(report.checkedAt)}
          </span>
          {report.issues.map((issue) => (
            <span key={`${issue.code}:${issue.message}`} className="error-text">
              {issue.message}
            </span>
          ))}
        </div>
      )}
      <div className="row-wrap">
        <button
          type="button"
          className="button button-main"
          disabled={backup.isPending}
          onClick={() => backup.mutate()}
        >
          {backup.isPending ? 'Creating backup…' : 'Create backup'}
        </button>
        <button
          type="button"
          className="button"
          disabled={prune.isPending}
          onClick={() => prune.mutate()}
        >
          Remove expired sessions
        </button>
      </div>
      <ErrorText errors={[integrity.error, backups.error, backup.error, prune.error]} />
      <p className="hint-text">A backup taken on SQLite restores onto PostgreSQL, and back.</p>
      {backups.data?.length === 0 ? <p className="empty">No backups yet.</p> : null}
      {backups.data?.map((entry) => (
        <div key={entry.id} className="member">
          <code className="member-name">{entry.id}</code>
          <span className="hint-text">
            {formatDateTime(entry.createdAt)} · {(entry.sizeBytes / 1024).toFixed(1)} KB
          </span>
        </div>
      ))}
    </div>
  );
}
