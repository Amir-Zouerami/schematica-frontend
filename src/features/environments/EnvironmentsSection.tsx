import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { EnvironmentPanel } from '@/features/environments/EnvironmentPanel';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

/** Environments and their secrets. The server only gives them to owners and administrators. */
export function EnvironmentsSection(props: { projectId: string; allowed: boolean }) {
  const { projectId, allowed } = props;
  const { environments } = useGateways();
  const client = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState('');
  const list = useQuery({
    queryKey: queryKeys.environments(projectId),
    queryFn: ({ signal }) => environments.list(projectId, signal),
    enabled: allowed,
  });
  const create = useMutation({
    mutationFn: () =>
      environments.create(projectId, { name: name.trim(), description: null, variables: [] }),
    onSuccess: async (environment) => {
      setName('');
      await client.invalidateQueries({ queryKey: queryKeys.environments(projectId) });
      setSelected(environment.id);
    },
  });

  if (!allowed) {
    return (
      <section className="card-porcelain mx-auto max-w-lg p-6 text-center">
        <h2 className="text-lg font-bold text-[var(--strong)]">Access restricted</h2>
        <p className="hint-text">
          Only project owners and admins can view or manage environments and secrets.
        </p>
      </section>
    );
  }
  const current = list.data?.find((environment) => environment.id === selected) ?? list.data?.[0];
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() !== '') create.mutate();
  };

  return (
    <div className="split-page">
      <aside className="card-porcelain">
        <h2 className="section-title">Environments</h2>
        {list.isPending ? <p className="empty">Loading…</p> : null}
        {list.data?.length === 0 ? <p className="empty">No environments created.</p> : null}
        {list.data?.map((environment) => (
          <button
            key={environment.id}
            type="button"
            className="pick-row"
            aria-current={current?.id === environment.id}
            onClick={() => setSelected(environment.id)}
          >
            <b dir="auto">{environment.name}</b>
            <small>
              {environment.variables.length} variable
              {environment.variables.length === 1 ? '' : 's'}
            </small>
          </button>
        ))}
        <form className="row-wrap mt-3" onSubmit={add}>
          <input
            className="control control-small flex-1"
            aria-label="New environment name"
            placeholder="New env name"
            dir="auto"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="button button-small" disabled={create.isPending}>
            Add
          </button>
        </form>
        <ErrorText errors={[list.error, create.error]} />
      </aside>
      <section className="card-porcelain">
        {current === undefined ? (
          <p className="empty">Create an environment to keep variables in.</p>
        ) : (
          <EnvironmentPanel
            key={current.id}
            projectId={projectId}
            environment={current}
            onDeleted={() => setSelected(null)}
          />
        )}
      </section>
    </div>
  );
}
