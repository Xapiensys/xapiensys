export async function clipRequest(key: string, task: object, signal?: AbortSignal) {
  const response = await fetch('/api/equipo/clip', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key, task }),
    signal: signal ?? null,
  });
  const value = await response.json();
  if (!response.ok) throw Error(value.error || 'No se pudo consultar fal.');
  return value;
}
export async function waitForClip(
  id: string,
  key: string,
  signal: AbortSignal,
  say: (message: string) => void,
) {
  for (let n = 0; n < 120; n++) {
    signal.throwIfAborted();
    const { state, url } = await clipRequest(key, { id }, signal);
    if (url) {
      say('Descargando el clip de fal…');
      const response = await fetch(url, {
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
      });
      if (!response.ok) throw Error('No se descargó el clip. Prueba a recuperar el encargo.');
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith('video/'))
        throw Error('El archivo recibido no es un video.');
      return blob;
    }
    say(
      (state === 'IN_QUEUE' ? 'En cola' : 'Generando movimiento') +
        ' · fal · ' +
        id.slice(0, 8) +
        ' · Puedes detener la espera y recuperar el clip después.',
    );
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', abort);
        resolve();
      }, 5000);
      function abort() {
        clearTimeout(timer);
        reject(Error('Espera detenida.'));
      }
      signal.addEventListener('abort', abort, { once: true });
    });
  }
  throw Error('La generación continúa en fal. Recupera el clip más tarde.');
}
