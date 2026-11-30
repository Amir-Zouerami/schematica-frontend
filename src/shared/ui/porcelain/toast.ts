/** One short confirmation at a time, such as "Copied". */
export function toast(message: string) {
  document.querySelector('[data-toast]')?.remove();
  const element = document.createElement('div');
  element.dataset['toast'] = '';
  element.setAttribute('role', 'status');
  element.textContent = message;
  element.className =
    'fixed bottom-[70px] left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-[var(--strong)] px-4 py-2 text-[0.9em] font-semibold text-[var(--bg)] shadow-[var(--float)]';
  document.body.appendChild(element);
  window.setTimeout(() => element.remove(), 1900);
}

// Clipboard access can be refused, for instance on a plain-http host.
const copyFailed = 'Could not copy. Select the text and copy it yourself.';

export async function copyText(text: string, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast(copyFailed);
  }
}

/**
 * Copies a value that is still being fetched; call it straight from the click. Safari only allows a
 * write begun while the click is being handled, so it is begun now and given the value later. Null
 * means the value could not be read, which whoever fetched it reports.
 */
export async function copyWhenRead(pending: Promise<string | null>) {
  if (typeof ClipboardItem === 'undefined' || navigator.clipboard?.write === undefined) {
    const value = await pending;
    if (value !== null) await copyText(value);
    return;
  }
  const blob = pending.then((value) => {
    if (value === null) throw new Error('nothing to copy');
    return new Blob([value], { type: 'text/plain' });
  });
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    toast('Copied');
  } catch {
    if ((await pending) !== null) toast(copyFailed);
  }
}
