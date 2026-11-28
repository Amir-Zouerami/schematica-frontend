import { useQuery } from '@tanstack/react-query';

import { revisionsQuery } from '@/entities/document/queries';
import { useGateways } from '@/entities/gateways/gateways';
import { FindingsReport } from '@/features/transfer/FindingsReport';
import { queryKeys } from '@/shared/api/queryKeys';
import { counted } from '@/shared/lib/counted';
import { formatDateTime } from '@/shared/lib/formatDate';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

interface SpecSidebarProps {
  projectId: string;
  revision: number;
  /** Restoring would discard what is being typed, so it waits until that is saved or dropped. */
  canRestore: boolean;
  onView: (revision: number) => void;
  onRestore: (revision: number) => void;
}

/** How good the saved document is, and what it looked like before. */
export function SpecSidebar(props: SpecSidebarProps) {
  const { projectId, revision } = props;
  const { documents } = useGateways();
  const validation = useQuery({
    queryKey: queryKeys.validation(projectId, revision),
    queryFn: ({ signal }) => documents.validation(projectId, signal),
  });
  const revisions = useQuery(revisionsQuery(documents, projectId));
  const report = validation.data?.report;

  return (
    <aside className="spec-side">
      <h3 className="section-title">Saved revision {revision}</h3>
      {report === undefined ? null : (
        <>
          <p className="row-wrap mb-3">
            <span className="tag">{report.valid ? 'Valid' : 'Needs attention'}</span>
            <span className="tag">Validation: {report.lintPolicy}</span>
          </p>
          <FindingsReport
            findings={[
              ...report.issues.structural,
              ...report.issues.lintBlocking,
              ...report.issues.lintWarnings,
            ]}
          />
        </>
      )}
      <h3 className="section-title mt-5">Revisions</h3>
      <p className="hint-text">Restoring saves a new revision, so nothing is lost.</p>
      {revisions.data?.map((entry) => (
        <div key={entry.revision} className="member flex-wrap">
          <span className="min-w-full">
            <b>Revision {entry.revision}</b>
            <span className="hint-text block">
              {counted(entry.operationCount, 'request')} · {formatDateTime(entry.createdAt)}
            </span>
          </span>
          {entry.revision === revision ? (
            <span className="tag">current</span>
          ) : (
            <>
              <button
                type="button"
                className="link-button"
                onClick={() => props.onView(entry.revision)}
              >
                Compare
              </button>
              <button
                type="button"
                className="link-button"
                disabled={!props.canRestore}
                onClick={() => props.onRestore(entry.revision)}
              >
                Restore
              </button>
            </>
          )}
        </div>
      ))}
      <ErrorText errors={[validation.error, revisions.error]} />
    </aside>
  );
}
