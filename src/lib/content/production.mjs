// Contrato de transporte compartido por la página y el ejecutable descargable.
export function productionJob({ video, draft, n, title, text, mode, version }) {
  if (
    version !== 1 ||
    ![video, draft].every((x) => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)) ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 99 ||
    typeof title !== 'string' ||
    title.length > 160 ||
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 20000 ||
    !['duo', 'local'].includes(mode)
  )
    throw Error('Revisa la versión del guion y el modo de producción.');
  return { version, video, draft, n, title, text, mode };
}
export async function productionId(job) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(productionJob(job))),
  );
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
}
