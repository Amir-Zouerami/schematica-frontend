/** One context for the whole page, so that the one a tap allowed is the one that plays. */
let context: AudioContext | null = null;

function audio(): AudioContext {
  context ??= new AudioContext();
  // A phone suspends it again after the page has been in the background.
  void context.resume().catch(() => undefined);
  return context;
}

/** Safari allows sound only after a tap has started it. Returns how to stop waiting for one. */
export function prepareChimeOnFirstTap(page: EventTarget = window) {
  const prepare = () => {
    stop();
    try {
      audio();
    } catch {
      // No audio on this device.
    }
  };
  const stop = () => page.removeEventListener('pointerup', prepare);
  page.addEventListener('pointerup', prepare);
  return stop;
}

/** A short two-note sound, generated so no audio file has to be shipped. */
export function playChime() {
  try {
    const player = audio();
    const start = player.currentTime;
    const gain = player.createGain();
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
    gain.connect(player.destination);
    [660, 880].forEach((frequency, index) => {
      const tone = player.createOscillator();
      tone.frequency.value = frequency;
      tone.connect(gain);
      tone.start(start + index * 0.12);
      tone.stop(start + 0.4);
    });
  } catch {
    // Browsers may refuse sound before the person has interacted with the page.
  }
}
