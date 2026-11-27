import type { RequestDraft } from '@/entities/api-document/draft/types';

import { statusLabels } from '@/entities/api-document/model/labels';
import { LastUpdate } from '@/entities/document/LastUpdate';
import { Modal } from '@/shared/ui/porcelain/Modal';

const rows: readonly [string, (draft: RequestDraft) => string][] = [
  ['Name', (d) => d.summary],
  ['Description', (d) => d.description],
  ['Status', (d) => statusLabels[d.status]],
  ['Tags', (d) => d.tags.join(', ')],
  ['Parameters', (d) => d.parameters.map((p) => `${p.name}: ${p.type}`).join('\n')],
  ['Request body', (d) => d.body?.examples.map((e) => e.text).join('\n') ?? 'None'],
  ['Responses', (d) => d.responses.map((r) => `${r.status} ${r.name || r.description}`).join('\n')],
];

interface ConflictDialogProps {
  projectId: string;
  mine: RequestDraft;
  /** Null when someone deleted or moved the request. */
  theirs: RequestDraft | null;
  onReview: () => void;
  onTakeTheirs: () => void;
  onKeepMine: () => void;
}

export function ConflictDialog({ projectId, mine, theirs, ...actions }: ConflictDialogProps) {
  const differences = theirs === null ? [] : rows.filter(([, read]) => read(mine) !== read(theirs));
  return (
    <Modal size="wide" title="Someone else saved this request" onClose={actions.onReview}>
      <div className="modal-body">
        <p>Nothing was overwritten, and your changes are still in the form.</p>
        <LastUpdate projectId={projectId} />
        {theirs === null ? (
          <p className="mt-3">The request was removed or moved while you were editing.</p>
        ) : differences.length === 0 ? (
          <p className="mt-3">The differences are in details this summary does not show.</p>
        ) : (
          <table className="compare mt-3">
            <thead>
              <tr>
                <th>Field</th>
                <th>Your changes</th>
                <th>Server version</th>
              </tr>
            </thead>
            <tbody>
              {differences.map(([label, read]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td dir="auto">{read(mine) || 'Not set'}</td>
                  <td dir="auto">{read(theirs) || 'Not set'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <footer className="modal-foot justify-end">
        <button type="button" className="button" onClick={actions.onReview}>
          Cancel and review
        </button>
        <button type="button" className="button" onClick={actions.onTakeTheirs}>
          Use server version (discard mine)
        </button>
        <button type="button" className="button button-danger" onClick={actions.onKeepMine}>
          Use my version (overwrite)
        </button>
      </footer>
    </Modal>
  );
}
