import { pathNames } from '@/entities/api-document/draft/problems';
import {
  draftId,
  type ParameterDraft,
  type RequestDraft,
} from '@/entities/api-document/draft/types';

const newPathParameter = (name: string): ParameterDraft => ({
  id: draftId(),
  name,
  location: 'path',
  required: true,
  type: /id$/i.test(name) ? 'integer' : '',
  values: [],
  description: '',
  example: '',
});

/**
 * Makes the path parameters match the `{names}` written in the path. What was already filled in for a
 * name is kept, including while the name is being retyped (`remembered`).
 */
export function syncPathParameters(
  draft: RequestDraft,
  remembered: Map<string, ParameterDraft> = new Map(),
): RequestDraft {
  for (const parameter of draft.parameters) {
    if (parameter.location === 'path') remembered.set(parameter.name, parameter);
  }
  const names = [...new Set(pathNames(draft.path))];
  return {
    ...draft,
    parameters: [
      ...names.map((name) => remembered.get(name) ?? newPathParameter(name)),
      ...draft.parameters.filter((parameter) => parameter.location !== 'path'),
    ],
  };
}
