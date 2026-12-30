import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FolderKanban, Plus, ShieldCheck, UserPlus } from 'lucide-react';

import { useGateways } from '@/entities/gateways/gateways';
import { namespaceAccessQuery } from '@/entities/namespace/queries';
import { Avatar } from '@/entities/people/Avatar';
import { teamsQuery } from '@/entities/people/queries';
import { adminUsersQuery } from '@/features/admin/queries';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDateTime } from '@/shared/lib/formatDate';
import { toast } from '@/shared/ui/porcelain/toast';

export type AdminSectionKey =
  | 'overview'
  | 'users'
  | 'teams'
  | 'namespaces'
  | 'sign-up'
  | 'audit'
  | 'maintenance';

export function OverviewPanel({
  onNavigate,
  onCreateUser,
}: {
  onNavigate: (section: AdminSectionKey) => void;
  onCreateUser: () => void;
}) {
  const { admin, namespaces: namespaceGateway, people, projects } = useGateways();
  const client = useQueryClient();
  const users = useQuery(adminUsersQuery(admin));
  const teams = useQuery(teamsQuery(people));
  const namespaces = useQuery(namespaceAccessQuery(namespaceGateway));
  const projectList = useQuery({
    queryKey: queryKeys.projects.list('all', 1),
    queryFn: ({ signal }) => projects.list(1, 'all', signal),
  });
  const integrity = useQuery({
    queryKey: queryKeys.admin.integrity(),
    queryFn: ({ signal }) => admin.integrity(signal),
  });
  const signUp = useQuery({
    queryKey: queryKeys.admin.signUpSettings(),
    queryFn: ({ signal }) => admin.signUpSettings(signal),
  });
  const recentAudit = useQuery({
    queryKey: queryKeys.admin.audit(1, {}),
    queryFn: ({ signal }) => admin.auditEvents(1, {}, signal),
  });

  const backup = useMutation({
    mutationFn: () => admin.createBackup(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.admin.backups() });
      toast('Backup created');
    },
    onError: (error) => {
      toast(error instanceof Error ? error.message : 'Could not create backup');
    },
  });

  const allUsers = users.data ?? [];
  const activeCount = allUsers.filter((u) => u.status === 'active').length;
  const deactivatedCount = allUsers.length - activeCount;
  const unconfirmedCount = allUsers.filter((u) => !u.emailVerified).length;
  const projectTotal = projectList.data?.meta.totalItems ?? 0;
  const namespaceCount = namespaces.data?.length ?? 0;
  const teamCount = teams.data?.length ?? 0;
  const report = integrity.data;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Instance overview</h1>
          <p>Health, people, namespaces and recent administrative activity at a glance.</p>
        </div>
        <button type="button" className="button button-main" onClick={onCreateUser}>
          <Plus className="size-4" />
          Create account
        </button>
      </div>

      <div className="admin-stats">
        <div className="admin-card admin-stat">
          <span className="admin-stat-label">Active users</span>
          <span className="admin-stat-value">{users.isSuccess ? activeCount : '—'}</span>
          <span className="admin-stat-meta">
            {users.isSuccess
              ? `${deactivatedCount} deactivated · ${unconfirmedCount} unconfirmed`
              : 'Loading…'}
          </span>
        </div>
        <div className="admin-card admin-stat">
          <span className="admin-stat-label">Projects</span>
          <span className="admin-stat-value">{projectList.isSuccess ? projectTotal : '—'}</span>
          <span className="admin-stat-meta">
            {namespaces.isSuccess
              ? `Across ${namespaceCount} ${namespaceCount === 1 ? 'namespace' : 'namespaces'}`
              : 'Loading…'}
          </span>
        </div>
        <div className="admin-card admin-stat">
          <span className="admin-stat-label">Teams</span>
          <span className="admin-stat-value">{teams.isSuccess ? teamCount : '—'}</span>
          <span className="admin-stat-meta">Shared role groups</span>
        </div>
        <div className="admin-card admin-stat">
          <span className="admin-stat-label">Database records</span>
          <span className="admin-stat-value">
            {report === undefined ? '—' : report.recordCount.toLocaleString()}
          </span>
          <span className="admin-stat-meta">
            {report === undefined ? 'Checking…' : `${report.provider} · schema v${report.schemaVersion}`}
          </span>
        </div>
      </div>

      <div className="admin-two-col">
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Recent audit activity</h2>
            <button type="button" className="link-button" onClick={() => onNavigate('audit')}>
              View all →
            </button>
          </div>
          {(recentAudit.data?.items ?? []).slice(0, 5).map((event) => (
            <div key={event.id} className="admin-activity-row">
              <Avatar
                userId={event.actor.id ?? event.id}
                name={event.actor.displayName ?? 'Someone'}
              />
              <div className="admin-activity-body">
                <div className="admin-activity-text">
                  <strong>
                    <bdi>{event.actor.displayName ?? 'Someone'}</bdi>
                  </strong>{' '}
                  <bdi>{event.summary}</bdi>
                </div>
                <div className="admin-activity-time">
                  {formatDateTime(event.occurredAt)} ·{' '}
                  <code className="admin-action-code">{event.action}</code>
                </div>
              </div>
            </div>
          ))}
          {recentAudit.isSuccess && recentAudit.data.items.length === 0 ? (
            <p className="empty">No recent events.</p>
          ) : null}
        </div>

        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Quick actions</h2>
          </div>
          <div className="flex flex-col gap-2.5 p-5">
            <button
              type="button"
              className="button justify-start"
              onClick={onCreateUser}
            >
              <UserPlus className="size-4" />
              Create user account
            </button>
            <button
              type="button"
              className="button justify-start"
              onClick={() => onNavigate('namespaces')}
            >
              <FolderKanban className="size-4" />
              Manage namespace access
            </button>
            <button
              type="button"
              className="button justify-start"
              onClick={() => onNavigate('sign-up')}
            >
              <ShieldCheck className="size-4" />
              Configure self-registration
            </button>
            <button
              type="button"
              className="button justify-start"
              disabled={backup.isPending}
              onClick={() => backup.mutate()}
            >
              <Download className="size-4" />
              {backup.isPending ? 'Creating backup…' : 'Create database backup now'}
            </button>
          </div>
          <div className="admin-card-footer">
            <span>Self sign-up</span>
            <span className={signUp.data?.password ? 'admin-badge admin-badge-ok' : 'admin-badge'}>
              {signUp.data === undefined
                ? 'Loading…'
                : signUp.data.password
                  ? 'Open'
                  : 'Closed (invite only)'}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
