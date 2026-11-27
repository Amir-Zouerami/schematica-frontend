import { z } from 'zod';

import type { HttpMethod } from '@/entities/api-document/model/types';
import type { JsonObject } from '@/shared/types/json';

import { applyImport, previewImport } from '@/features/imports/api/importApi';
import { mutateWithEtag } from '@/shared/api/etagClient';

const writeResultSchema = z.object({ revision: z.number() });

const operations = (projectId: string) => `/projects/${projectId}/api-document/operations`;
const operation = (projectId: string, at: { method: HttpMethod; path: string }) =>
  `${operations(projectId)}/${at.method}?path=${encodeURIComponent(at.path)}`;

export interface Location {
  method: HttpMethod;
  path: string;
}

export async function createOperation(
  projectId: string,
  etag: string,
  at: Location,
  rawOperation: JsonObject,
) {
  await mutateWithEtag(operations(projectId), writeResultSchema, {
    method: 'POST',
    etag,
    body: { ...at, rawOperation },
  });
}

/** Replaces one operation, moving it in the same revision when its location changed. */
export async function updateOperation(
  projectId: string,
  etag: string,
  from: Location,
  to: Location,
  rawOperation: JsonObject,
) {
  const moved = from.method !== to.method || from.path !== to.path;
  await mutateWithEtag(operation(projectId, from), writeResultSchema, {
    method: 'PUT',
    etag,
    body: { rawOperation, ...(moved ? { location: { ...to } } : {}) },
  });
}

export async function deleteOperation(projectId: string, etag: string, at: Location) {
  await mutateWithEtag(operation(projectId, at), writeResultSchema, { method: 'DELETE', etag });
}

/** Gives a new project an empty document, so that its first request has somewhere to go. */
export async function startDocument(projectId: string, title: string) {
  const content = JSON.stringify({
    openapi: '3.1.0',
    info: { title, version: '1.0.0' },
    paths: {},
  });
  const preview = await previewImport(projectId, 'openapi-json', content);
  await applyImport(projectId, preview.importJobId, {
    etag: preview.diff.summary.applyPreconditionEtag,
    mode: 'replace',
    deleteMissing: false,
  });
}
