/**
 * Oferta de fundador: el HTML sale con el precio de lanzamiento y aquí se comprueba, en el navegador,
 * que siga vigente. Con el cupo lleno, cada bloque muestra su texto de precio normal.
 */
const checked = new Map<string, Promise<boolean>>();

/** `true` solo si la app confirma que ya no quedan cupos; ante la duda se mantiene lo publicado. */
const isSoldOut = (feed: string): Promise<boolean> => {
  const known = checked.get(feed);
  if (known) return known;
  const request = fetch(feed)
    .then(async (res) => {
      if (!res.ok) return false;
      const data: unknown = await res.json();
      return (
        typeof data === 'object' && data !== null && 'fundador' in data && data.fundador === null
      );
    })
    .catch(() => false);
  checked.set(feed, request);
  return request;
};

export function refreshFounderOffers(signal: AbortSignal): void {
  document.querySelectorAll<HTMLElement>('[data-founder-feed]').forEach((block) => {
    const feed = block.dataset.founderFeed;
    if (!feed) return;
    void isSoldOut(feed).then((soldOut) => {
      if (!soldOut || signal.aborted) return;
      block.querySelectorAll<HTMLElement>('[data-founder-on]').forEach((el) => (el.hidden = true));
      block
        .querySelectorAll<HTMLElement>('[data-founder-off]')
        .forEach((el) => (el.hidden = false));
    });
  });
}
