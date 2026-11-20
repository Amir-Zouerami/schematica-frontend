import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';

import {
  createExport,
  exportFormatLabels,
  exportFormatSchema,
  exportFormats,
  exportKeys,
  getExport,
  listExports,
  type ExportFormat,
} from '@/features/exports/api/exportApi';
import { describeError } from '@/shared/api/errors';
import { downloadTextFile } from '@/shared/lib/downloadFile';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Field } from '@/shared/ui/field';
import { Select } from '@/shared/ui/select';

export function ExportWorkflow({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const [format, setFormat] = useState<ExportFormat>('openapi-json');
  const [includeResponseExamples, setIncludeResponseExamples] = useState(true);
  const [includeSchemas, setIncludeSchemas] = useState(true);

  const history = useQuery({
    queryKey: exportKeys.history(projectId),
    queryFn: ({ signal }) => listExports(projectId, signal),
  });

  const create = useMutation({
    mutationFn: () => createExport(projectId, { format, includeResponseExamples, includeSchemas }),
    onSuccess: async (artifact) => {
      downloadTextFile(artifact.fileName, artifact.contentType, artifact.content);
      await queryClient.invalidateQueries({ queryKey: exportKeys.history(projectId) });
    },
  });

  const redownload = useMutation({
    mutationFn: (exportJobId: string) => getExport(projectId, exportJobId),
    onSuccess: (artifact) =>
      downloadTextFile(artifact.fileName, artifact.contentType, artifact.content),
  });

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <Card className="luma-subtle-panel">
        <CardHeader>
          <CardTitle>Export the document</CardTitle>
          <CardDescription>
            The file downloads as soon as it is ready, and stays in the history.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field id="export-format" label="Format">
            <Select
              id="export-format"
              value={format}
              onChange={(event) => {
                const next = exportFormatSchema.safeParse(event.target.value);
                if (next.success) setFormat(next.data);
              }}
            >
              {exportFormats.map((value) => (
                <option key={value} value={value}>
                  {exportFormatLabels[value]}
                </option>
              ))}
            </Select>
          </Field>
          <fieldset className="space-y-2 text-sm">
            <legend className="mb-1 font-medium">Include</legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeSchemas}
                onChange={(event) => setIncludeSchemas(event.target.checked)}
              />
              Schemas
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeResponseExamples}
                onChange={(event) => setIncludeResponseExamples(event.target.checked)}
              />
              Response examples
            </label>
          </fieldset>
          {create.isError ? <Alert tone="danger">{describeError(create.error)}</Alert> : null}
          {create.isSuccess && create.data.warnings.length > 0 ? (
            <Alert tone="warning">
              <p className="font-medium">The export has {create.data.warnings.length} notes:</p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {create.data.warnings.map((warning) => (
                  <li key={`${warning.code}:${warning.path ?? ''}`}>{warning.message}</li>
                ))}
              </ul>
            </Alert>
          ) : null}
          <Button type="button" disabled={create.isPending} onClick={() => create.mutate()}>
            <Download className="size-4" />
            {create.isPending ? 'Exporting…' : 'Export and download'}
          </Button>
        </CardContent>
      </Card>

      <Card className="luma-subtle-panel">
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          {history.isError ? <Alert tone="danger">{describeError(history.error)}</Alert> : null}
          {history.data?.exports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No exports yet.</p>
          ) : null}
          {redownload.isError ? (
            <Alert tone="danger">{describeError(redownload.error)}</Alert>
          ) : null}
          <ul className="divide-y text-sm">
            {history.data?.exports.map((job) => (
              <li key={job.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{job.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    Revision {job.sourceDocumentRevision} · {formatDateTime(job.createdAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Download ${job.fileName}`}
                  disabled={redownload.isPending}
                  onClick={() => redownload.mutate(job.id)}
                >
                  <Download className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
