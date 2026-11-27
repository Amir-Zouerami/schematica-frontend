import { useQuery } from '@tanstack/react-query';

import { docsKeys, getOperationDetail } from '@/features/docs/api/docsApi';
import { parseSchema, typeLabel } from '@/features/docs/model/schema';
import { ContentView } from '@/features/docs/ui/ContentView';
import { MethodBadge } from '@/features/docs/ui/MethodBadge';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Markdown } from '@/shared/ui/markdown';
import { Skeleton } from '@/shared/ui/skeleton';

interface OperationDetailPanelProps {
  projectId: string;
  method: string;
  path: string;
}

function statusTone(statusCode: string): 'default' | 'secondary' | 'destructive' {
  if (statusCode.startsWith('2')) return 'default';
  if (statusCode.startsWith('4') || statusCode.startsWith('5')) return 'destructive';
  return 'secondary';
}

export function OperationDetailPanel({ projectId, method, path }: OperationDetailPanelProps) {
  const operation = useQuery({
    queryKey: docsKeys.operation(projectId, method, path),
    queryFn: ({ signal }) => getOperationDetail(projectId, method, path, signal),
  });

  if (operation.isError) return <Alert tone="danger">{describeError(operation.error)}</Alert>;
  if (operation.data === undefined) return <Skeleton className="h-64 rounded-2xl" />;

  const detail = operation.data;
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <MethodBadge method={detail.method} />
          <code className="break-all text-lg font-semibold">{detail.path}</code>
          {detail.deprecated ? <Badge variant="destructive">Deprecated</Badge> : null}
        </div>
        {detail.summary !== null ? (
          <h2 className="text-xl font-semibold">{detail.summary}</h2>
        ) : null}
        {detail.description !== null ? (
          <Markdown className="text-muted-foreground" text={detail.description} />
        ) : null}
        {detail.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {detail.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </header>

      {detail.parameters.length > 0 ? (
        <section className="space-y-2">
          <h3 className="font-medium">Parameters</h3>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">In</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Description</th>
                </tr>
              </thead>
              <tbody>
                {detail.parameters.map((parameter) => (
                  <tr key={`${parameter.location}:${parameter.name}`} className="border-t">
                    <td className="px-3 py-2 font-mono">
                      {parameter.name}
                      {parameter.required ? <span className="ml-1 text-destructive">*</span> : null}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{parameter.location}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {typeLabel(parseSchema(parameter.schema))}
                    </td>
                    <td className="px-3 py-2">
                      {parameter.description === null ? (
                        '—'
                      ) : (
                        <Markdown text={parameter.description} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {detail.requestBody !== null ? (
        <section className="space-y-2">
          <h3 className="font-medium">
            Request body{' '}
            {detail.requestBody.required ? <span className="text-destructive">*</span> : null}
          </h3>
          {detail.requestBody.description !== null ? (
            <Markdown
              className="text-sm text-muted-foreground"
              text={detail.requestBody.description}
            />
          ) : null}
          <ContentView projectId={projectId} holder={detail.requestBody.rawRequestBody} />
        </section>
      ) : null}

      <section className="space-y-2">
        <h3 className="font-medium">Responses</h3>
        <ul className="space-y-2">
          {detail.responses.map((response) => (
            <li key={response.statusCode} className="rounded-xl border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusTone(response.statusCode)} className="font-mono">
                  {response.statusCode}
                </Badge>
                <Markdown className="text-sm" text={response.description ?? 'No description.'} />
              </div>
              {response.headerNames.length > 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Headers: {response.headerNames.join(', ')}
                </p>
              ) : null}
              <div className="mt-2 space-y-2 empty:hidden">
                <ContentView projectId={projectId} holder={response.rawResponse} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
