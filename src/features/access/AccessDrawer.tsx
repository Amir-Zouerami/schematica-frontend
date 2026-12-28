import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { AccessList, VersionedAccessList } from '@/entities/access/accessGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { Avatar } from '@/entities/people/Avatar';
import { directoryQuery, teamsQuery } from '@/entities/people/queries';
import { useSessionStore } from '@/entities/session/sessionStore';
import { GrantList } from '@/features/access/GrantList';
import { InvitationsPanel } from '@/features/access/InvitationsPanel';
import { NamespaceAccessNotice } from '@/features/access/NamespaceAccessNotice';
import { RoleSelect } from '@/features/access/RoleSelect';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { Drawer } from '@/shared/ui/porcelain/Drawer';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface AccessDrawerProps {
  projectId: string;
  canManage: boolean;
  onClose: () => void;
}

export function AccessDrawer({ projectId, canManage, onClose }: AccessDrawerProps) {
  const { access, people } = useGateways();
  const client = useQueryClient();
  const me = useSessionStore((state) => state.user);
  const queryKey = queryKeys.access.list(projectId);
  const list = useQuery({ queryKey, queryFn: ({ signal }) => access.get(projectId, signal) });
  const directory = useQuery(directoryQuery(people));
  const teams = useQuery(teamsQuery(people));
  /** Unsaved changes, with the version they were made on. Null while nothing was changed. */
  const [draft, setDraft] = useState<VersionedAccessList | null>(null);
  const current = draft ?? list.data;
  const [leaving, setLeaving] = useState(false);
  const close = () => (draft === null ? onClose() : setLeaving(true));

  const save = useMutation({
    mutationFn: (next: VersionedAccessList) => access.replace(projectId, next.etag, next),
    onSuccess: async (saved) => {
      client.setQueryData(queryKey, saved);
      setDraft(null);
      await client.invalidateQueries({ queryKey: queryKeys.access.all(projectId) });
      toast('Access saved');
    },
    onError: () => client.invalidateQueries({ queryKey }),
  });

  // Nothing can be changed while saving, or the answer would wipe it.
  const locked = !canManage || save.isPending;

  const change = (changes: Partial<AccessList>) => {
    if (current === undefined) return;
    save.reset();
    setDraft({ ...current, ...changes });
  };

  const users = directory.data ?? [];
  const person = (userId: string) => {
    const found = users.find((entry) => entry.id === userId);
    const name = found?.displayName ?? 'Unknown account';
    return {
      label: name,
      content: (
        <>
          <Avatar userId={userId} name={name} />
          <span className="min-w-0">
            <bdi className="block">
              {name}
              {userId === me?.id ? ' (you)' : ''}
            </bdi>
            <span className="hint-text block">{found?.email}</span>
          </span>
        </>
      ),
    };
  };
  const userOptions = (taken: readonly string[]) =>
    users
      .filter((entry) => entry.active && !taken.includes(entry.id))
      .map((entry) => ({
        id: entry.id,
        label: entry.email === null ? entry.displayName : `${entry.displayName} · ${entry.email}`,
      }));
  const teamName = (teamId: string) =>
    teams.data?.find((team) => team.id === teamId)?.name ?? 'Unknown team';

  return (
    <Drawer title="Who can do what" onClose={close}>
      {current === undefined ? (
        <>
          <p className="empty">Loading…</p>
          <ErrorText errors={[list.error]} />
        </>
      ) : (
        <div className="stack">
          {me?.systemRole === 'admin' ? (
            <p className="locked">
              Admin override active. As an administrator you have full access to this project
              regardless of the lists below.
            </p>
          ) : null}
          <p className="hint-text">
            Owners manage the project, its access and environments. Editors change requests. Viewers
            read, export and leave notes.
          </p>
          <NamespaceAccessNotice
            inherited={current.inherited}
            current={current}
            personName={(userId) => person(userId).label}
            teamName={teamName}
          />
          <GrantList
            title="People"

            hint="Given access one by one."
            addLabel="Add a person…"
            disabled={locked}
            options={userOptions(current.members.map((member) => member.userId))}
            rows={current.members.map((member) => ({
              id: member.userId,
              ...person(member.userId),
              control: (
                <RoleSelect
                  label={`Role of ${person(member.userId).label}`}
                  value={member.role}
                  disabled={locked}
                  onChange={(role) =>
                    change({
                      members: current.members.map((m) =>
                        m.userId === member.userId ? { ...m, role } : m,
                      ),
                    })
                  }
                />
              ),
            }))}
            onAdd={(userId) =>
              change({ members: [...current.members, { userId, role: 'viewer' }] })
            }
            onRemove={(id) =>
              change({ members: current.members.filter((member) => member.userId !== id) })
            }
          />
          <GrantList
            title="Teams"
            hint="Everyone in a team gets its role."
            addLabel="Add a team…"
            disabled={locked}
            options={(teams.data ?? [])
              .filter((team) => !current.teams.some((grant) => grant.teamId === team.id))
              .map((team) => ({ id: team.id, label: team.name }))}
            rows={current.teams.map((grant) => ({
              id: grant.teamId,
              label: teamName(grant.teamId),
              content: <bdi>{teamName(grant.teamId)}</bdi>,
              control: (
                <RoleSelect
                  label={`Role of ${teamName(grant.teamId)}`}
                  value={grant.role}
                  disabled={locked}
                  onChange={(role) =>
                    change({
                      teams: current.teams.map((t) =>
                        t.teamId === grant.teamId ? { ...t, role } : t,
                      ),
                    })
                  }
                />
              ),
            }))}
            onAdd={(teamId) => change({ teams: [...current.teams, { teamId, role: 'viewer' }] })}
            onRemove={(id) => change({ teams: current.teams.filter((t) => t.teamId !== id) })}
          />
          <GrantList
            title="Denied"
            hint="Cannot see this project at all, even through a team or the namespace."
            addLabel="Deny a person…"
            disabled={locked}
            options={userOptions(current.deniedUserIds)}
            rows={current.deniedUserIds.map((userId) => ({ id: userId, ...person(userId) }))}
            onAdd={(userId) => change({ deniedUserIds: [...current.deniedUserIds, userId] })}
            onRemove={(id) =>
              change({ deniedUserIds: current.deniedUserIds.filter((userId) => userId !== id) })
            }
          />
          {isStaleWrite(save.error) ? (
            <p className="error-text" role="alert">
              Someone else changed the access list.{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setDraft(null);
                  save.reset();
                }}
              >
                Discard my changes and show theirs
              </button>
            </p>
          ) : (
            <ErrorText errors={[save.error, directory.error, teams.error]} />
          )}
          {canManage ? (
            <button
              type="button"
              className="button button-main"
              disabled={draft === null || save.isPending}
              onClick={() => draft !== null && save.mutate(draft)}
            >
              Save changes
            </button>
          ) : null}
          <InvitationsPanel projectId={projectId} canManage={canManage} />
        </div>
      )}
      {leaving ? (
        <ConfirmModal
          title="Discard unsaved changes?"
          confirmLabel="Discard changes"
          onConfirm={onClose}
          onCancel={() => setLeaving(false)}
        >
          The access list has changes that were not saved.
        </ConfirmModal>
      ) : null}
    </Drawer>
  );
}
