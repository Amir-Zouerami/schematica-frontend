import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import type { Server } from '@/entities/api-document/model/types';
import type { LintPolicy, Project, ProjectInput } from '@/entities/project/projectGateway';

import { asObject } from '@/entities/api-document/model/json';
import { readDocument } from '@/entities/api-document/model/readDocument';
import { useGateways } from '@/entities/gateways/gateways';
import { namespacesQuery } from '@/entities/namespace/queries';
import { MoveProjectModal } from '@/features/projects/MoveProjectModal';
import { hasUnsavedChanges } from '@/features/projects/projectForm';
import { replaceServers } from '@/features/projects/replaceServers';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal, Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

const policies: readonly [LintPolicy, string][] = [
  ['warn', 'Warn (recommended)'],
  ['strict', 'Strict: refuse files with problems'],
  ['off', 'Off'],
];

const sameServers = (a: readonly Server[], b: readonly Server[]) =>
  JSON.stringify(a.map((s) => [s.url.trim(), s.description])) ===
  JSON.stringify(b.map((s) => [s.url.trim(), s.description]));

interface ProjectModalProps {
  /** Null creates a project. */
  project: Project | null;
  servers: readonly Server[];
  canDelete: boolean;
  /** Moving a project changes who inherits access, so only owners may. */
  canMove: boolean;
  onSaved: (project: Project) => void;
  onDeleted?: () => void;
  onClose: () => void;
}

