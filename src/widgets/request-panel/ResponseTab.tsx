import { useState } from 'react';

import type { ResponseVariant } from '@/entities/api-document/model/types';

import { statusTexts } from '@/entities/api-document/model/labels';
import { declaration, schemaSnippet } from '@/entities/api-document/model/snippets';
import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { copyText } from '@/shared/ui/porcelain/toast';
import { ContentBody, ExamplePicker } from '@/widgets/request-panel/ContentBody';

const views = ['Example', 'Schema', 'TypeScript'] as const;
type ResponseView = (typeof views)[number];

const codeClass = (status: string) => `code-${status.charAt(0)}`;

function groupByStatus(responses: readonly ResponseVariant[]) {
  const groups = new Map<string, ResponseVariant[]>();
  for (const response of responses) {
    groups.set(response.status, [...(groups.get(response.status) ?? []), response]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

const labelOf = (response: ResponseVariant) =>
  response.name || response.description || statusTexts[response.status] || 'Response';

/** What comes back, separated by status code; one code may have several named answers. */
export function ResponseTab({ responses }: { responses: readonly ResponseVariant[] }) {
  const success = responses.find((response) => response.status.startsWith('2')) ?? responses[0];
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = responses.find((response) => response.key === selectedKey) ?? success;
  if (selected === undefined) return <p className="empty">No responses described yet.</p>;

  return (
    <div className="responses">
      <nav className="code-list" aria-label="Responses">
        {groupByStatus(responses).map(([status, group]) => (
          <div key={status} className={`code-group ${codeClass(status)}`}>
            <div className="code-head">
              <b>{status}</b>
              {statusTexts[status] ?? ''}
            </div>
            {group.map((response) => (
              <button
                key={response.key}
                type="button"
                className="variant"
                aria-current={response.key === selected.key}
                onClick={() => setSelectedKey(response.key)}
              >
                <bdi>{labelOf(response)}</bdi>
              </button>
            ))}
          </div>
        ))}
      </nav>
      {/* Keyed so that tab and example choices start fresh for another response. */}
      <ResponseDetail key={selected.key} response={selected} />
    </div>
  );
}

function ResponseDetail({ response }: { response: ResponseVariant }) {
  const [view, setView] = useState<ResponseView>('Example');
  const [contentIndex, setContentIndex] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [table, setTable] = useState(false);

  const content = response.contents[contentIndex] ?? null;
  const examples = content?.examples ?? [];
  const value = (examples[exampleIndex] ?? examples[0])?.value ?? null;
  const schema = content?.schema ?? null;
  const code =
    view === 'Example'
      ? typeof value === 'string'
        ? value
        : JSON.stringify(value, null, 2)
      : schema === null
        ? '// This response declares no schema.'
        : view === 'Schema'
          ? schemaSnippet(schema)
          : declaration(`Response${response.status}`, schema);

  return (
    <div>
      <div className={`response-title ${codeClass(response.status)}`}>
        <b>{response.status}</b>
        <div>
          <strong dir="auto">{response.name || statusTexts[response.status] || ''}</strong>
          {response.description === statusTexts[response.status] ? null : (
            <p dir="auto">{response.description}</p>
          )}
        </div>
      </div>
      {content === null ? (
        <div className="code-box">
          <p className="empty">No body. The server answers with the status code only.</p>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <Segmented
              label="View"
              value={view}
              options={views.map((name) => ({ value: name, label: name }))}
              onChange={setView}
            />
            {response.contents.length > 1 ? (
              <Segmented
                label="Content type"
                value={String(contentIndex)}
                options={response.contents.map((entry, index) => ({
                  value: String(index),
                  label: entry.contentType,
                }))}
                onChange={(index) => setContentIndex(Number(index))}
              />
            ) : (
              <code className="text-sm text-[var(--dim)]">{content.contentType}</code>
            )}
            <button
              type="button"
              className="chip"
              aria-pressed={table}
              onClick={() => setTable(!table)}
            >
              Table
            </button>
            <button
              type="button"
              className="button button-main button-small push-end"
              onClick={() => void copyText(code)}
            >
              Copy {view === 'Example' ? 'JSON' : view}
            </button>
          </div>
          <ExamplePicker
            names={examples.map((example) => example.name)}
            selected={exampleIndex}
            onSelect={setExampleIndex}
          />
          <div className="code-box">
            {view === 'Example' || table ? (
              <ContentBody content={content} value={value} table={table} />
            ) : (
              <CodeBlock code={code} language={view === 'Schema' ? 'json' : 'typescript'} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
