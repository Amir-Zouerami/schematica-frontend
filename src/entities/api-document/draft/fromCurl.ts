import { syncPathParameters } from '@/entities/api-document/draft/pathParameters';
import { emptyBody, emptyDraft, exampleText } from '@/entities/api-document/draft/readDraft';
import { inferShape } from '@/entities/api-document/draft/shape';
import {
  draftId,
  type ParameterDraft,
  type RequestDraft,
} from '@/entities/api-document/draft/types';
import { httpMethods } from '@/entities/api-document/model/types';
import { type CurlPair, parseCurl } from '@/shared/lib/curl/parseCurl';

const typeOfText = (value: string) =>
  /^-?\d+$/.test(value) ? 'integer' : /^(true|false)$/.test(value) ? 'boolean' : 'string';

const toParameter =
  (location: 'query' | 'header') =>
  (pair: CurlPair): ParameterDraft => ({
    id: draftId(),
    name: pair.name,
    location,
    required: false,
    type: typeOfText(pair.value),
    values: [],
    description: '',
    example: pair.value,
  });

/** Turns a pasted command into a draft a person can still adjust. Throws a readable message. */
export function draftFromCurl(command: string): RequestDraft {
  const parsed = parseCurl(command);
  const method = httpMethods.find((candidate) => candidate === parsed.method.toLowerCase());
  if (method === undefined) throw new Error(`${parsed.method} is not a method this app knows.`);
  const draft: RequestDraft = {
    ...emptyDraft(),
    method,
    path: parsed.path,
    secured: parsed.secured,
    parameters: [
      ...parsed.query.map(toParameter('query')),
      ...parsed.headers.map(toParameter('header')),
    ],
  };
  if (parsed.body !== null) {
    draft.body = {
      ...emptyBody(),
      contentType: parsed.contentType ?? 'application/json',
      examples: [{ id: draftId(), name: 'Example', text: exampleText(parsed.body) }],
      shape: typeof parsed.body === 'object' ? inferShape(parsed.body, []) : [],
      list: Array.isArray(parsed.body),
    };
  }
  return syncPathParameters(draft);
}
