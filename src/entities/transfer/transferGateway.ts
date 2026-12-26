import type { Finding } from '@/entities/document/documentGateway';

export const importFormats = [
  'openapi-yaml',
  'openapi-json',
  'curl',
  'postman-collection',
  'insomnia-collection',
  'tapa-archive',
] as const;
export type ImportFormat = (typeof importFormats)[number];

export const exportFormats = [
  'openapi-json',
  'openapi-yaml',
  'postman-collection',
  'insomnia-collection',
] as const;
export type ExportFormat = (typeof exportFormats)[number];

export interface ChangeCounts {
  added: number;
  changed: number;
  removed: number;
  unchanged: number;
}

/** An environment the file carries. It is created when the import is applied, by an owner. */
export interface ImportedEnvironment {
  name: string;
  variableCount: number;
  secretCount: number;
}

/** What became of those environments once the import was applied. */
export interface ImportOutcome {
  environments: { created: string[]; skipped: { name: string; reason: string }[] };
}

export interface ImportPreview {
  importJobId: string;
  summary: { title: string; version: string; operationCount: number };
  warnings: Finding[];
  environments: ImportedEnvironment[];
  diff: {
    summary: {
      hasCurrentDocument: boolean;
      applyPreconditionEtag: string;
      pathChanges: ChangeCounts;
      operationChanges: ChangeCounts;
      schemaChanges: ChangeCounts;
    };
  };
}

export interface ImportRecord {
  id: string;
  sourceFormat: ImportFormat;
  status: 'previewed' | 'applied';
  summary: { title: string; version: string; operationCount: number };
  warningCount: number;
  createdAt: string;
}

export interface ExportOptions {
  format: ExportFormat;
  includeResponseExamples: boolean;
  includeSchemas: boolean;
  environmentId?: string;
  includeSecretEnvironmentValues?: boolean;
}

export interface ExportArtifact {
  fileName: string;
  contentType: string;
  content: string;
  warnings: { code: string; message: string }[];
}

export interface ExportRecord {
  id: string;
  format: string;
  fileName: string;
  warningCount: number;
  operationCount: number;
  sourceDocumentRevision: number;
  createdAt: string;
}

export interface TransferGateway {
  preview(projectId: string, format: ImportFormat, content: string): Promise<ImportPreview>;
  apply(
    projectId: string,
    importJobId: string,
    etag: string,
    mode: 'replace' | 'merge',
  ): Promise<ImportOutcome>;
  imports(projectId: string, signal?: AbortSignal): Promise<ImportRecord[]>;
  export(projectId: string, options: ExportOptions): Promise<ExportArtifact>;
  exported(projectId: string, exportId: string): Promise<ExportArtifact>;
  exports(projectId: string, signal?: AbortSignal): Promise<ExportRecord[]>;
}
