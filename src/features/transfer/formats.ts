import type { ExportFormat, ImportFormat } from '@/entities/transfer/transferGateway';

export const importFormatLabels: Readonly<Record<ImportFormat, string>> = {
  'openapi-yaml': 'OpenAPI (YAML)',
  'openapi-json': 'OpenAPI (JSON)',
  curl: 'cURL command',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
  'tapa-archive': 'TAPA archive',
};

export const exportFormatLabels: Readonly<Record<ExportFormat, string>> = {
  'openapi-json': 'OpenAPI (JSON)',
  'openapi-yaml': 'OpenAPI (YAML)',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
};

/** A TAPA archive is a JSON object with a list of collections and a list of requests. */
function isTapaArchive(content: string): boolean {
  try {
    const parsed: unknown = JSON.parse(content);
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      'collections' in parsed &&
      Array.isArray(parsed.collections) &&
      'requests' in parsed &&
      Array.isArray(parsed.requests)
    );
  } catch {
    return false;
  }
}

export function guessFormat(fileName: string, content: string): ImportFormat | null {
  const name = fileName.toLowerCase();
  if (name.endsWith('.tapa')) return 'tapa-archive';
  if (name.endsWith('.yaml') || name.endsWith('.yml')) return 'openapi-yaml';
  if (!name.endsWith('.json')) return null;
  if (isTapaArchive(content)) return 'tapa-archive';
  const postman = content.includes('"_postman_id"') || content.includes('getpostman.com');
  return postman ? 'postman-collection' : 'openapi-json';
}
