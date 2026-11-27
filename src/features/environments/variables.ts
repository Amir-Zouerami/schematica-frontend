import type {
  Environment,
  EnvironmentInput,
  Variable,
  VariableInput,
} from '@/entities/environment/environmentGateway';
import type { EnvEntry } from '@/features/environments/envFile';

/** A stored variable as it is written back. Leaving the value out keeps a secret as it is. */
export const keep = ({ key, value, enabled, secret, description }: Variable): VariableInput => ({
  key,
  enabled,
  secret,
  description,
  ...(value === null ? {} : { value }),
});

export const withVariables = (
  environment: Environment,
  variables: VariableInput[],
): EnvironmentInput => ({
  name: environment.name,
  description: environment.description,
  variables,
});

export interface ImportCounts {
  created: number;
  updated: number;
  unchanged: number;
}

/** Adds the entries of a `.env` file, new ones as secrets. */
export function mergeEntries(
  variables: readonly Variable[],
  entries: readonly EnvEntry[],
): { variables: VariableInput[]; counts: ImportCounts } {
  const counts = { created: 0, updated: 0, unchanged: 0 };
  const merged = variables.map(keep);
  for (const entry of entries) {
    const at = variables.findIndex((variable) => variable.key === entry.key);
    const existing = merged[at];
    if (existing === undefined) {
      merged.push({
        ...entry,
        enabled: true,
        secret: true,
        description: 'Imported via .env',
      });
      counts.created += 1;
    } else if (variables[at]?.value === entry.value) {
      counts.unchanged += 1;
    } else {
      // A stored secret is never sent back to compare with, so it counts as updated.
      merged[at] = { ...existing, value: entry.value };
      counts.updated += 1;
    }
  }
  return { variables: merged, counts };
}
