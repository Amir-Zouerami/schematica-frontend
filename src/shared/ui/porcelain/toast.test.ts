import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyWhenRead } from '@/shared/ui/porcelain/toast';

/** The few things the toast touches, which the test runner has no page to provide. */
function page(clipboard: object) {
  const shown: string[] = [];
  vi.stubGlobal('document', {
    querySelector: () => null,
    createElement: () => ({ dataset: {}, setAttribute: () => undefined, textContent: '' }),
    body: { appendChild: (element: { textContent: string }) => shown.push(element.textContent) },
  });
  vi.stubGlobal('window', { setTimeout: () => 0 });
  vi.stubGlobal('navigator', { clipboard });
  return shown;
}

class FakeClipboardItem {
  constructor(readonly data: Record<string, Promise<Blob>>) {}
}

afterEach(() => vi.unstubAllGlobals());

describe('copying something that has to be fetched first', () => {
  // Safari refuses a clipboard write made after the tap that asked for it has been handled.
  it('starts the write at once and hands it the value when it arrives', async () => {
    const written: Promise<Blob>[] = [];
    const shown = page({
      write: async ([item]: [FakeClipboardItem]) => {
        written.push(item.data['text/plain'] ?? Promise.reject(new Error('no text')));
        await written[0];
      },
    });
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    let arrive: (value: string) => void = () => undefined;

    const copying = copyWhenRead(new Promise<string>((resolve) => (arrive = resolve)));
    expect(written).toHaveLength(1);

    arrive('s3cret');
    await copying;
    expect(await (await written[0])?.text()).toBe('s3cret');
    expect(shown).toEqual(['Copied']);
  });

  it('says nothing when the value could not be read; the reason is shown elsewhere', async () => {
    const shown = page({
      write: async ([item]: [FakeClipboardItem]) => void (await item.data['text/plain']),
    });
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);

    await copyWhenRead(Promise.resolve(null));

    expect(shown).toEqual([]);
  });

  it('writes the text afterwards where ClipboardItem does not exist', async () => {
    const written: string[] = [];
    const shown = page({
      writeText: (text: string) => Promise.resolve(void written.push(text)),
    });
    vi.stubGlobal('ClipboardItem', undefined);

    await copyWhenRead(Promise.resolve('s3cret'));

    expect(written).toEqual(['s3cret']);
    expect(shown).toEqual(['Copied']);
  });
});
