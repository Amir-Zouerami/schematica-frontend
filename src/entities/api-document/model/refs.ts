import type { JsonObject, JsonValue } from '@/shared/types/json';

import { asArray, asObject, asString, isObject } from '@/entities/api-document/model/json';

/** Deeper structures are cut off, which also ends schemas that refer to themselves. */
const maximumDepth = 12;

/** One part of a pointer. A `%` that starts no escape is just a `%` in a name. */
function unescapePart(part: string): string {
  let text = part;
  try {
    text = decodeURIComponent(part);
  } catch {
    // Kept as written.
  }
  return text.replaceAll('~1', '/').replaceAll('~0', '~');
}

function pointer(document: JsonObject, ref: string): JsonValue | undefined {
  if (!ref.startsWith('#/')) return undefined;
  return ref
    .slice(2)
    .split('/')
    .map((part) => unescapePart(part))
    .reduce<JsonValue | undefined>((node, part) => asObject(node)[part], document);
}

/** Follows `$ref` chains on parameters, bodies, responses and examples. */
export function dereference(document: JsonObject, value: JsonValue | undefined): JsonObject {
  let current = asObject(value);
  const seen = new Set<string>();
  for (;;) {
    const ref = asString(current['$ref']);
    if (ref === '' || seen.has(ref)) return current;
    seen.add(ref);
    current = asObject(pointer(document, ref));
  }
}

export function refName(ref: string): string {
  return ref
    .slice(ref.lastIndexOf('/') + 1)
    .replaceAll('~1', '/')
    .replaceAll('~0', '~');
}

/** JSON Schema 2020-12 lets an outer schema decide what an inner `$dynamicRef` means. */
type Anchors = ReadonlyMap<string, JsonObject>;

function withAnchors(anchors: Anchors, schema: JsonObject): Anchors {
  const declared = [schema, ...Object.values(asObject(schema['$defs'])).map(asObject)].filter(
    (candidate) => typeof candidate['$dynamicAnchor'] === 'string',
  );
  if (declared.length === 0) return anchors;
  const next = new Map(anchors);
  for (const candidate of declared) {
    const name = asString(candidate['$dynamicAnchor']);
    // The outermost declaration wins, so an anchor already in scope is kept.
    if (!next.has(name)) next.set(name, candidate);
  }
  return next;
}

/**
 * Returns the schema with references replaced by what they point to and `allOf` merged, so the rest
 * of the UI never has to chase pointers. A resolved reference keeps its name in `x-ref-name`.
 */
export function resolveSchema(
  document: JsonObject,
  value: JsonValue | undefined,
  anchors: Anchors = new Map(),
  seen: ReadonlySet<string> = new Set(),
  depth = 0,
): JsonObject {
  if (!isObject(value) || depth > maximumDepth) return {};
  const scope = withAnchors(anchors, value);
  const next = (child: JsonValue | undefined, visited = seen) =>
    resolveSchema(document, child, scope, visited, depth + 1);

  const dynamic = asString(value['$dynamicRef']);
  if (dynamic !== '') {
    const name = dynamic.slice(dynamic.indexOf('#') + 1);
    const target = scope.get(name);
    if (target !== undefined && !seen.has(`dynamic:${name}`)) {
      return next(target, new Set([...seen, `dynamic:${name}`]));
    }
  }

  const ref = asString(value['$ref']);
  if (ref !== '') {
    if (seen.has(ref)) return { type: 'object', 'x-ref-name': refName(ref) };
    const siblings = Object.fromEntries(Object.entries(value).filter(([key]) => key !== '$ref'));
    const target = next(pointer(document, ref), new Set([...seen, ref]));
    return merge({ ...target, 'x-ref-name': refName(ref) }, next(siblings));
  }

  let result: JsonObject = { ...value };
  delete result['$defs'];
  delete result['$dynamicAnchor'];
  if (isObject(value['properties'])) {
    result['properties'] = Object.fromEntries(
      Object.entries(value['properties']).map(([name, child]) => [name, next(child)]),
    );
  }
  if (value['items'] !== undefined) result['items'] = next(value['items']);
  if (isObject(value['additionalProperties'])) {
    result['additionalProperties'] = next(value['additionalProperties']);
  }
  for (const key of ['oneOf', 'anyOf'] as const) {
    if (Array.isArray(value[key])) result[key] = asArray(value[key]).map((child) => next(child));
  }
  if (Array.isArray(value['allOf'])) {
    delete result['allOf'];
    for (const part of asArray(value['allOf'])) result = merge(next(part), result);
  }
  return result;
}

function merge(base: JsonObject, extra: JsonObject): JsonObject {
  if (Object.keys(extra).length === 0) return base;
  const result: JsonObject = { ...base, ...extra };
  const properties = { ...asObject(base['properties']), ...asObject(extra['properties']) };
  if (Object.keys(properties).length > 0) result['properties'] = properties;
  const required = [...new Set([...asArray(base['required']), ...asArray(extra['required'])])];
  if (required.length > 0) result['required'] = required;
  return result;
}
