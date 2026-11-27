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

export async function copyText(text: string, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    // Clipboard access can be refused, for instance on a plain-http host.
    toast('Could not copy. Select the text and copy it yourself.');
  }
}
