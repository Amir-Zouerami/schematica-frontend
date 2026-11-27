import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { invalidateDocument } from '@/features/editor/api/invalidateDocument';
import {
  applyImport,
  importKeys,
  previewImport,
  type ApplyMode,
} from '@/features/imports/api/importApi';
import {
  importFormatLabels,
  importFormatSchema,
  importFormats,
  type ChangeCounts,
  type ImportFormat,
  type ImportPreview,
} from '@/features/imports/api/importSchemas';
import { FindingsReport } from '@/features/imports/ui/FindingsReport';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Field } from '@/shared/ui/field';
import { Select } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';

const placeholders: Readonly<Record<ImportFormat, string>> = {
  'openapi-yaml': 'openapi: 3.0.3\ninfo:\n  title: My API\n  version: 1.0.0\npaths: {}',
  'openapi-json':
    '{ "openapi": "3.0.3", "info": { "title": "My API", "version": "1.0.0" }, "paths": {} }',
  curl: 'curl -X POST https://api.example.com/users -H \'content-type: application/json\' -d \'{"name":"Ada"}\'',
  'postman-collection': 'Paste an exported Postman collection (JSON).',
  'insomnia-collection': 'Paste an exported Insomnia collection (JSON or YAML).',
};

function guessFormat(fileName: string, content: string): ImportFormat | null {
  const name = fileName.toLowerCase();
  if (name.endsWith('.yaml') || name.endsWith('.yml')) return 'openapi-yaml';
  if (name.endsWith('.json')) {
    const looksLikePostman =
      content.includes('"_postman_id"') || content.includes('getpostman.com');
    return looksLikePostman ? 'postman-collection' : 'openapi-json';
  }
  return null;
}

interface ImportWorkflowProps {
  projectId: string;
}

export function ImportWorkflow({ projectId }: ImportWorkflowProps) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<ImportFormat>('openapi-yaml');
  const [content, setContent] = useState('');
  const [mode, setMode] = useState<ApplyMode>('replace');

  const preview = useMutation({ mutationFn: () => previewImport(projectId, format, content) });
  const apply = useMutation({
    mutationFn: (current: ImportPreview) =>
      applyImport(projectId, current.importJobId, {
        etag: current.diff.summary.applyPreconditionEtag,
        mode,
        deleteMissing: false,
      }),
    onSuccess: async () => {
      await invalidateDocument(queryClient, projectId);
      await queryClient.invalidateQueries({ queryKey: importKeys.history(projectId) });
    },
  });

  async function loadFile(file: File) {
    const text = await file.text();
    setContent(text);
    const guessed = guessFormat(file.name, text);
    if (guessed !== null) setFormat(guessed);
    preview.reset();
    apply.reset();
  }

  const result = preview.data;
  const hasDocument = result?.diff.summary.hasCurrentDocument === true;

  return (
    <div className="space-y-5">
      <Card className="luma-subtle-panel">
        <CardHeader>
          <CardTitle>Import a document</CardTitle>
          <CardDescription>
            Upload a file or paste it. You review the result before anything is saved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
            <Field id="import-format" label="Format">
              <Select
                id="import-format"
                value={format}
                onChange={(event) => {
                  const next = importFormatSchema.safeParse(event.target.value);
                  if (!next.success) return;
                  setFormat(next.data);
                  // A preview belongs to the format it was parsed with.
                  preview.reset();
                  apply.reset();
                }}
              >
                {importFormats.map((value) => (
                  <option key={value} value={value}>
                    {importFormatLabels[value]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-end">
              <input
                ref={fileInput}
                type="file"
                accept=".yaml,.yml,.json,.txt,.sh"
                className="sr-only"
                aria-label="Choose a file to import"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file !== undefined) void loadFile(file);
                  event.target.value = '';
                }}
              />
              <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}>
                <FileUp className="size-4" />
                Choose file
              </Button>
            </div>
          </div>
          <Field id="import-content" label="Content">
            <Textarea
              id="import-content"
              className="min-h-64 font-mono text-xs"
              spellCheck={false}
              dir="auto"
              placeholder={placeholders[format]}
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                preview.reset();
                apply.reset();
              }}
            />
          </Field>
          {preview.isError ? <Alert tone="danger">{describeError(preview.error)}</Alert> : null}
          <Button
            type="button"
            disabled={content.trim().length === 0 || preview.isPending}
            onClick={() => preview.mutate()}
          >
            {preview.isPending ? 'Checking…' : 'Preview import'}
          </Button>
        </CardContent>
      </Card>

      {result !== undefined ? (
        <Card className="luma-subtle-panel">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2" dir="auto">
              {result.summary.title}
              <Badge variant="secondary">v{result.summary.version}</Badge>
              <Badge variant="outline">OpenAPI {result.summary.openapiVersion}</Badge>
            </CardTitle>
            <CardDescription>
              {result.summary.pathCount} paths · {result.summary.operationCount} operations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {hasDocument ? (
              <DiffSummary summary={result.diff.summary} />
            ) : (
              <p className="text-sm text-muted-foreground">
                This is the first document for the project.
              </p>
            )}
            <FindingsReport findings={result.warnings} />

            {apply.isSuccess ? (
              <Alert tone="success">
                Imported as revision {apply.data.revision}.{' '}
                <Link className="underline" to={projectRoute(projectId, 'docs')}>
                  Open the docs
                </Link>
              </Alert>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                {hasDocument ? (
                  <Field id="apply-mode" label="When applying">
                    <Select
                      id="apply-mode"
                      value={mode}
                      onChange={(event) =>
                        setMode(event.target.value === 'merge' ? 'merge' : 'replace')
                      }
                    >
                      <option value="replace">Replace the current document</option>
                      <option value="merge">Merge into the current document</option>
                    </Select>
                  </Field>
                ) : null}
                <Button
                  type="button"
                  disabled={apply.isPending}
                  onClick={() => apply.mutate(result)}
                >
                  {apply.isPending ? 'Applying…' : 'Apply import'}
                </Button>
              </div>
            )}
            {apply.isError ? <Alert tone="danger">{describeError(apply.error)}</Alert> : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function DiffSummary({ summary }: { summary: ImportPreview['diff']['summary'] }) {
  const rows: readonly { label: string; counts: ChangeCounts }[] = [
    { label: 'Paths', counts: summary.pathChanges },
    { label: 'Operations', counts: summary.operationChanges },
    { label: 'Schemas', counts: summary.schemaChanges },
  ];
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">Changes compared with the current document</caption>
        <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Compared with current</th>
            <th className="px-3 py-2">Added</th>
            <th className="px-3 py-2">Changed</th>
            <th className="px-3 py-2">Removed</th>
            <th className="px-3 py-2">Unchanged</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, counts }) => (
            <tr key={label} className="border-t">
              <th scope="row" className="px-3 py-2 text-left font-medium">
                {label}
              </th>
              <td className="px-3 py-2 text-emerald-600 dark:text-emerald-400">{counts.added}</td>
              <td className="px-3 py-2 text-amber-600 dark:text-amber-400">{counts.changed}</td>
              <td className="px-3 py-2 text-rose-600 dark:text-rose-400">{counts.removed}</td>
              <td className="px-3 py-2 text-muted-foreground">{counts.unchanged}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
