import type { LintPolicy } from '@/features/projects/api/projectSchemas';

export const lintPolicyOptions: readonly {
  value: LintPolicy;
  label: string;
  description: string;
}[] = [
  {
    value: 'warn',
    label: 'Warn (recommended)',
    description: 'Every finding is shown, and only files Schematica cannot use are rejected.',
  },
  {
    value: 'strict',
    label: 'Strict',
    description:
      'Also rejects files that break the OpenAPI specification. Missing summaries or tags never block.',
  },
  {
    value: 'off',
    label: 'Off',
    description: 'Hides rule findings. Only files Schematica cannot use are rejected.',
  },
];
