import type { QueryClient } from '@tanstack/react-query';

import type { BodyDraft, RequestDraft } from '@/entities/api-document/draft/types';
import type { DocumentGateway, OperationLocation } from '@/entities/document/documentGateway';
import type { TransferGateway } from '@/entities/transfer/transferGateway';
import type { JsonValue } from '@/shared/types/json';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/documentQuery';
import { isJsonType, rawOperationOf } from '@/entities/api-document/draft/readDraft';
import { inferShape } from '@/entities/api-document/draft/shape';
import { readExample, same, writeOperation } from '@/entities/api-document/draft/writeOperation';
import { asObject } from '@/entities/api-document/model/json';
import { requestKey } from '@/entities/api-document/model/readDocument';
import { startDocument } from '@/entities/document/startDocument';
import { isStaleWrite } from '@/shared/api/errors';

/** What was being edited, as it was when editing began. */
export interface Original extends OperationLocation {
  draft: RequestDraft;
  operation: string;
}

/** Brings a body's shape up to date with examples that were typed or pasted. */
export function inferBody(body: BodyDraft, before: BodyDraft | null): BodyDraft {
  if (!isJsonType(body.contentType) || (before !== null && same(body.examples, before.examples))) {
    return body;
  }
  const values = body.examples.flatMap((example) => {
    try {
      const value = readExample(example.text, body.contentType);
      return value !== null && typeof value === 'object' ? [value] : [];
    } catch {
      return [];
    }
  });
  const [first] = values;
  if (first === undefined) return body;
  // Several examples are read together, so a field only one of them has is not missed.
  const merged: JsonValue = Object.assign(
    {},
    ...values.map((value) => asObject(Array.isArray(value) ? value[0] : value)),
  ) as Record<string, JsonValue>;
  const shape = inferShape(merged, body.shape);
  const list = body.shape.length > 0 ? body.list : Array.isArray(first);
  // A shape that differs from its component is the request's own from then on.
  return shape === body.shape && list === body.list
    ? body
    : { ...body, shape, list, component: null };
}

function withInferredShapes(draft: RequestDraft, before: RequestDraft | null): RequestDraft {
  return {
    ...draft,
    body: draft.body === null ? null : inferBody(draft.body, before?.body ?? null),
    responses: draft.responses.map((response) => {
      const earlier = before?.responses.find((candidate) => candidate.id === response.id);
      return response.body === null
        ? response
        : { ...response, body: inferBody(response.body, earlier?.body ?? null) };
    }),
  };
}

export class StaleRequest extends Error {
  constructor(readonly current: ProjectDocument) {
    super('Someone else saved this request.');
    this.name = 'StaleRequest';
  }
}

export const operationSnapshot = (document: ProjectDocument | null, at: OperationLocation) =>
  document === null ? '' : JSON.stringify(rawOperationOf(document.document, at.method, at.path));

interface SaveInput {
  client: QueryClient;
  documents: DocumentGateway;
  transfer: TransferGateway;
  projectId: string;
  projectName: string;
  draft: RequestDraft;
  original: Original | null;
}

/**
 * Writes a draft with `If-Match`. When the document moved on but this request did not, nothing of
 * anyone's can be overwritten, so the write is repeated against the new revision. When this request
 * itself changed, `StaleRequest` is thrown and a person decides.
 */
export async function saveRequest(input: SaveInput): Promise<string> {
  const { client, documents, transfer, projectId, projectName, original } = input;
  const query = documentQuery(documents, projectId);
  let document = await client.ensureQueryData(query);
  if (document === null) {
    await startDocument(transfer, projectId, projectName);
    document = await client.fetchQuery({ ...query, staleTime: 0 });
  }
  const to: OperationLocation = { method: input.draft.method, path: input.draft.path.trim() };
  const draft = withInferredShapes({ ...input.draft, path: to.path }, original?.draft ?? null);

  for (let attempt = 0; ; attempt += 1) {
    if (document === null) throw new Error('The project has no document to save into.');
    const operation = writeOperation({
      document: document.document,
      draft,
      original,
    });
    try {
      if (original === null)
        await documents.createOperation(projectId, document.etag, to, operation);
      else await documents.updateOperation(projectId, document.etag, original, to, operation);
      break;
    } catch (error) {
      if (!isStaleWrite(error)) throw error;
      document = await client.fetchQuery({ ...query, staleTime: 0 });
      const untouched =
        original === null || operationSnapshot(document, original) === original.operation;
      if (!untouched || attempt > 0) {
        if (document === null) throw error;
        throw new StaleRequest(document);
      }
    }
  }
  await client.invalidateQueries({ queryKey: query.queryKey });
  return requestKey(to.method, to.path);
}
