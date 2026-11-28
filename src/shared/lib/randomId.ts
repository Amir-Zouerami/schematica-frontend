/**
 * A random identifier that also works over plain HTTP on a host name, where `crypto.randomUUID`
 * does not exist but a self-hosted server may well be reached.
 */
export function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
