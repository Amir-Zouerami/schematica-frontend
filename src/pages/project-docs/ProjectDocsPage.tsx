import { useQuery } from '@tanstack/react-query';
import { Search, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { docsKeys, getDocsOverview } from '@/features/docs/api/docsApi';
import type { OperationSummary } from '@/features/docs/api/docsSchemas';
import { MethodBadge } from '@/features/docs/ui/MethodBadge';
import { OperationDetailPanel } from '@/features/docs/ui/OperationDetailPanel';
import { describeError, isApiError } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Markdown } from '@/shared/ui/markdown';
import { Skeleton } from '@/shared/ui/skeleton';

function matches(operation: OperationSummary, term: string) {
  const haystack =
    `${operation.method} ${operation.path} ${operation.summary ?? ''} ${operation.operationId ?? ''}`.toLowerCase();
  return haystack.includes(term);
}

function ProjectDocsPage() {
  const { projectId = '' } = useParams();
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState<{ method: string; path: string } | null>(null);

  const overview = useQuery({
    queryKey: docsKeys.overview(projectId),
    queryFn: ({ signal }) => getDocsOverview(projectId, signal),
  });

  const groups = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return (overview.data?.groups ?? [])
      .map((group) => ({
        ...group,
        operations: group.operations.filter((operation) => matches(operation, needle)),
      }))
      .filter((group) => group.operations.length > 0);
  }, [overview.data, term]);

  if (overview.isPending) return <Skeleton className="h-96 rounded-2xl" />;

  if (overview.isError) {
    if (isApiError(overview.error) && overview.error.status === 404) {
      return (
        <Card className="luma-subtle-panel">
          <CardHeader className="items-center text-center">
            <Upload className="size-8 text-muted-foreground" />
            <CardTitle>No API document yet</CardTitle>
            <CardDescription>
              Import an OpenAPI file or a cURL command to start documenting this project.
            </CardDescription>
            <Button asChild className="mt-2">
              <Link to={projectRoute(projectId, 'imports')}>Import a document</Link>
            </Button>
          </CardHeader>
        </Card>
      );
    }
    return <Alert tone="danger">{describeError(overview.error)}</Alert>;
  }

  const active = selected ?? firstOperation(overview.data.groups);

  return (
    <div className="space-y-5">
      <section className="luma-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold" dir="auto">
            {overview.data.title}
          </h2>
          <Badge variant="secondary">v{overview.data.version}</Badge>
          <Badge variant="outline">OpenAPI {overview.data.openapiVersion}</Badge>
        </div>
        {overview.data.description !== null ? (
          <Markdown
            className="mt-2 text-sm text-muted-foreground"
            text={overview.data.description}
          />
        ) : null}
        {overview.data.servers.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {overview.data.servers.map((server) => (
              <li key={server.url}>
                <code className="rounded-md bg-muted px-2 py-1 text-xs">{server.url}</code>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search operations"
              aria-label="Search operations"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </div>
          <nav aria-label="Operations" className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            {groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">No operations match.</p>
            ) : null}
            {groups.map((group) => (
              <section key={group.name}>
                <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.name}
                </h3>
                <ul>
                  {group.operations.map((operation) => {
                    const isActive =
                      active?.method === operation.method && active.path === operation.path;
                    return (
                      <li key={`${operation.method}:${operation.path}`}>
                        <button
                          type="button"
                          onClick={() =>
                            setSelected({ method: operation.method, path: operation.path })
                          }
                          aria-current={isActive ? 'true' : undefined}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
                            isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
                          )}
                        >
                          <MethodBadge method={operation.method} />
                          <span className="truncate font-mono text-xs" title={operation.path}>
                            {operation.path}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </nav>
        </aside>

        <Card className="luma-subtle-panel min-w-0">
          <CardContent className="p-6">
            {active !== null ? (
              <OperationDetailPanel
                projectId={projectId}
                method={active.method}
                path={active.path}
              />
            ) : (
              <p className="text-muted-foreground">This document has no operations.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function firstOperation(groups: readonly { operations: readonly OperationSummary[] }[]) {
  for (const group of groups) {
    const [operation] = group.operations;
    if (operation !== undefined) return { method: operation.method, path: operation.path };
  }
  return null;
}

export default ProjectDocsPage;
