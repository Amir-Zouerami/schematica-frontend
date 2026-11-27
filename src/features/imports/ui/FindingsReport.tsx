import type { Finding } from '@/features/imports/api/importSchemas';

import { groupFindings, summarizeByCode } from '@/features/imports/model/groupFindings';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';

interface FindingsReportProps {
  findings: readonly Finding[];
}

/**
 * Explains what the validator found in plain terms: what would need fixing, and what is only advice
 * that never stops an import.
 */
export function FindingsReport({ findings }: FindingsReportProps) {
  if (findings.length === 0)
    return <Alert tone="success">No findings. This document is clean.</Alert>;

  const groups = groupFindings(findings);
  return (
    <div className="space-y-4">
      {groups.structure.length > 0 ? (
        <FindingList
          title="Problems that stop the import"
          tone="danger"
          findings={groups.structure}
        />
      ) : null}
      {groups.spec.length > 0 ? (
        <FindingList
          title="Differences from the OpenAPI specification"
          tone="warning"
          findings={groups.spec}
          note="The document can still be imported and edited. Projects set to strict validation reject these."
        />
      ) : null}
      {groups.style.length > 0 ? (
        <FindingList
          title="Suggestions to improve the document"
          tone="info"
          findings={groups.style}
          note="Advice for better docs, such as missing summaries or tags. These never block an import."
        />
      ) : null}
    </div>
  );
}

interface FindingListProps {
  title: string;
  tone: 'danger' | 'warning' | 'info';
  findings: readonly Finding[];
  note?: string;
}

function FindingList({ title, tone, findings, note }: FindingListProps) {
  const rules = summarizeByCode(findings);
  return (
    <section>
      <Alert tone={tone}>
        <h4 className="font-medium">
          {title} <span className="text-muted-foreground">({findings.length})</span>
        </h4>
        {note !== undefined ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
      </Alert>
      <ul className="mt-2 divide-y rounded-xl border text-sm">
        {rules.map((rule) => (
          <li key={rule.code} className="flex items-start gap-3 px-3 py-2">
            <Badge variant="secondary" className="mt-0.5 shrink-0 font-mono">
              {rule.count}×
            </Badge>
            <div className="min-w-0">
              <code className="text-xs text-muted-foreground">{rule.code}</code>
              <p className="break-words">{rule.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
