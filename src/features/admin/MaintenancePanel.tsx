import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';

import type { Backup } from '@/entities/administration/adminGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { queryKeys } from '@/shared/api/queryKeys';
import { counted } from '@/shared/lib/counted';
import { formatDateTime } from '@/shared/lib/formatDate';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

export function MaintenancePanel() {
  const { admin } = useGateways();
  const client = useQueryClient();
  const [deleting, setDeleting] = useState<Backup | null>(null);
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
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.admin.backups() });
      toast('Backup created');
    },
  });
  const download = useMutation({
    mutationFn: (entry: Backup) => admin.readBackup(entry.id),
    onSuccess: (detail) => {
      const blob = new Blob([JSON.stringify(detail.snapshot, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${detail.summary.id}.json`;
      link.click();
      // Give browsers a moment to read the Blob before revoking the object URL.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const remove = useMutation({
    mutationFn: (entry: Backup) => admin.deleteBackup(entry.id),
    onSuccess: async () => {
      setDeleting(null);
      await client.invalidateQueries({ queryKey: queryKeys.admin.backups() });
      toast('Backup deleted');
    },
  });
  const prune = useMutation({
    mutationFn: () => admin.pruneSessions(),
    onSuccess: () => toast('Expired sessions and tokens were removed'),
  });
  const report = integrity.data;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Maintenance</h1>
          <p>Check database integrity, create portable backups and prune expired sessions.</p>
        </div>
      </div>

      <div className="admin-card admin-health-banner">
        <div
          className={`admin-health-icon${report !== undefined && !report.valid ? ' is-bad' : ''}`}
        >
          {report === undefined || report.valid ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <ShieldAlert className="size-5" />
          )}
        </div>
        <div className="admin-health-meta">
          <h2>
            {report === undefined
              ? integrity.isError
                ? 'Could not check database integrity'
                : 'Checking database integrity…'
              : report.valid
                ? 'The database is healthy'
                : `${counted(report.issues.length, 'integrity issue')} found`}
          </h2>
          <p>
            {report === undefined
              ? 'You can still create backups or remove expired sessions.'
              : `${report.provider} · schema ${report.schemaVersion} · ${counted(report.recordCount, 'record')} · checked ${formatDateTime(report.checkedAt)}`}
          </p>
          {report?.issues.map((issue) => (
            <span key={`${issue.code}:${issue.message}`} className="error-text block mt-1">
              {issue.message}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="button"
            disabled={prune.isPending}
            onClick={() => prune.mutate()}
          >
            Remove expired sessions
          </button>
          <button
            type="button"
            className="button button-main"
            disabled={backup.isPending}
            onClick={() => backup.mutate()}
          >
            {backup.isPending ? 'Creating backup…' : 'Create backup'}
          </button>
        </div>
      </div>

      <ErrorText
        errors={[integrity.error, backups.error, backup.error, download.error, prune.error]}
      />

      <div className="admin-card overflow-hidden">
        <div className="admin-card-head">
          <h2>Backups</h2>
          <span className="hint-text">A backup taken on SQLite restores onto PostgreSQL, and back.</span>
        </div>
        {backups.data?.length === 0 ? <p className="empty">No backups yet.</p> : null}
        {backups.data?.map((entry) => (
          <div key={entry.id} className="admin-backup-row">
            <code className="admin-backup-id">{entry.id}</code>
            <span className="admin-backup-meta">
              {formatDateTime(entry.createdAt)} · {(entry.sizeBytes / 1024).toFixed(1)} KB
            </span>
            <button
              type="button"
              className="link-button"
              disabled={download.isPending && download.variables?.id === entry.id}
              onClick={() => download.mutate(entry)}
            >
              {download.isPending && download.variables?.id === entry.id
                ? 'Downloading…'
                : 'Download'}
            </button>
            <button
              type="button"
              className="link-button !text-[var(--danger)]"
              onClick={() => {
                remove.reset();
                setDeleting(entry);
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {deleting === null ? null : (
        <ConfirmModal
          title="Delete backup?"
          confirmLabel="Delete backup"
          pending={remove.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => setDeleting(null)}
        >
          Backup <code>{deleting.id}</code> will be permanently removed from the server.
        </ConfirmModal>
      )}
    </>
  );
}
