/**
 * Reproduce los casos de `SalesStage.astro`. Cada mensaje del cliente entra; el asistente
 * «escribe» y responde; el panel «Así decide» se actualiza con lo que hizo en esa respuesta; al
 * final sale la tarjeta de resultado. `auto` encadena los casos mientras la escena siga activa.
 */
import type { SalesCase } from '@/lib/pitch/salesCases';

export function startSales(
  root: HTMLElement,
  opts: { speed: number; auto: boolean; reduced: boolean },
): () => void {
  const cases = JSON.parse(
    root.querySelector('[data-xs-cases]')?.textContent ?? '[]',
  ) as SalesCase[];
  const msgs = root.querySelector<HTMLOListElement>('[data-xs-msgs]')!;
  const title = root.querySelector<HTMLElement>('[data-xs-title]')!;
  const time = root.querySelector<HTMLElement>('[data-xs-time]')!;
  const status = root.querySelector<HTMLElement>('[data-xs-status]')!;
  const result = root.querySelector<HTMLElement>('[data-xs-result]')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-xs-case]')];
  const brain = Object.fromEntries(
    [...root.querySelectorAll<HTMLElement>('[data-brain]')].map((li) => [li.dataset.brain!, li]),
  ) as Record<'intent' | 'source' | 'action' | 'result', HTMLElement>;
  let timers: number[] = [];
  let index = 0;
  const later = (ms: number, fn: () => void) =>
    timers.push(window.setTimeout(fn, opts.reduced ? 0 : ms / opts.speed));

  const setBrain = (key: keyof typeof brain, text: string) => {
    const li = brain[key];
    const b = li.querySelector('b')!;
    b.textContent = text;
    li.classList.remove('is-flash');
    void li.offsetWidth;
    li.classList.add('is-on', 'is-flash');
  };
  const clockAdd = (hhmm: string, add: number) => {
    const [h, m] = hhmm.split(':').map(Number) as [number, number];
    const t = (h * 60 + m + add) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  };

  function play(i: number) {
    timers.forEach(clearTimeout);
    timers = [];
    index = i;
    const c = cases[i]!;
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
    title.classList.add('is-swap');
    later(260, () => {
      title.textContent = c.title;
      title.classList.remove('is-swap');
    });
    time.textContent = c.time;
    msgs.replaceChildren();
    result.classList.remove('is-on');
    for (const li of Object.values(brain)) {
      li.classList.remove('is-on', 'is-flash');
      li.querySelector('b')!.textContent = '—';
    }
    status.textContent = 'en línea';
    status.classList.remove('is-typing');

    let t = 500;
    c.messages.forEach((m, k) => {
      const words = m.text.split(/\s+/).length;
      const stamp = clockAdd(c.time, Math.floor(k / 2));
      if (m.from === 'bot') {
        let typing: HTMLLIElement | null = null;
        later(t, () => {
          status.textContent = 'escribiendo…';
          status.classList.add('is-typing');
          typing = document.createElement('li');
          typing.className = 'typing';
          typing.setAttribute('aria-hidden', 'true');
          typing.innerHTML = '<i></i><i></i><i></i>';
          msgs.append(typing);
          if (m.brain) setBrain('intent', m.brain.intent);
        });
        t += 500;
        if (m.brain) later(t, () => setBrain('source', m.brain!.source));
        t += Math.min(1700, 500 + words * 30);
        later(t, () => {
          typing?.remove();
          status.textContent = 'en línea';
          status.classList.remove('is-typing');
          msgs.append(bubble(m.text, 'out', stamp, m.tag));
          if (m.brain) setBrain('action', m.brain.action);
        });
        t += 1500;
      } else {
        later(t, () => msgs.append(bubble(m.text, 'in', stamp)));
        t += Math.min(2400, 900 + words * 55);
      }
    });
    later(t, () => {
      result.dataset.kind = c.result.kind;
      result.querySelector('[data-xs-result-title]')!.textContent = c.result.title;
      result.querySelector('[data-xs-result-text]')!.textContent = c.result.text;
      result.classList.add('is-on');
      setBrain('result', c.result.title);
    });
    if (opts.auto) later(t + 3200, () => play((index + 1) % cases.length));
  }

  function bubble(text: string, side: 'in' | 'out', stamp: string, tag?: string) {
    const li = document.createElement('li');
    li.className = `m m-${side}`;
    li.append(text);
    if (tag) {
      const s = document.createElement('small');
      s.textContent = tag;
      li.append(s);
    }
    const tm = document.createElement('time');
    tm.textContent = stamp;
    li.append(tm);
    return li;
  }

  const onTab = (e: Event) => {
    const id = (e.currentTarget as HTMLElement).dataset.xsCase;
    const i = cases.findIndex((c) => c.id === id);
    if (i >= 0) play(i);
  };
  tabs.forEach((t) => t.addEventListener('click', onTab));
  play(0);
  return () => {
    timers.forEach(clearTimeout);
    tabs.forEach((t) => t.removeEventListener('click', onTab));
  };
}