export function ProjectModal(props: ProjectModalProps) {
  // As it was when the dialog opened: a refetch behind it must not move the precondition forward,
  // or saving would silently undo somebody else's change.
  const [opened] = useState(() => ({ project: props.project, servers: props.servers }));
  /** The project as this dialog last saved it, so a retry neither creates nor conflicts twice. */
  const [latest, setLatest] = useState<Project | null>(null);
  const project = latest ?? opened.project;
  const { documents, namespaces: namespaceGateway, projects, transfer } = useGateways();
  const namespaces = useQuery(namespacesQuery(namespaceGateway));
  const client = useQueryClient();
  const [input, setInput] = useState<ProjectInput>({
    namespaceId: project?.namespaceId ?? '',
    name: project?.name ?? '',
    description: project?.description ?? '',
    validation: project?.validation ?? { lintPolicy: 'warn' },
    links: project?.links ?? [],
  });
  const [servers, setServers] = useState<Server[]>(() =>
    opened.servers.map((entry) => ({ ...entry })),
  );
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(false);
  // Where a new project can be filed: the namespaces the person may create projects in.
  const choices = (namespaces.data ?? []).filter((namespace) => namespace.canCreateProjects);
  const namespaceId = input.namespaceId || choices[0]?.id || '';
  const unsaved = project !== null && hasUnsavedChanges(project, input, servers, opened.servers);
  const set = (changes: Partial<ProjectInput>) => setInput({ ...input, ...changes });

  const save = useMutation({
    mutationFn: async () => {
      const kept = input.links.filter((link) => link.name.trim() !== '' || link.url.trim() !== '');
      const values = { ...input, namespaceId, links: kept };
      const saved =
        project === null
          ? await projects.create(values)
          : await projects.update(project.id, project.etag, values);
      // A retry after a later step fails continues from here instead of starting over.
      setLatest(saved);
      const wanted = servers.filter((server) => server.url.trim() !== '');
      if (!sameServers(wanted, opened.servers)) {
        // Servers belong to the document, so a project without one gets an empty one first.
        const current = await documents.current(saved.id);
        const stored = current === null ? [] : readDocument(current.document).servers;
        if (!sameServers(stored, opened.servers)) {
          throw new Error('Someone else changed the API servers. Open this dialog again.');
        }
        await replaceServers(
          documents,
          saved,
          current,
          wanted,
          asObject(current?.document),
          transfer,
        );
        await client.invalidateQueries({ queryKey: queryKeys.document(saved.id) });
      }
      return saved;
    },
    onSuccess: async (saved) => {
      // A move changes what the project inherits, so what was read about its access is stale.
      await client.invalidateQueries({ queryKey: queryKeys.access.all(saved.id) });
      await client.invalidateQueries({ queryKey: queryKeys.projects.all() });
      toast(project === null ? 'Project created' : 'Project updated');
      props.onSaved(saved);
    },
    onError: () => client.invalidateQueries({ queryKey: queryKeys.projects.all() }),
  });
  const remove = useMutation({
    // Against the version this dialog shows, so a project somebody just changed is not removed unseen.
    mutationFn: async () => {
      if (project !== null) await projects.remove(project);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.projects.all() });
      toast('Project deleted');
      props.onDeleted?.();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <>
      <Modal
        title={project === null ? 'New project' : 'Edit project'}
        size="wide"
        onClose={props.onClose}
      >
        <form className="contents" onSubmit={submit}>
          <div className="modal-body stack">
            <label className="labelled">
              Project name
              <input
                className="control"
                dir="auto"
                required
                maxLength={120}
                placeholder="My API Project"
                value={input.name}
                onChange={(event) => set({ name: event.target.value })}
              />
            </label>
            {project === null ? (
              <label className="labelled">
                Namespace
                <select
                  className="control"
                  value={namespaceId}
                  disabled={choices.length === 0}
                  onChange={(event) => set({ namespaceId: event.target.value })}
                >
                  {choices.map((namespace) => (
                    <option key={namespace.id} value={namespace.id}>
                      {namespace.name}
                    </option>
                  ))}
                </select>
                {namespaces.isSuccess && choices.length === 0 ? (
                  <span className="hint-text">
                    You cannot create projects in any namespace. Ask an administrator for a role in
                    one.
                  </span>
                ) : (
                  <span className="hint-text">
                    People and teams with a role on the namespace hold it on this project too,
                    unless the project gives them access of its own.
                  </span>
                )}
              </label>
            ) : (
              <div className="labelled">
                Namespace
                <div className="row-wrap">
                  <bdi className="font-semibold">
                    {namespaces.data?.find((entry) => entry.id === project.namespaceId)?.name ?? ''}
                  </bdi>
                  {props.canMove ? (
                    <>
                      <button
                        type="button"
                        className="button button-small"
                        disabled={unsaved}
                        onClick={() => setMoving(true)}
                      >
                        Move to another namespace…
                      </button>
                      {unsaved ? (
                        <span className="hint-text">
                          Save your changes first: moving closes this.
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="hint-text">Only an owner of the project can move it.</span>
                  )}
                </div>
              </div>
            )}
            <label className="labelled">
              Description
              <textarea
                className="control"
                rows={3}
                dir="auto"
                maxLength={1000}
                placeholder="A brief description of your API project (Markdown supported)"
                value={input.description}
                onChange={(event) => set({ description: event.target.value })}
              />
            </label>
            <div className="labelled">
              API servers
              {servers.map((server, index) => (
                // Rows are positional while being edited.
                <div key={index} className="link-grid">
                  <input
                    className="control control-small control-code"
                    aria-label={`Server ${index + 1} address`}
                    dir="ltr"
                    placeholder="https://api.example.com"
                    value={server.url}
                    onChange={(event) =>
                      setServers(
                        servers.map((s, at) =>
                          at === index ? { ...s, url: event.target.value } : s,
                        ),
                      )
                    }
                  />
                  <input
                    className="control control-small"
                    aria-label={`Server ${index + 1} description`}
                    dir="auto"
                    placeholder="Description"
                    value={server.description}
                    onChange={(event) =>
                      setServers(
                        servers.map((s, at) =>
                          at === index ? { ...s, description: event.target.value } : s,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove server ${index + 1}`}
                    onClick={() => setServers(servers.filter((_, at) => at !== index))}
                  >
                    <X />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button button-small self-start"
                onClick={() => setServers([...servers, { url: '', description: '' }])}
              >
                <Plus className="size-3.5" />
                Add server
              </button>
            </div>
            <div className="labelled">
              Related links
              {input.links.map((link, index) => (
                <div key={index} className="link-grid">
                  {(['name', 'url'] as const).map((key) => (
                    <input
                      key={key}
                      className="control control-small"
                      aria-label={`Link ${index + 1} ${key}`}
                      dir={key === 'url' ? 'ltr' : 'auto'}
                      placeholder={key === 'url' ? 'https://…' : 'Name, e.g. Staging'}
                      value={link[key]}
                      onChange={(event) =>
                        set({
                          links: input.links.map((l, at) =>
                            at === index ? { ...l, [key]: event.target.value } : l,
                          ),
                        })
                      }
                    />
                  ))}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove link ${index + 1}`}
                    onClick={() => set({ links: input.links.filter((_, at) => at !== index) })}
                  >
                    <X />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button button-small self-start"
                onClick={() => set({ links: [...input.links, { name: '', url: '' }] })}
              >
                <Plus className="size-3.5" />
                Add link
              </button>
            </div>
            <label className="labelled">
              Validation of imported files
              <select
                className="control"
                value={input.validation.lintPolicy}
                onChange={(event) =>
                  set({
                    validation: {
                      lintPolicy:
                        policies.find(([value]) => value === event.target.value)?.[0] ?? 'warn',
                    },
                  })
                }
              >
                {policies.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {isStaleWrite(save.error) ? (
              <p className="error-text" role="alert">
                Someone else changed this project. Close and open it again to see their version.
              </p>
            ) : (
              <ErrorText errors={[save.error]} />
            )}
          </div>
          <footer className="modal-foot justify-end">
            {project !== null && props.canDelete ? (
              <button
                type="button"
                className="button button-danger me-auto"
                onClick={() => setDeleting(true)}
              >
                Delete project
              </button>
            ) : null}
            <button type="button" className="button" onClick={props.onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="button button-main"
              disabled={save.isPending || namespaceId === ''}
            >
              {project === null ? 'Create project' : 'Update project'}
            </button>
          </footer>
        </form>
      </Modal>
      {moving && project !== null ? (
        <MoveProjectModal
          project={project}
          onMoved={(moved) => {
            setMoving(false);
            props.onSaved(moved);
          }}
          onClose={() => setMoving(false)}
        />
      ) : null}
      {deleting && project !== null ? (
        <ConfirmModal
          title="Are you absolutely sure?"
          confirmLabel="Delete project"
          pending={remove.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() => remove.mutate()}
          onCancel={() => setDeleting(false)}
        >
          This permanently deletes <bdi>{project.name}</bdi> and all of its data.
        </ConfirmModal>
      ) : null}
    </>
  );
}
