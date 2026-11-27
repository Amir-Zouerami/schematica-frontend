import { useState } from 'react';

import type { ApiRequest, Content, Parameter } from '@/entities/api-document/model/types';
import type { CodeLanguage } from '@/shared/lib/highlight';
import type { JsonValue } from '@/shared/types/json';

import {
  axiosSnippet,
  curlSnippet,
  fetchSnippet,
  headersOf,
  outgoing,
  requestSchemaSnippet,
  requestTypesSnippet,
} from '@/entities/api-document/model/snippets';
import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { copyText } from '@/shared/ui/porcelain/toast';
import { ContentBody, ExamplePicker } from '@/widgets/request-panel/ContentBody';

const formats = ['JSON', 'cURL', 'fetch', 'axios', 'TypeScript', 'Schema'] as const;
export type CopyFormat = (typeof formats)[number];

const languages: Readonly<Record<CopyFormat, CodeLanguage>> = {
  JSON: 'json',
  cURL: 'shellscript',
  fetch: 'javascript',
  axios: 'javascript',
  TypeScript: 'typescript',
  Schema: 'json',
};

interface ParameterRow {
  name: string;
  value: string;
  required: boolean;
  description: string;
  type?: string;
}

function ParameterGroup({ title, rows }: { title: string; rows: readonly ParameterRow[] }) {
  if (rows.length === 0) return null;
  return (
    <section>
      <h2 className="section-title">{title}</h2>
      <table className="parameters">
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">
                <bdi>{row.name}</bdi>
                {row.required ? (
                  <span className="required-mark" title="Required">
                    *
                  </span>
                ) : null}
                {row.type === undefined ? null : <small>{row.type}</small>}
              </th>
              <td>
                <button
                  type="button"
                  className="value"
                  title="Copy"
                  dir="auto"
                  onClick={() => void copyText(row.value)}
                >
                  {row.value}
                </button>
                {row.description === '' ? null : <small dir="auto">{row.description}</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const rowsAt = (request: ApiRequest, location: Parameter['location']): ParameterRow[] =>
  request.parameters
    .filter((parameter) => parameter.location === location)
    .map(({ name, example, required, description, type, values }) => ({
      name,
      value: example,
      required,
      description:
        values.length > 0 ? `${description} One of: ${values.join(', ')}`.trim() : description,
      type,
    }));

function textFor(
  format: CopyFormat,
  request: ApiRequest,
  server: string,
  content: Content | null,
  value: JsonValue,
): string {
  const call = outgoing(request, server, content, value);
  switch (format) {
    case 'JSON':
      return content === null ? '' : JSON.stringify(value, null, 2);
    case 'cURL':
      return curlSnippet(call);
    case 'fetch':
      return fetchSnippet(call);
    case 'axios':
      return axiosSnippet(call);
    case 'TypeScript':
      return requestTypesSnippet(request, content);
    case 'Schema':
      return requestSchemaSnippet(request, content);
  }
}

interface RequestTabProps {
  request: ApiRequest;
  server: string;
  format: CopyFormat;
  onFormat: (format: CopyFormat) => void;
}

/** What a caller sends: parameters in one card, the payload and every way to copy it in another. */
export function RequestTab({ request, server, format, onFormat }: RequestTabProps) {
  const [contentIndex, setContentIndex] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [table, setTable] = useState(false);

  const contents = request.body?.contents ?? [];
  const content = contents[contentIndex] ?? null;
  const examples = content?.examples ?? [];
  const value = (examples[exampleIndex] ?? examples[0])?.value ?? null;
  const text = textFor(format, request, server, content, value);
  const headers: ParameterRow[] = [
    ...headersOf(request),
    ...(content === null
      ? []
      : [{ name: 'Content-Type', value: content.contentType, required: true, description: '' }]),
  ];
  const path = rowsAt(request, 'path');
  const query = rowsAt(request, 'query');
  const cookies = rowsAt(request, 'cookie');
  const hasParameters = path.length + query.length + headers.length + cookies.length > 0;

  return (
    <div className="request-cards">
      {hasParameters ? (
        <div className="card-porcelain parameter-groups">
          <ParameterGroup title="Path parameters" rows={path} />
          <ParameterGroup title="Query parameters" rows={query} />
          <ParameterGroup title="Headers" rows={headers} />
          <ParameterGroup title="Cookies" rows={cookies} />
        </div>
      ) : null}
      <div className="card-porcelain">
        <div className="toolbar">
          <h2>Payload</h2>
          <span className="tag">
            {request.body === null ? 'none' : request.body.required ? 'required' : 'optional'}
          </span>
          {content === null ? null : (
            <button
              type="button"
              className="chip"
              aria-pressed={table}
              onClick={() => setTable(!table)}
            >
              Table
            </button>
          )}
          <button
            type="button"
            className="button button-main button-small push-end"
            disabled={text === ''}
            onClick={() => void copyText(text)}
          >
            Copy {format}
          </button>
        </div>
        <div className="toolbar">
          <Segmented
            label="Copy format"
            value={format}
            options={formats.map((name) => ({ value: name, label: name }))}
            onChange={onFormat}
          />
          {contents.length > 1 ? (
            <Segmented
              label="Content type"
              value={String(contentIndex)}
              options={contents.map((entry, index) => ({
                value: String(index),
                label: entry.contentType,
              }))}
              onChange={(index) => {
                setContentIndex(Number(index));
                setExampleIndex(0);
              }}
            />
          ) : null}
        </div>
        {request.body?.description ? (
          <p className="mb-3" dir="auto">
            {request.body.description}
          </p>
        ) : null}
        <ExamplePicker
          names={examples.map((example) => example.name)}
          selected={exampleIndex}
          onSelect={setExampleIndex}
        />
        {content?.generated === true && format === 'JSON' && !table ? (
          <p className="mb-2 text-sm text-[var(--dim)]">
            Nobody wrote an example yet. This one is made up from the schema.
          </p>
        ) : null}
        <div className="code-box">
          {format !== 'JSON' ? (
            <CodeBlock code={text} language={languages[format]} />
          ) : content === null ? (
            <p className="empty">
              This request has no body. cURL, fetch and the other tabs show how to call it.
            </p>
          ) : (
            <ContentBody content={content} value={value} table={table} />
          )}
        </div>
      </div>
    </div>
  );
}
