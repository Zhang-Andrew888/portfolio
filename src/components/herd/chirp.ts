/** A short synthesized wheek. Silent until the Visitor turns it on. */
export function createChirp() {
  let on = false;
  let audio: AudioContext | null = null;

  const play = () => {
    if (!on) return;
    audio ??= new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.frequency.setValueAtTime(680, now);
    oscillator.frequency.exponentialRampToValueAtTime(1290, now + 0.08);
    oscillator.frequency.exponentialRampToValueAtTime(870, now + 0.18);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(now + 0.2);
  };

  return {
    play,
    /** Returns whether sound is now on. */
    toggle(): boolean {
      on = !on;
      play();
      return on;
    },
    close() {
      void audio?.close();
      audio = null;
    },
  };
}
