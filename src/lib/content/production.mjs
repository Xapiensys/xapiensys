// Contrato de transporte compartido por la página y el ejecutable descargable.
export function productionJob({ video, draft, n, title, text, mode, version, maxCalls }) {
  if (
    ![1, 2].includes(version) ||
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
  if (version === 2 && (!Number.isInteger(maxCalls) || maxCalls < 0 || maxCalls > 40))
    throw Error('Límite de consultas inválido.');
  return { version, video, draft, n, title, text, mode, ...(version === 2 ? { maxCalls } : {}) };
}
export async function productionId(job) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify({ ...productionJob(job), maxCalls: undefined })),
  );
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
}

export function scenes(text) {
  const clean = text
    .replace(/^\s*\(En pantalla:.*\)\s*$/gim, '')
    .replace(/\[(INICIO|FIN) REEL \d+\]/gi, '')
    .replace(/^\d+\.\s+/gm, '');
  const parts = [];
  for (const para of clean.split(/\n\s*\n/)) {
    let current = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (word.length > 42) throw Error('Abrevia enlaces o palabras de más de 42 caracteres.');
      if (current.length + word.length > 300 || (current.length > 145 && /[.!?]$/.test(current))) {
        parts.push(current);
        current = '';
      }
      current = (current + ' ' + word).trim();
    }
    if (current) parts.push(current);
  }
  if (!parts.length || parts.length > 150) throw Error('Usa entre 1 y 150 bloques narrables.');
  return parts;
}

export function storyboard(text) {
  const shots = [];
  for (const block of text.trim().split(/\n\s*\n/)) {
    const shot = {};
    const clean = block.replace(/\[(plano|voz|titulo):([^\]\n]+)\]/gi, (_, key, value) => {
      key = key.toLowerCase();
      if (
        shot[key] ||
        (key === 'titulo' ? !value.trim() || value.length > 44 : !/^[a-z0-9-]{1,40}$/.test(value))
      )
        throw Error('Revisa las etiquetas del plano y la voz.');
      shot[key] = value;
      return '';
    });
    if (/\[(plano|voz|titulo):/i.test(clean)) throw Error('Etiqueta de escena incompleta.');
    if (
      !clean
        .replace(/\[(INICIO|FIN) REEL \d+\]/gi, '')
        .replace(/^\s*\(En pantalla:.*\)\s*$/gim, '')
        .trim()
    ) {
      if (Object.keys(shot).length) throw Error('Escribe la narración junto a las etiquetas.');
      continue;
    }
    const pieces = scenes(clean);
    if (pieces.length > 1 && Object.keys(shot).length)
      throw Error('Acorta el párrafo que lleva etiquetas.');
    for (const part of pieces) shots.push({ ...shot, text: part });
  }
  if (!shots.length || shots.length > 150) throw Error('Usa entre 1 y 150 escenas.');
  return shots;
}

export const batchSize = 8;
export function estimate(text) {
  const shots = storyboard(text.replace(/^\s*\[musica:[a-z0-9-]{1,40}\]/i, ''));
  const words = shots.reduce((sum, s) => sum + s.text.split(/\s+/).length, 0);
  return {
    total: shots.length,
    blocks: Math.ceil(shots.length / batchSize),
    seconds: Math.ceil((words * 60) / 150),
    gb: Math.ceil(20 + text.length * 0.0012) / 10,
  };
}
