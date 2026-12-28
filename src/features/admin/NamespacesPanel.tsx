import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { NamespaceAccess, NamespaceInput } from '@/entities/namespace/namespaceGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { namespaceAccessQuery } from '@/entities/namespace/queries';
import { teamsQuery } from '@/entities/people/queries';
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
    <div className="stack">
      <p className="hint-text">
        A namespace groups projects. People and teams given a role on it hold that role on every
        project inside, unless a project gives them access of its own.
      </p>
      <div className="row-wrap">
        <button
          type="button"
          className="button button-small button-main push-end"
          onClick={() => edit('new')}
        >
          Create namespace
        </button>
      </div>
      {editing === null ? null : (
        <NamespaceForm
          key={editing === 'new' ? 'new' : editing.id}
          namespace={editing === 'new' ? null : editing}
          users={users.data ?? []}
          teams={teams.data ?? []}
          pending={save.isPending}
          onSave={(input) => save.mutate(input)}
          onCancel={() => setEditing(null)}
        />
      )}
      {isStaleWrite(save.error) ? (
        <p className="error-text" role="alert">
          Someone else changed this namespace. Their version is shown now; make your change again.
        </p>
      ) : (
        <ErrorText errors={[namespaces.error, users.error, teams.error, save.error]} />
      )}
      {(namespaces.data ?? []).map((namespace) => (
        <div key={namespace.id} className="member">
          <span className="member-name">
            <bdi className="font-semibold">{namespace.name}</bdi>
            <span className="hint-text block">
              {namespace.members.length} {namespace.members.length === 1 ? 'person' : 'people'} ·{' '}
              {namespace.teams.length} {namespace.teams.length === 1 ? 'team' : 'teams'}
              {namespace.openCreation ? ' · anyone may create projects' : ''}
              {namespace.description === null ? '' : ' · '}
              {namespace.description === null ? null : <bdi>{namespace.description}</bdi>}
            </span>
          </span>
          <button type="button" className="link-button" onClick={() => edit(namespace)}>
            Edit
          </button>
          {namespace.isDefault ? null : (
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
      ))}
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
    </div>
  );
}
