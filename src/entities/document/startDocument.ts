import type { TransferGateway } from '@/entities/transfer/transferGateway';

/** Gives a new project an empty document, so that its first request has somewhere to go. */
export async function startDocument(transfer: TransferGateway, projectId: string, title: string) {
  const content = JSON.stringify({
    openapi: '3.1.0',
    info: { title, version: '1.0.0' },
    paths: {},
  });
  const preview = await transfer.preview(projectId, 'openapi-json', content);
  await transfer.apply(
    projectId,
    preview.importJobId,
    preview.diff.summary.applyPreconditionEtag,
    'replace',
  );
}
