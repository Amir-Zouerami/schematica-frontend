import type { Finding } from '@/features/imports/api/importSchemas';

export interface FindingGroups {
  /** The file cannot be used as it is. */
  structure: readonly Finding[];
  /** The file breaks the OpenAPI specification but can still be worked with. */
  spec: readonly Finding[];
  /** Documentation advice that never blocks anything. */
  style: readonly Finding[];
}

/** Splits findings by what they mean, so the screen can say what matters and what is only advice. */
export function groupFindings(findings: readonly Finding[]): FindingGroups {
  return {
    structure: findings.filter((finding) => finding.category === 'structure'),
    spec: findings.filter((finding) => finding.category === 'spec'),
    style: findings.filter((finding) => finding.category === 'style'),
  };
}

/** Counts findings per rule code, most frequent first, so a thousand repeats read as one line. */
export function summarizeByCode(
  findings: readonly Finding[],
): readonly { code: string; message: string; count: number }[] {
  const byCode = new Map<string, { code: string; message: string; count: number }>();
  for (const finding of findings) {
    const entry = byCode.get(finding.code);
    if (entry === undefined)
      byCode.set(finding.code, { code: finding.code, message: finding.message, count: 1 });
    else entry.count += 1;
  }
  return [...byCode.values()].sort(
    (left, right) => right.count - left.count || left.code.localeCompare(right.code),
  );
}
