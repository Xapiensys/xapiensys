/**
 * Evolución del hero: primate → homínido → humano → cyborg → androide.
 * Cada etapa es una imagen apilada; la transición es un barrido de luz (máscara + línea cian).
 * Las etapas 2..5 se descargan en segundo plano después del contenido (data-srcset → srcset).
 * Termina en el androide y se queda ahí; los botones permiten saltar de etapa, pausar o repetir.
 */

const HOLD_FIRST = 2600;
const HOLD = 3200;
const SWEEP = 1500;

export function mountEvolution(root: HTMLElement, signal: AbortSignal): void {
  const layers = [...root.querySelectorAll<HTMLImageElement>('[data-stage]')];
  const ticks = [...root.querySelectorAll<HTMLButtonElement>('[data-stage-go]')];
  const label = root.querySelector<HTMLElement>('[data-stage-label]');
  const count = root.querySelector<HTMLElement>('[data-stage-count]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-evo-toggle]');
  if (layers.length < 2) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Portada en su etapa final. El visitante puede reproducir la evolución desde el inicio.
  let current = Math.max(
    0,
    layers.findIndex((layer) => layer.classList.contains('is-active')),
  );
  let timer = 0;
  let playing = !reduced && current < layers.length - 1;
  const last = layers.length - 1;

  const loadLayer = (img: HTMLImageElement): Promise<void> => {
    const srcset = img.dataset.srcset;
    if (srcset) {
      img.srcset = srcset;
      delete img.dataset.srcset;
    }
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return img.decode().catch(() => undefined);
  };

  const render = () => {
    const name = layers[current]?.dataset.name ?? '';
    if (label) label.textContent = name;
    if (count)
      count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(layers.length).padStart(2, '0')}`;
    root.style.setProperty('--evo-progress', String(current / last));
    ticks.forEach((tick, i) => {
      tick.toggleAttribute('data-done', i <= current);
      tick.setAttribute('aria-current', i === current ? 'step' : 'false');
    });
    if (toggle) {
      const state = current === last && !playing ? 'replay' : playing ? 'pause' : 'play';
      toggle.dataset.state = state;
      toggle.setAttribute(
        'aria-label',
        state === 'replay'
          ? 'Repetir la evolución'
          : state === 'pause'
            ? 'Pausar la evolución'
            : 'Reanudar la evolución',
      );
    }
  };

  const show = async (index: number, animate = true) => {
    if (index === current || index < 0 || index > last) return;
    const next = layers[index];
    const prev = layers[current];
    if (!next || !prev) return;
    await loadLayer(next);
    if (signal.aborted) return;
    layers.forEach((layer) => layer.classList.remove('is-entering', 'is-leaving'));
    const forward = index > current;
    current = index;
    root.dataset.direction = forward ? 'forward' : 'back';
    if (animate && !reduced) {
      // Reinicia la animación del barrido aunque se repita la misma clase.
      void next.offsetWidth;
      next.classList.add('is-entering');
      prev.classList.add('is-leaving');
      root.classList.remove('is-sweeping');
      void root.offsetWidth;
      root.classList.add('is-sweeping');
    }
    layers.forEach((layer, i) => layer.classList.toggle('is-active', i === index));
    render();
  };

  const schedule = (delay: number) => {
    clearTimeout(timer);
    if (!playing) return;
    timer = window.setTimeout(async () => {
      if (current >= last) {
        playing = false;
        render();
        return;
      }
      await show(current + 1);
      if (current >= last) {
        playing = false;
        render();
      } else schedule(HOLD + SWEEP);
    }, delay);
  };

  ticks.forEach((tick, i) =>
    tick.addEventListener(
      'click',
      () => {
        playing = false;
        clearTimeout(timer);
        void show(i);
        render();
      },
      { signal },
    ),
  );

  toggle?.addEventListener(
    'click',
    async () => {
      if (toggle.dataset.state === 'replay') {
        playing = true;
        await show(0);
        schedule(HOLD_FIRST);
      } else if (playing) {
        playing = false;
        clearTimeout(timer);
      } else {
        playing = true;
        schedule(600);
      }
      render();
    },
    { signal },
  );

  // Pausa cuando la pestaña o el hero no se ven: al volver, sigue donde quedó.
  const io = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) clearTimeout(timer);
    else if (playing) schedule(HOLD / 2);
  });
  io.observe(root);
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    io.disconnect();
  });

  render();

  // Precarga de las etapas siguientes cuando el navegador está libre.
  const preload = () => {
    if (signal.aborted) return;
    void Promise.all(layers.filter((_, i) => i !== current).map(loadLayer)).then(() =>
      root.classList.add('is-loaded'),
    );
  };
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 2500 });
  else setTimeout(preload, 800);

  if (playing) schedule(HOLD_FIRST);
}
