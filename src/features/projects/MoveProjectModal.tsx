import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import type { Project } from '@/entities/project/projectGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { namespacesQuery } from '@/entities/namespace/queries';
import { describeMoveFailure } from '@/features/projects/projectForm';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface MoveProjectModalProps {
  /** As it was when the person chose to move it: its version is the one checked. */
  project: Project;
  onMoved: (project: Project) => void;
  onClose: () => void;
}

/** Files a project in another namespace, and says what that does to who can see it. */
export function MoveProjectModal({ project, onMoved, onClose }: MoveProjectModalProps) {
  const { namespaces: namespaceGateway, projects } = useGateways();
  const client = useQueryClient();
  const namespaces = useQuery(namespacesQuery(namespaceGateway));
  const [target, setTarget] = useState('');

  const current = namespaces.data?.find((namespace) => namespace.id === project.namespaceId);
  // Only where the person may create projects, which is what moving into a namespace needs.
  const choices = (namespaces.data ?? []).filter(
    (namespace) => namespace.canCreateProjects && namespace.id !== project.namespaceId,
  );
  const chosen = target === '' ? (choices[0]?.id ?? '') : target;
  const destination = choices.find((namespace) => namespace.id === chosen);

  const move = useMutation({
    mutationFn: () => projects.move(project.id, project.etag, chosen),
    onSuccess: async (moved) => {
      // What the project inherits has changed, so what was read about its access is stale.
      await client.invalidateQueries({ queryKey: queryKeys.access.all(moved.id) });
      await client.invalidateQueries({ queryKey: queryKeys.projects.all() });
      toast(`Moved to ${destination?.name ?? 'the other namespace'}`);
      onMoved(moved);
    },
    // The version this dialog holds was out of date, or the project is gone: show the current one.
    onError: () => client.invalidateQueries({ queryKey: queryKeys.projects.all() }),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (chosen !== '') move.mutate();
  };

  return (
    <Modal title="Move project" onClose={onClose}>
      <form className="contents" onSubmit={submit}>
        <div className="modal-body stack">
          <p>
            Move <bdi className="font-semibold">{project.name}</bdi>
            {current === undefined ? '' : ' out of '}
            {current === undefined ? null : <bdi className="font-semibold">{current.name}</bdi>}.
          </p>
          <label className="labelled">
            Move it to
            <select
              className="control"
              value={chosen}
              disabled={choices.length === 0}
              onChange={(event) => {
                move.reset();
                setTarget(event.target.value);
              }}
            >
              {choices.map((namespace) => (
                <option key={namespace.id} value={namespace.id}>
                  {namespace.name}
                </option>
              ))}
            </select>
          </label>
          {namespaces.isSuccess && choices.length === 0 ? (
            <p className="hint-text">
              There is no other namespace you may create projects in. Ask an administrator for a
              role in one.
            </p>
          ) : (
            <div className="info-box" role="note">
              <Info aria-hidden />
              <div>
                <p>
                  <strong>This changes who can see the project.</strong> People and teams who held a
                  role through{' '}
                  <bdi className="font-semibold">{current?.name ?? 'its namespace'}</bdi> lose it
                  here, and those with a role on{' '}
                  <bdi className="font-semibold">{destination?.name ?? 'the new namespace'}</bdi>{' '}
                  gain theirs.
                </p>
                <p>
                  Anyone the project gives access of its own, and its owners, keep it. Its name must
                  be free in the new namespace.
                </p>
              </div>
            </div>
          )}
          {isStaleWrite(move.error) ? (
            <p className="error-text" role="alert">
              Someone else changed this project. Close this and open it again.
            </p>
          ) : (
            <>
              <ErrorText errors={[namespaces.error]} />
              {move.error === null ? null : (
                <p className="error-text" role="alert">
                  {describeMoveFailure(move.error, destination?.name)}
                </p>
              )}
            </>
          )}
        </div>
        <footer className="modal-foot justify-end">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="button button-main"
            disabled={move.isPending || chosen === ''}
          >
            Move project
          </button>
        </footer>
      </form>
    </Modal>
  );
}
