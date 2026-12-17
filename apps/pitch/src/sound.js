let ctx, gain, loop;
export function sound(enabled) {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext();
  clearInterval(loop);
  if (gain) {
    const old = gain;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => old.disconnect(), 600);
  }
  if (!enabled) return;
  ctx.resume();
  gain = ctx.createGain();
  gain.gain.value = 0.15;
  gain.connect(ctx.destination);
  let i = 0;
  function chord() {
    const notes = [
      [146.83, 220, 277.18, 329.63],
      [123.47, 185, 220, 293.66],
      [98, 146.83, 220, 246.94],
      [110, 164.81, 220, 277.18],
    ][i++ % 4];
    notes.forEach((freq, j) => {
      tone(freq, ctx.currentTime + j * 0.18, 5, 0.09);
      tone(freq * 2, ctx.currentTime + j * 0.68, 2.6, 0.052);
    });
  }
  chord();
  loop = setInterval(chord, 3400);
}
function tone(freq, t, d, v) {
  const osc = ctx.createOscillator(),
    env = ctx.createGain();
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(v, t + d * 0.18);
  env.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(env).connect(gain);
  osc.start(t);
  osc.stop(t + d);
}
export function chime() {
  if (gain) [659.26, 880].forEach((freq, i) => tone(freq, ctx.currentTime + i * 0.09, 0.7, 0.2));
}
