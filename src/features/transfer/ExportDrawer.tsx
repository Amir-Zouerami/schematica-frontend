import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';

import { usePermissions } from '@/entities/access/useProjectAccess';
import { useGateways } from '@/entities/gateways/gateways';
import { type ExportArtifact, exportFormats } from '@/entities/transfer/transferGateway';
import { exportFormatLabels } from '@/features/transfer/formats';
import { queryKeys } from '@/shared/api/queryKeys';
import { downloadTextFile } from '@/shared/lib/downloadFile';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Drawer } from '@/shared/ui/porcelain/Drawer';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

const save = (artifact: ExportArtifact) =>
  downloadTextFile(artifact.fileName, artifact.contentType, artifact.content);

export function ExportDrawer({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const { environments, transfer } = useGateways();
  const client = useQueryClient();
  const { canReadEnvironments } = usePermissions(projectId);
  const [format, setFormat] = useState<(typeof exportFormats)[number]>('openapi-json');
  const [schemas, setSchemas] = useState(true);
  const [examples, setExamples] = useState(true);
  const [environmentId, setEnvironmentId] = useState('');
  const [secrets, setSecrets] = useState(false);
  // Only collections can carry an environment.
  const collection = format === 'postman-collection' || format === 'insomnia-collection';
  const available = useQuery({
    queryKey: queryKeys.environments(projectId),
    queryFn: ({ signal }) => environments.list(projectId, signal),
    enabled: collection && canReadEnvironments,
  });
  const history = useQuery({
    queryKey: queryKeys.exports(projectId),
    queryFn: ({ signal }) => transfer.exports(projectId, signal),
  });
  const create = useMutation({
    mutationFn: () =>
      transfer.export(projectId, {
        format,
        includeSchemas: schemas,
        includeResponseExamples: examples,
        ...(collection && environmentId !== ''
          ? { environmentId, includeSecretEnvironmentValues: secrets }
          : {}),
      }),
    onSuccess: async (artifact) => {
      save(artifact);
      await client.invalidateQueries({ queryKey: queryKeys.exports(projectId) });
    },
  });
  const again = useMutation({
    mutationFn: (exportId: string) => transfer.exported(projectId, exportId),
    onSuccess: save,
  });

  return (
    <Drawer title="Export" onClose={onClose}>
      <div className="stack">
        <label className="labelled">
          Format
          <select
            className="control"
            value={format}
            onChange={(event) =>
              setFormat(exportFormats.find((value) => value === event.target.value) ?? format)
            }
          >
            {exportFormats.map((value) => (
              <option key={value} value={value}>
                {exportFormatLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={schemas} onChange={() => setSchemas(!schemas)} />
          Include schemas
        </label>
        <label className="check">
          <input type="checkbox" checked={examples} onChange={() => setExamples(!examples)} />
          Include response examples
        </label>
        {collection && canReadEnvironments ? (
          <>
            <label className="labelled">
              Environment variables
              <select
                className="control"
                value={environmentId}
                onChange={(event) => setEnvironmentId(event.target.value)}
              >
                <option value="">None</option>
                {available.data?.map((environment) => (
                  <option key={environment.id} value={environment.id}>
                    {environment.name}
                  </option>
                ))}
              </select>
            </label>
            {environmentId === '' ? null : (
              <label className="check">
                <input type="checkbox" checked={secrets} onChange={() => setSecrets(!secrets)} />
                Include secret values in plain text
              </label>
            )}
          </>
        ) : null}
        <button
          type="button"
          className="button button-main"
          disabled={create.isPending}
          onClick={() => create.mutate()}
        >
          <Download className="size-4" />
          {create.isPending ? 'Exporting…' : 'Export and download'}
        </button>
        <ErrorText errors={[create.error, again.error, history.error]} />
        {create.data !== undefined && create.data.warnings.length > 0 ? (
          <ul className="hint-text list-disc ps-5">
            {create.data.warnings.map((warning, index) => (
              <li key={`${warning.code}-${index}`}>{warning.message}</li>
            ))}
          </ul>
        ) : null}
        <section>
          <h3 className="section-title">History</h3>
          {history.data?.length === 0 ? <p className="hint-text">No exports yet.</p> : null}
          {history.data?.map((job) => (
            <div key={job.id} className="member">
              <span className="member-name">
                <bdi className="font-semibold">{job.fileName}</bdi>
                <span className="hint-text block">
                  Revision {job.sourceDocumentRevision} · {formatDateTime(job.createdAt)}
                </span>
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label={`Download ${job.fileName}`}
                disabled={again.isPending}
                onClick={() => again.mutate(job.id)}
              >
                <Download />
              </button>
            </div>
          ))}
        </section>
      </div>
    </Drawer>
  );
}
