// Motivo original de tres notas. Se activa únicamente con un gesto del usuario.
export function instrument() {
  let audio: AudioContext | undefined;
  return {
    play(step = 0) {
      if (!window.AudioContext) return;
      const ctx = (audio ??= new AudioContext());
      void ctx.resume().catch(() => {});
      [293.66, 440, 587.33].forEach((hz, i) => {
        const at = ctx.currentTime + i * 0.065,
          node = ctx.createOscillator(),
          amp = ctx.createGain();
        node.frequency.value = hz * 2 ** (step / 12);
        amp.gain.setValueAtTime(0, at);
        amp.gain.linearRampToValueAtTime(0.035, at + 0.018);
        amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.65);
        node.connect(amp).connect(ctx.destination);
        node.start(at);
        node.stop(at + 0.7);
      });
    },
    close() {
      void audio?.close();
      audio = undefined;
    },
  };
}
