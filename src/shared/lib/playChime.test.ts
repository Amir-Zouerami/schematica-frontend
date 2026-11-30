import { afterEach, describe, expect, it, vi } from 'vitest';

const made: FakeAudioContext[] = [];

const silent = () => ({
  gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
  frequency: { value: 0 },
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
});

class FakeAudioContext {
  currentTime = 0;
  destination = {};
  resumed = 0;
  tones = 0;
  constructor() {
    made.push(this);
  }
  resume() {
    this.resumed += 1;
    return Promise.resolve();
  }
  createGain() {
    return silent();
  }
  createOscillator() {
    this.tones += 1;
    return silent();
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('the notification sound', () => {
  // Safari lets sound start only from a context created or resumed while a tap is being handled.
  it('is prepared by the first tap and played through that same context', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const { playChime, prepareChimeOnFirstTap } = await import('@/shared/lib/playChime');
    const page = new EventTarget();

    prepareChimeOnFirstTap(page);
    expect(made).toHaveLength(0);
    page.dispatchEvent(new Event('pointerup'));
    page.dispatchEvent(new Event('pointerup'));
    expect(made.map((context) => context.resumed)).toEqual([1]);

    playChime();
    playChime();
    expect(made.map((context) => context.tones)).toEqual([4]);
  });
});
