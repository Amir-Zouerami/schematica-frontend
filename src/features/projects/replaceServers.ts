import type { Server } from '@/entities/api-document/model/types';
import type { DocumentGateway, RawDocument } from '@/entities/document/documentGateway';
import type { Project } from '@/entities/project/projectGateway';
import type { TransferGateway } from '@/entities/transfer/transferGateway';
import type { JsonObject } from '@/shared/types/json';

import { startDocument } from '@/entities/document/startDocument';

/** Writes the server list into the project's document, keeping everything else in it. */
export async function replaceServers(
  documents: DocumentGateway,
  project: Project,
  current: RawDocument | null,
  servers: readonly Server[],
  document: JsonObject,
  transfer: TransferGateway,
) {
  let base = current;
  let content = document;
  if (base === null) {
    await startDocument(transfer, project.id, project.name);
    base = await documents.current(project.id);
    if (base === null) throw new Error('The document could not be created.');
    content = base.document;
  }
  await documents.replace(
    project.id,
    base.etag,
    JSON.stringify({
      ...content,
      servers: servers.map(({ url, description }) => ({
        url: url.trim(),
        ...(description === '' ? {} : { description }),
      })),
    }),
  );
}
