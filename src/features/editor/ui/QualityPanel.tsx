import { useQuery } from '@tanstack/react-query';

import { editorKeys, getValidation } from '@/features/editor/api/editorApi';
import { FindingsReport } from '@/features/imports/ui/FindingsReport';
import { describeError } from '@/shared/api/errors';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';

export function QualityPanel({ projectId }: { projectId: string }) {
  const validation = useQuery({
    queryKey: editorKeys.validation(projectId),
    queryFn: ({ signal }) => getValidation(projectId, signal),
  });

  if (validation.isError) return <Alert tone="danger">{describeError(validation.error)}</Alert>;
  if (validation.data === undefined) return <Skeleton className="h-48 rounded-2xl" />;

  const { report } = validation.data;
  const findings = [
    ...report.issues.structural,
    ...report.issues.lintBlocking,
    ...report.issues.lintWarnings,
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={report.valid ? 'default' : 'destructive'}>
          {report.valid ? 'Valid' : 'Needs attention'}
        </Badge>
        <Badge variant="outline">Validation: {report.lintPolicy}</Badge>
        <span className="text-xs text-muted-foreground">
          Revision {validation.data.revision} · checked{' '}
          {formatDateTime(validation.data.validatedAt)}
        </span>
      </div>
      <FindingsReport findings={findings} />
    </div>
  );
}
