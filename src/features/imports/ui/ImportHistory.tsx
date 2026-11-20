import { useQuery } from '@tanstack/react-query';

import { importKeys, listImports } from '@/features/imports/api/importApi';
import { importFormatLabels } from '@/features/imports/api/importSchemas';
import { describeError } from '@/shared/api/errors';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';

export function ImportHistory({ projectId }: { projectId: string }) {
  const history = useQuery({
    queryKey: importKeys.history(projectId),
    queryFn: ({ signal }) => listImports(projectId, signal),
  });

  return (
    <Card className="luma-subtle-panel">
      <CardHeader>
        <CardTitle>History</CardTitle>
      </CardHeader>
      <CardContent>
        {history.isError ? <Alert tone="danger">{describeError(history.error)}</Alert> : null}
        {history.data?.imports.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing imported yet.</p>
        ) : null}
        <ul className="divide-y text-sm">
          {history.data?.imports.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate font-medium" dir="auto">
                  {job.summary.title}{' '}
                  <span className="text-muted-foreground">v{job.summary.version}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {importFormatLabels[job.sourceFormat]} · {formatDateTime(job.createdAt)} ·{' '}
                  {job.warningCount} findings
                </p>
              </div>
              <Badge variant={job.status === 'applied' ? 'default' : 'secondary'}>
                {job.status}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
