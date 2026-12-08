/**
 * Markdown mínimo (títulos, tablas, listas, citas, negrita, código y enlaces) para textos propios
 * del panel. Escapa todo antes de dar formato: el resultado es seguro para `set:html`.
 */
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(
      /\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>',
    );
}

const row = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

export function miniMd(src: string): string {
  const L = src.split('\n');
  let h = '';
  let i = 0;
  while (i < L.length) {
    const l = L[i]!;
    if (/^```/.test(l)) {
      let b = '';
      i++;
      while (i < L.length && !/^```/.test(L[i]!)) b += `${L[i++]}\n`;
      i++;
      h += `<pre><code>${esc(b)}</code></pre>`;
      continue;
    }
    if (/^#{1,4} /.test(l)) {
      const n = Math.min(4, l.match(/^#+/)![0].length + 1);
      h += `<h${n}>${inline(l.replace(/^#+ /, ''))}</h${n}>`;
      i++;
      continue;
    }
    if (l.trim().startsWith('|') && /^\|[\s|:-]+\|$/.test((L[i + 1] ?? '').trim())) {
      const hd = row(l);
      i += 2;
      let b = '';
      while (i < L.length && L[i]!.trim().startsWith('|'))
        b += `<tr>${row(L[i++]!)
          .map((c) => `<td>${inline(c)}</td>`)
          .join('')}</tr>`;
      h += `<div class="scroll"><table><thead><tr>${hd.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table></div>`;
      continue;
    }
    if (/^> ?/.test(l)) {
      let b = '';
      while (i < L.length && /^> ?/.test(L[i]!)) b += `${L[i++]!.replace(/^> ?/, '')} `;
      h += `<blockquote>${inline(b)}</blockquote>`;
      continue;
    }
    if (/^\s*([-*]|\d+\.) /.test(l)) {
      let b = '';
      while (i < L.length && /^\s*([-*]|\d+\.) /.test(L[i]!))
        b += `<li>${inline(L[i++]!.replace(/^\s*([-*]|\d+\.) (\[[ x]\] )?/, ''))}</li>`;
      h += `<ul>${b}</ul>`;
      continue;
    }
    if (!l.trim()) {
      i++;
      continue;
    }
    let p = '';
    while (i < L.length && L[i]!.trim() && !/^(#|\||>|```|\s*([-*]|\d+\.) )/.test(L[i]!))
      p += `${L[i++]} `;
    h += `<p>${inline(p)}</p>`;
  }
  return h;
}
