import { isJsonValue, type JsonObject } from '@/shared/types/json';

export const specText = (document: JsonObject) => JSON.stringify(document, null, 2);

/** Why the text cannot be saved as a document, or null when it can be tried. */
export function specProblem(text: string): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return `Not valid JSON: ${error instanceof Error ? error.message : ''}`;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return 'An OpenAPI document is a JSON object.';
  }
  return isJsonValue(parsed) ? null : 'The document holds values JSON cannot keep.';
}

export const emptySpec = (title: string): JsonObject => ({
  openapi: '3.1.0',
  info: { title, version: '1.0.0' },
  paths: {},
});
