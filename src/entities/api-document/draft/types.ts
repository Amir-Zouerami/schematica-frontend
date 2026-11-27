import type {
  HttpMethod,
  ParameterLocation,
  RequestStatus,
} from '@/entities/api-document/model/types';
import type { JsonObject } from '@/shared/types/json';

export const fieldKinds = [
  'string',
  'integer',
  'number',
  'boolean',
  'object',
  'null',
  'any',
] as const;
export type FieldKind = (typeof fieldKinds)[number];

/** One field of a body's shape, as it can be edited by hand. */
export interface ShapeField {
  id: string;
  name: string;
  kind: FieldKind;
  list: boolean;
  required: boolean;
  description: string;
  format: string;
  values: string[];
  example: string;
  children: ShapeField[];
  /** True once the document or a person decided this field, so an example no longer overrides it. */
  fixed: boolean;
  /** The schema this field was read from, written back unchanged while the field is untouched. */
  source: { schema: JsonObject; signature: string } | null;
}

export interface ExampleDraft {
  id: string;
  name: string;
  /** What was typed: JSON, or plain text for other content types. */
  text: string;
}

export interface BodyDraft {
  contentType: string;
  required: boolean;
  description: string;
  /** Empty when nobody wrote an example. */
  examples: ExampleDraft[];
  shape: ShapeField[];
  /** The body is a list of objects with this shape. */
  list: boolean;
  /** Name of the component the whole body refers to, if it does. */
  component: string | null;
}

export interface ParameterDraft {
  id: string;
  name: string;
  location: ParameterLocation;
  required: boolean;
  type: string;
  values: string[];
  description: string;
  example: string;
}

export interface ResponseDraft {
  id: string;
  status: string;
  name: string;
  description: string;
  body: BodyDraft | null;
}

export interface RequestDraft {
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  tags: string[];
  status: RequestStatus;
  secured: boolean;
  parameters: ParameterDraft[];
  body: BodyDraft | null;
  responses: ResponseDraft[];
}

let sequence = 0;

/** Identifies list entries while they are being edited. Never written to the document. */
export const draftId = () => `draft-${(sequence += 1)}`;
