import type { HttpMethod } from '@/entities/api-document/model/types';
import type { JsonObject } from '@/shared/types/json';

export interface RawDocument {
  revision: number;
  /** Sent back as `If-Match`, so a write never overwrites a change nobody has seen. */
  etag: string;
  document: JsonObject;
}

export interface Revision {
  revision: number;
  title: string;
  version: string;
  operationCount: number;
  createdAt: string;
}

export interface Finding {
  severity: 'error' | 'warning' | 'info';
  /** What kind of problem it is, which decides whether it matters or is only advice. */
  category: 'structure' | 'spec' | 'style';
  code: string;
  message: string;
  path: string;
}

export interface ValidationReport {
  revision: number;
  report: {
    valid: boolean;
    lintPolicy: 'off' | 'warn' | 'strict';
    issues: { structural: Finding[]; lintWarnings: Finding[]; lintBlocking: Finding[] };
  };
}

export interface OperationLocation {
  method: HttpMethod;
  path: string;
}

export interface DocumentGateway {
  /** Null while the project has no document. */
  current(projectId: string, signal?: AbortSignal): Promise<RawDocument | null>;
  revisions(projectId: string, signal?: AbortSignal): Promise<Revision[]>;
  revision(projectId: string, revision: number): Promise<JsonObject>;
  restore(projectId: string, etag: string, revision: number): Promise<void>;
  replace(projectId: string, etag: string, content: string): Promise<void>;
  validation(projectId: string, signal?: AbortSignal): Promise<ValidationReport>;
  createOperation(
    projectId: string,
    etag: string,
    at: OperationLocation,
    operation: JsonObject,
  ): Promise<void>;
  /** Replaces one operation, moving it in the same revision when its location changed. */
  updateOperation(
    projectId: string,
    etag: string,
    from: OperationLocation,
    to: OperationLocation,
    operation: JsonObject,
  ): Promise<void>;
  deleteOperation(projectId: string, etag: string, at: OperationLocation): Promise<void>;
  saveSchema(projectId: string, etag: string, name: string, schema: JsonObject): Promise<void>;
  deleteSchema(projectId: string, etag: string, name: string): Promise<void>;
}
