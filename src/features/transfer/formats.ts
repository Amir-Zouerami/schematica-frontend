import type { ExportFormat, ImportFormat } from '@/entities/transfer/transferGateway';

export const importFormatLabels: Readonly<Record<ImportFormat, string>> = {
  'openapi-yaml': 'OpenAPI (YAML)',
  'openapi-json': 'OpenAPI (JSON)',
  curl: 'cURL command',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
};

export const exportFormatLabels: Readonly<Record<ExportFormat, string>> = {
  'openapi-json': 'OpenAPI (JSON)',
  'openapi-yaml': 'OpenAPI (YAML)',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
};

export function guessFormat(fileName: string, content: string): ImportFormat | null {
  const name = fileName.toLowerCase();
  if (name.endsWith('.yaml') || name.endsWith('.yml')) return 'openapi-yaml';
  if (!name.endsWith('.json')) return null;
  const postman = content.includes('"_postman_id"') || content.includes('getpostman.com');
  return postman ? 'postman-collection' : 'openapi-json';
}
