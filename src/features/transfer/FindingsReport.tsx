import type { Finding } from '@/entities/document/documentGateway';

import { groupFindings, summarizeByCode } from '@/features/transfer/groupFindings';

const sections = [
  ['structure', 'Problems that stop the import', null],
  [
    'spec',
    'Differences from the OpenAPI specification',
    'The document can still be imported and edited. Projects set to strict validation reject these.',
  ],
  [
    'style',
    'Suggestions to improve the document',
    'Advice for better docs, such as missing summaries or tags. These never block an import.',
  ],
] as const;

/** What the validator found, saying what would need fixing and what is only advice. */
export function FindingsReport({ findings }: { findings: readonly Finding[] }) {
  if (findings.length === 0)
    return <p className="hint-text">No findings. This document is clean.</p>;
  const groups = groupFindings(findings);

  return (
    <div className="stack">
      {sections.map(([category, title, note]) =>
        groups[category].length === 0 ? null : (
          <section key={category}>
            <h3 className={category === 'structure' ? 'error-text' : 'font-semibold'}>
              {title} ({groups[category].length})
            </h3>
            {note === null ? null : <p className="hint-text">{note}</p>}
            <ul>
              {summarizeByCode(groups[category]).map((rule) => (
                <li key={rule.code} className="member items-start">
                  <span className="tag">{rule.count}×</span>
                  <span className="min-w-0 break-words">
                    <code className="hint-text">{rule.code}</code>
                    <span className="block">{rule.message}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
