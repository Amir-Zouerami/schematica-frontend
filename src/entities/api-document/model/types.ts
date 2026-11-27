import type { JsonObject, JsonValue } from '@/shared/types/json';

/** Every method a request can use. `query` is the safe, body-carrying method of OpenAPI 3.2. */
export const httpMethods = [
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'query',
  'options',
  'head',
  'trace',
] as const;
export type HttpMethod = (typeof httpMethods)[number];

export const requestStatuses = ['draft', 'in_review', 'published', 'deprecated'] as const;
export type RequestStatus = (typeof requestStatuses)[number];

export const parameterLocations = ['path', 'query', 'header', 'cookie'] as const;
export type ParameterLocation = (typeof parameterLocations)[number];

export interface Parameter {
  name: string;
  location: ParameterLocation;
  required: boolean;
  type: string;
  values: string[];
  description: string;
  /** A value that would work, written the way it appears in a URL or header. */
  example: string;
}

export interface Field {
  name: string;
  /** For example `string (date)`, `Planet[]` or `integer | null`. */
  type: string;
  required: boolean;
  description: string;
  values: string[];
  constraints: (readonly [string, string])[];
  children: Field[];
}

export interface NamedExample {
  name: string;
  value: JsonValue;
}

/** One media type of a request or response body. */
export interface Content {
  contentType: string;
  /** The schema with every reference followed, or null when the document declares none. */
  schema: JsonObject | null;
  fields: Field[];
  /** Never empty: an example is generated from the schema when the document has none. */
  examples: NamedExample[];
  /** True when the examples were generated rather than written by someone. */
  generated: boolean;
}

export interface RequestBody {
  required: boolean;
  description: string;
  contents: Content[];
}

/** One answer a server can give. Several may share a status code. */
export interface ResponseVariant {
  key: string;
  status: string;
  name: string;
  description: string;
  contents: Content[];
}

export interface ApiRequest {
  /** Method and path, which together identify an operation. */
  key: string;
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  tags: string[];
  status: RequestStatus;
  secured: boolean;
  parameters: Parameter[];
  body: RequestBody | null;
  responses: ResponseVariant[];
}

export interface Server {
  url: string;
  description: string;
}

export interface ApiModel {
  title: string;
  version: string;
  description: string;
  servers: Server[];
  requests: ApiRequest[];
}
