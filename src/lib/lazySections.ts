/**
 * Portada: aplaza el maquetado de lo que está bajo el hero (secciones y pie).
 *
 * La portada móvil mide más de 20 pantallas y maquetarla entera al arrancar bloqueaba el hilo
 * principal. La clase `lazy-sections` (la pone el script del <head> solo en una carga nueva desde
 * arriba) les da `content-visibility: auto`. Aquí, ya con la página cargada, cada sección se
 * maqueta una vez en un momento libre: el navegador recuerda su alto real, y así las anclas y la
 * barra de desplazamiento son exactas. Fuera de pantalla, sus animaciones quedan en pausa.
 */
const CLASS = 'lazy-sections';
/** Las mismas piezas que el CSS de src/pages/index.astro. */
const TARGETS = 'main > section:not([data-evolution-scene]), .site-footer';

export function prepareSections(signal: AbortSignal): void {
  const root = document.documentElement;
  if (!root.classList.contains(CLASS)) return;

  const queue = [...document.querySelectorAll<HTMLElement>(TARGETS)];
  const idle = (fn: () => void) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(fn, { timeout: 1000 })
      : setTimeout(fn, 60);

  const next = () => {
    const section = queue.shift();
    if (!section || signal.aborted) return;
    section.style.contentVisibility = 'visible';
    // El alto se recuerda al terminar el cuadro; en el siguiente ya puede volver a `auto`.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        section.style.removeProperty('content-visibility');
        idle(next);
      }),
    );
  };
  if (document.readyState === 'complete') idle(next);
  else addEventListener('load', () => idle(next), { once: true, signal });

  // Al girar el teléfono los altos recordados ya no valen: se vuelve al maquetado normal.
  const width = innerWidth;
  addEventListener(
    'resize',
    () => {
      if (innerWidth !== width) root.classList.remove(CLASS);
    },
    { passive: true, signal },
  );
}
