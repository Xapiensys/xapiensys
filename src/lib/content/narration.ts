/** Solo los índices consecutivos al comienzo de una lista y la dirección explícita quedan fuera de la voz. */
export function narration(script: string) {
  const lines = script
    .replace(/\[(?:INICIO|FIN) REEL \d+\]|\[(?:plano|titulo|voz|musica):[^\]\n]+\]/gi, '')
    .replace(/^[ \t]*\(En pantalla:.*\)[ \t]*$/gim, '');
  const list = [...lines.matchAll(/^[ \t]*(\d{1,3})[.)][ \t]+/gm)];
  return (
    list.length > 1 && list.every((m, i) => Number(m[1]) === i + 1)
      ? lines.replace(/^[ \t]*\d{1,3}[.)][ \t]+/gm, '')
      : lines
  ).trim();
}

export const captionGroups = (line: string) =>
  line
    .trim()
    .split(/\s+/)
    .reduce<string[]>((groups, w) => {
      const current = groups.at(-1);
      if (
        !current ||
        current.length + w.length > 39 ||
        current.split(' ').length >= 6 ||
        /[!?….,]$/.test(current)
      )
        groups.push(w);
      else groups[groups.length - 1] = current + ' ' + w;
      return groups;
    }, []);
export function cues(line: string, seconds: number) {
  const groups = captionGroups(line);
  const weights = groups.map((group) => group.length + (/[.?!…]$/.test(group) ? 5 : 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  return groups.map((text, i) => {
    const start = t;
    t += (seconds * weights[i]!) / sum;
    return { start, end: i === groups.length - 1 ? seconds : t, text };
  });
}
export function subtitles(shots: { line: string; seconds: number }[]) {
  let n = 0,
    t = 0;
  const stamp = (s: number) =>
    new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',');
  return shots
    .map((shot) => {
      const chunk = cues(shot.line, shot.seconds)
        .map((c) => [++n, stamp(t + c.start) + ' --> ' + stamp(t + c.end), c.text, ''].join('\n'))
        .join('\n');
      t += shot.seconds;
      return chunk;
    })
    .join('\n');
}
