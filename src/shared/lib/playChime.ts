/** A short two-note sound, generated so no audio file has to be shipped. */
export function playChime() {
  try {
    const context = new AudioContext();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.4);
    gain.connect(context.destination);
    [660, 880].forEach((frequency, index) => {
      const tone = context.createOscillator();
      tone.frequency.value = frequency;
      tone.connect(gain);
      tone.start(context.currentTime + index * 0.12);
      tone.stop(context.currentTime + 0.4);
    });
    window.setTimeout(() => void context.close(), 600);
  } catch {
    // Browsers may refuse sound before the person has interacted with the page.
  }
}
