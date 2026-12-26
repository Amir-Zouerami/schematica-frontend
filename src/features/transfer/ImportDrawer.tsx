import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import {
  type ChangeCounts,
  type ImportedEnvironment,
  importFormats,
  type ImportOutcome,
  type ImportPreview,
} from '@/entities/transfer/transferGateway';
import { FindingsReport } from '@/features/transfer/FindingsReport';
import { guessFormat, importFormatLabels } from '@/features/transfer/formats';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { counted } from '@/shared/lib/counted';
import { formatDateTime } from '@/shared/lib/formatDate';
import { CodeField } from '@/shared/ui/code-field/CodeField';
import { Drawer } from '@/shared/ui/porcelain/Drawer';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { toast } from '@/shared/ui/porcelain/toast';

const countColumns = ['added', 'changed', 'removed', 'unchanged'] as const;

function Changes({ summary }: { summary: ImportPreview['diff']['summary'] }) {
  const rows: readonly [string, ChangeCounts][] = [
    ['Paths', summary.pathChanges],
    ['Operations', summary.operationChanges],
    ['Schemas', summary.schemaChanges],
  ];
  return (
    <table className="data-table data-table-tight">
      <caption className="sr-only">Changes compared with the current document</caption>
      <thead>
        <tr>
          <th />
          {countColumns.map((column) => (
            <th key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, counts]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            {countColumns.map((column) => (
              <td key={column}>{counts[column]}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The toast after an import: what was applied, and what became of the environments. */
function describeOutcome({ environments }: ImportOutcome): string {
  const parts = ['Import applied.'];
  if (environments.created.length > 0) {
    parts.push(`Created ${counted(environments.created.length, 'environment')}.`);
  }
  if (environments.skipped.length > 0) {
    const names = environments.skipped.map((entry) => entry.name).join(', ');
    const reasons = [...new Set(environments.skipped.map((entry) => entry.reason))].join(' ');
    parts.push(`Not created: ${names}. ${reasons}`);
  }
  return parts.join(' ');
}

function Environments({ environments }: { environments: readonly ImportedEnvironment[] }) {
  if (environments.length === 0) return null;
  return (
    <div>
      <h3 className="section-title !mb-1">Environments</h3>
      <p className="hint-text">
        Created in the project when you apply, if you are an owner of it. Secrets are created empty.
      </p>
      {environments.map((environment) => (
        <div key={environment.name} className="member">
          <span className="member-name">
            <bdi>{environment.name}</bdi>
          </span>
          <span className="hint-text">
            {counted(environment.variableCount, 'variable')}
            {environment.secretCount > 0 ? `, ${String(environment.secretCount)} secret` : ''}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ImportDrawer({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const { transfer } = useGateways();
  const client = useQueryClient();
  const [format, setFormat] = useState<(typeof importFormats)[number]>('openapi-yaml');
  const [content, setContent] = useState('');
  const [mode, setMode] = useState<'replace' | 'merge'>('replace');
  const history = useQuery({
    queryKey: queryKeys.imports(projectId),
    queryFn: ({ signal }) => transfer.imports(projectId, signal),
  });
  const preview = useMutation({ mutationFn: () => transfer.preview(projectId, format, content) });
  const apply = useMutation({
    mutationFn: (result: ImportPreview) =>
      transfer.apply(
        projectId,
        result.importJobId,
        result.diff.summary.applyPreconditionEtag,
        mode,
      ),
    onSuccess: async (outcome) => {
      await client.invalidateQueries({ queryKey: queryKeys.document(projectId) });
      if (outcome.environments.created.length > 0) {
        await client.invalidateQueries({ queryKey: queryKeys.environments(projectId) });
      }
      await client.invalidateQueries({ queryKey: queryKeys.imports(projectId) });
      await client.invalidateQueries({ queryKey: queryKeys.activity(projectId) });
      toast(describeOutcome(outcome));
      onClose();
    },
  });

  /** A preview describes one input; changing the input makes it meaningless. */
  const restart = () => {
    preview.reset();
    apply.reset();
  };
  const load = async (file: File) => {
    const text = await file.text();
    setContent(text);
    setFormat(guessFormat(file.name, text) ?? format);
    restart();
  };
  const result = preview.data;
  const blocked = result?.warnings.some((finding) => finding.category === 'structure') === true;

  return (
    <Drawer title="Import" onClose={onClose}>
      <div className="stack">
        <label className="labelled">
          Format
          <select
            className="control"
            value={format}
            onChange={(event) => {
              setFormat(importFormats.find((value) => value === event.target.value) ?? format);
              restart();
            }}
          >
            {importFormats.map((value) => (
              <option key={value} value={value}>
                {importFormatLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="button self-start">
          Choose file
          <input
            type="file"
            accept=".yaml,.yml,.json,.tapa,.txt,.sh"
            className="sr-only"
            aria-label="Choose a file to import"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file !== undefined) void load(file);
              event.target.value = '';
            }}
          />
        </label>
        <div className="labelled">
          Content
          <CodeField
            label="Content"
            rows={9}
            placeholder="Paste a document, a collection, a TAPA archive or a cURL command."
            value={content}
            onChange={(next) => {
              setContent(next);
              restart();
            }}
          />
        </div>
        <button
          type="button"
          className="button button-main"
          disabled={content.trim() === '' || preview.isPending}
          onClick={() => preview.mutate()}
        >
          {preview.isPending ? 'Checking…' : 'Preview import'}
        </button>
        <ErrorText errors={[preview.error]} />

        {result === undefined ? null : (
          <section className="inline-form">
            <p>
              <bdi className="font-semibold">{result.summary.title}</bdi> v{result.summary.version}{' '}
              · {counted(result.summary.operationCount, 'request')}
            </p>
            {result.diff.summary.hasCurrentDocument ? (
              <>
                <Changes summary={result.diff.summary} />
                {mode === 'merge' ? (
                  <p className="hint-text">Merging keeps what the file does not mention.</p>
                ) : null}
                <label className="labelled">
                  When applying
                  <select
                    className="control control-small"
                    value={mode}
                    onChange={(event) =>
                      setMode(event.target.value === 'merge' ? 'merge' : 'replace')
                    }
                  >
                    <option value="replace">Replace the current document</option>
                    <option value="merge">Merge into the current document</option>
                  </select>
                </label>
              </>
            ) : (
              <p className="hint-text">This is the first document for the project.</p>
            )}
            <Environments environments={result.environments} />
            <FindingsReport findings={result.warnings} />
            {isStaleWrite(apply.error) ? (
              <p className="error-text">
                The document changed since this preview. Preview it again.
              </p>
            ) : (
              <ErrorText errors={[apply.error]} />
            )}
            <button
              type="button"
              className="button button-main"
              disabled={apply.isPending || blocked}
              onClick={() => apply.mutate(result)}
            >
              Apply import
            </button>
          </section>
        )}

        <section>
          <h3 className="section-title">History</h3>
          <ErrorText errors={[history.error]} />
          {history.data?.length === 0 ? <p className="hint-text">Nothing imported yet.</p> : null}
          {history.data?.map((job) => (
            <div key={job.id} className="member">
              <span className="member-name">
                <bdi className="font-semibold">{job.summary.title}</bdi> v{job.summary.version}
                <span className="hint-text block">
                  {importFormatLabels[job.sourceFormat]} · {formatDateTime(job.createdAt)} ·{' '}
                  {counted(job.warningCount, 'finding')}
                </span>
              </span>
              <span className="tag">{job.status}</span>
            </div>
          ))}
        </section>
      </div>
    </Drawer>
  );
}
