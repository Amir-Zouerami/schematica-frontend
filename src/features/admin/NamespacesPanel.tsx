import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, FolderOpen, Plus } from 'lucide-react';
import { useState } from 'react';

import type { NamespaceAccess, NamespaceInput } from '@/entities/namespace/namespaceGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { namespaceAccessQuery } from '@/entities/namespace/queries';
import { teamsQuery } from '@/entities/people/queries';
import { BulkTransferModal } from '@/features/admin/BulkTransferModal';
import { NamespaceForm } from '@/features/admin/NamespaceForm';
import { adminUsersQuery } from '@/features/admin/queries';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';

export function NamespacesPanel() {
  const { admin, namespaces: gateway, people } = useGateways();
  const client = useQueryClient();
  const namespaces = useQuery(namespaceAccessQuery(gateway));
  const users = useQuery(adminUsersQuery(admin));
  const teams = useQuery(teamsQuery(people));
  const [editing, setEditing] = useState<NamespaceAccess | 'new' | null>(null);
  const [deleting, setDeleting] = useState<NamespaceAccess | null>(null);
  const [transferringFrom, setTransferringFrom] = useState<string | null | undefined>(undefined);
  // Roles on a namespace reach its projects, so what is known about their access is stale too.
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.namespaces.all() }),
      client.invalidateQueries({ queryKey: queryKeys.access.every() }),
    ]);

  const save = useMutation({
    mutationFn: async (input: NamespaceInput) => {
      if (editing === 'new') await gateway.create(input);
      // `editing` is the namespace as it was when the form opened, so its version is checked.
      else if (editing !== null) await gateway.update(editing, input);
    },
    onSuccess: async () => {
      setEditing(null);
      await refresh();
    },
    onError: async (error) => {
      if (isStaleWrite(error)) setEditing(null);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (namespace: NamespaceAccess) => gateway.remove(namespace.id),
    onSuccess: async () => {
      setDeleting(null);
      await refresh();
    },
  });

  const edit = (namespace: NamespaceAccess | 'new') => {
    save.reset();
    setEditing(namespace);
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Namespaces</h1>
          <p>
            Group projects and inherit default roles across every project inside unless a project
            sets its own access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="button"
            disabled={(namespaces.data ?? []).length < 2}
            onClick={() => setTransferringFrom(null)}
          >
            <ArrowRightLeft className="size-4" />
            Transfer projects
          </button>
          <button type="button" className="button button-main" onClick={() => edit('new')}>
            <Plus className="size-4" />
            Create namespace
          </button>
        </div>
      </div>

      {editing === null ? null : (
        <div className="admin-card admin-form-card">
          <NamespaceForm
            key={editing === 'new' ? 'new' : editing.id}
            namespace={editing === 'new' ? null : editing}
            users={users.data ?? []}
            teams={teams.data ?? []}
            pending={save.isPending}
            onSave={(input) => save.mutate(input)}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {isStaleWrite(save.error) ? (
        <p className="error-text" role="alert">
          Someone else changed this namespace. Their version is shown now; make your change again.
        </p>
      ) : (
        <ErrorText errors={[namespaces.error, users.error, teams.error, save.error]} />
      )}

      <div className="admin-entity-grid">
        {(namespaces.data ?? []).map((namespace) => (
          <div key={namespace.id} className="admin-card admin-entity-card">
            <div className="admin-entity-top">
              <div className="admin-entity-icon">
                <FolderOpen />
              </div>
              <div className="min-w-0">
                <h3 className="admin-entity-title">
                  <bdi>{namespace.name}</bdi>
                  {namespace.isDefault ? <span className="admin-badge">default</span> : null}
                </h3>
                {namespace.description === null ? null : (
                  <p className="admin-entity-desc">
                    <bdi>{namespace.description}</bdi>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {namespace.openCreation ? (
                <span className="admin-badge admin-badge-ok">Anyone may create projects</span>
              ) : (
                <span className="admin-badge">Role required to create</span>
              )}
              {namespace.teams.slice(0, 3).map((grant) => {
                const name =
                  (teams.data ?? []).find((team) => team.id === grant.teamId)?.name ?? 'Team';
                return (
                  <span key={grant.teamId} className="admin-badge admin-badge-admin" dir="auto">
                    {name} · {grant.role}
                  </span>
                );
              })}
            </div>

            <div className="admin-entity-foot">
              <span className="hint-text">
                {namespace.members.length} {namespace.members.length === 1 ? 'person' : 'people'} ·{' '}
                {namespace.teams.length} {namespace.teams.length === 1 ? 'team' : 'teams'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(namespaces.data ?? []).length < 2 ? null : (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setTransferringFrom(namespace.id)}
                  >
                    Transfer
                  </button>
                )}
                <button type="button" className="link-button" onClick={() => edit(namespace)}>
                  Edit
                </button>
                {(namespaces.data ?? []).length <= 1 ? null : (
                  <button
                    type="button"
                    className="link-button !text-[var(--danger)]"
                    onClick={() => {
                      remove.reset();
                      setDeleting(namespace);
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {deleting === null ? null : (
        <ConfirmModal
          title="Delete namespace?"
          confirmLabel="Delete namespace"
          pending={remove.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => setDeleting(null)}
        >
          <bdi>{deleting.name}</bdi> must hold no projects. Move or delete them first.
        </ConfirmModal>
      )}
      {transferringFrom === undefined ? null : (
        <BulkTransferModal
          namespaces={namespaces.data ?? []}
          initialSourceId={transferringFrom}
          onClose={() => setTransferringFrom(undefined)}
        />
      )}
    </>
  );
}
