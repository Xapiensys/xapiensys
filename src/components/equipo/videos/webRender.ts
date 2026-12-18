import { cues } from '@/lib/content/narration';
import type { Shot, Studio } from '@/lib/content/webStudio';

async function openMedia() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('xp-studio-media', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('media');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db;
}
export async function inventory(prefix: string) {
  const db = await openMedia();
  try {
    return await new Promise<Record<string, string>>((resolve, reject) => {
      const tx = db.transaction('media', 'readonly');
      const request = tx
        .objectStore('media')
        .openCursor(IDBKeyRange.bound(prefix, prefix + '\uffff'));
      const entries: Record<string, string> = {};
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        entries[String(cursor.key)] = (cursor.value as Blob).type;
        cursor.continue();
      };
      tx.oncomplete = () => resolve(entries);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function media(id: string, value?: Blob | null): Promise<Blob | undefined> {
  const db = await openMedia();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('media', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('media');
      const op =
        value === undefined ? store.get(id) : value ? store.put(value, id) : store.delete(id);
      tx.oncomplete = () => resolve(value === undefined ? op.result : (value ?? undefined));
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  shot: Shot,
  i: number,
  t: number,
  footage: ImageBitmap | HTMLVideoElement | HTMLCanvasElement | OffscreenCanvas | null,
) {
  const { width: w, height: h } = ctx.canvas,
    unit = Math.min(w, h);
  const wide = w > h;
  const accent = i % 3 === 1 ? '#ff9070' : '#66ffdc';
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#071526');
  g.addColorStop(1, '#133f48');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (footage) {
    const fw = footage instanceof HTMLVideoElement ? footage.videoWidth : footage.width;
    const fh = footage instanceof HTMLVideoElement ? footage.videoHeight : footage.height;
    const fit = shot.framing !== 'fill';
    const scale = fit
      ? Math.min(w / fw, (h * (shot.captions === false ? 1 : 0.78)) / fh)
      : Math.max(w / fw, h / fh);
    const center = fit && shot.captions !== false ? h * 0.405 : h / 2;
    ctx.drawImage(footage, (w - fw * scale) / 2, center - (fh * scale) / 2, fw * scale, fh * scale);
    if (fit && shot.showTitle && t * shot.seconds < 1.65) {
      ctx.fillStyle = '#051121cf';
      ctx.fillRect(0, h * 0.14, w, h * 0.22);
    }
    if (!fit) {
      const shade = ctx.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, '#030c1920');
      shade.addColorStop(0.58, '#030c1900');
      shade.addColorStop(1, '#030c19ed');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    ctx.save();
    ctx.translate(w * (wide ? 0.75 : 0.5), h * (wide ? 0.42 : 0.36));
    for (let k = 0; k < 100; k++) {
      const a = (k * Math.PI) / 50 + t * (i % 2 ? 1 : -1);
      const r = unit * (0.27 + Math.sin(4 * a + 6 * t) * 0.035);
      const len = unit * (0.02 + 0.035 * Math.cos(3 * a + 12 * t) ** 2);
      ctx.strokeStyle = k % 5 === 0 ? accent : '#72caca80';
      ctx.lineWidth = k % 5 === 0 ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(r * Math.cos(a), r * Math.sin(a));
      ctx.lineTo((r + len) * Math.cos(a), (r + len) * Math.sin(a));
      ctx.stroke();
    }
    const stat = shot.line.match(/(?:S\/\s*)?\d+(?:[.,]\d+)?%?/)?.[0];
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold ' + unit * 0.11 + 'px Arial';
    ctx.fillText(stat || String(i + 1).padStart(2, '0'), 0, unit * 0.04, unit * 0.42);
    ctx.restore();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = 'bold ' + unit * 0.031 + 'px Arial';
  if (!footage) ctx.fillText('X A P I E N S Y S', w * 0.073, h * 0.095);
  function phrase(text: string, size: number, max: number, x: number, y: number, center = false) {
    ctx.font = 'bold ' + size + 'px Arial';
    ctx.textAlign = center ? 'center' : 'left';
    const rows = [''];
    for (const word of text.split(/\s+/)) {
      const next = (rows.at(-1) + ' ' + word).trim();
      if (ctx.measureText(next).width > max && rows.at(-1)) rows.push(word);
      else rows[rows.length - 1] = next;
    }
    for (const [k, row] of rows.entries())
      ctx.fillText(row, x, y + size * 1.06 * (k - (rows.length - 1) / 2), max);
  }
  ctx.save();
  ctx.shadowColor = '#0009';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#fff';
  const enter = Math.min(1, t * shot.seconds * 4);
  ctx.globalAlpha = footage
    ? enter * Math.max(0, Math.min(1, (1.65 - t * shot.seconds) * 3))
    : enter;
  if (shot.showTitle ?? !footage)
    phrase(
      shot.heading,
      unit * (shot.heading.length > 42 ? 0.047 : 0.071),
      wide ? w * 0.49 : w * 0.84,
      wide ? w * 0.072 : w / 2,
      h * (footage ? 0.25 : wide ? 0.43 : 0.65) + (1 - enter) ** 3 * 55,
      !wide,
    );
  ctx.restore();
  if (shot.captions === false) return;
  const chunks = cues(shot.line, shot.seconds);
  const caption = (chunks.find((c) => t * shot.seconds < c.end) ?? chunks.at(-1))?.text ?? '';
  const y = wide ? h * 0.877 : h * 0.848;
  ctx.fillStyle = '#040e1dee';
  ctx.beginPath();
  ctx.roundRect(w * 0.055, y - h * 0.067, w * 0.89, h * 0.135, unit * 0.018);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  phrase(caption, unit * (wide ? 0.048 : 0.055), w * 0.8, w / 2, y, true);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.fillRect(w * 0.06, h * 0.925, w * 0.88 * t, 5);
}
export function recordingType() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream || !window.AudioContext)
    return;
  const type = [
    'video/mp4;codecs=avc1.42E028,mp4a.40.2',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ].find((m) => MediaRecorder.isTypeSupported(m));
  return type;
}
async function realtime(
  canvas: HTMLCanvasElement,
  studio: Studio,
  base: string,
  signal: AbortSignal,
  progress: (n: number) => void,
  sceneOffset = 0,
  durations: number[] = [],
) {
  if (!window.MediaRecorder || !canvas.captureStream)
    throw Error('Este navegador no admite montaje. Usa Chrome o Edge actualizado.');
  const wide = studio.format === '16:9';
  canvas.width = wide ? 1920 : 1080;
  canvas.height = wide ? 1080 : 1920;
  const ctx = canvas.getContext('2d')!;
  const audio = new AudioContext();
  const stream = canvas.captureStream(30);
  const mix = audio.createMediaStreamDestination();
  const silence = audio.createConstantSource();
  silence.offset.value = 0;
  silence.connect(mix);
  silence.start();
  stream.addTrack(mix.stream.getAudioTracks()[0]!);
  const type = recordingType();
  if (!type) {
    stream.getTracks().forEach((t) => t.stop());
    await audio.close();
    throw Error('No hay códec disponible.');
  }
  const pieces: Blob[] = [];
  let issue = false;
  try {
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 10000000 });
    recorder.ondataavailable = (e) => {
      if (e.data.size) pieces.push(e.data);
    };
    const ended = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
      recorder.onerror = () => {
        issue = true;
        resolve();
      };
    });
    await audio.resume();
    const music = await media(base + 'music');
    let bed: AudioBufferSourceNode | undefined;
    if (music) {
      bed = audio.createBufferSource();
      bed.buffer = await audio.decodeAudioData(await music.arrayBuffer());
      bed.loop = true;
      const gain = audio.createGain();
      gain.gain.value = 0.1;
      bed.connect(gain).connect(mix);
    }
    try {
      for (const [i, shot] of studio.shots.entries()) {
        signal.throwIfAborted();
        progress(i);
        const key = base + shot.id;
        const [art, voice] = await Promise.all([media(key + 'art'), media(key + 'voice')]);
        let clip: HTMLVideoElement | ImageBitmap | null = null;
        let src = '';
        try {
          if (art?.type.startsWith('image/')) clip = await createImageBitmap(art);
          else if (art) {
            const video = document.createElement('video');
            clip = video;
            video.muted = true;
            video.playsInline = true;
            await new Promise<void>((resolve, reject) => {
              video.onloadeddata = () => resolve();
              video.onerror = () => reject(Error('Clip incompatible.'));
              video.src = src = URL.createObjectURL(art);
            });
          }
          const narration = voice ? await audio.decodeAudioData(await voice.arrayBuffer()) : null;
          const seconds = Math.max(shot.seconds, narration?.duration || 0);
          durations.push(seconds);
          const activeShot = { ...shot, seconds };
          if (clip instanceof HTMLVideoElement) {
            if (!Number.isFinite(clip.duration) || clip.duration < seconds * 0.5)
              throw Error(
                'El clip de la escena ' +
                  (i + 1) +
                  ' es demasiado corto. Utiliza una toma más larga para evitar un final congelado.',
              );
            clip.playbackRate = Math.min(1.12, clip.duration / seconds);
            await clip.play();
          }
          signal.throwIfAborted();
          draw(ctx, activeShot, i + sceneOffset, 0, clip);
          if (!i) {
            recorder.start(1000);
            bed?.start();
          }
          if (narration) {
            const node = audio.createBufferSource();
            node.buffer = narration;
            node.connect(mix);
            node.start();
          }
          const start = performance.now();
          await new Promise<void>((resolve, reject) => {
            function frame(now: number) {
              if (signal.aborted || issue || document.hidden) {
                reject(Error('Montaje interrumpido. Mantén la pestaña visible.'));
                return;
              }
              try {
                const t = Math.min(1, (now - start) / (seconds * 1000));
                draw(ctx, activeShot, i + sceneOffset, t, clip);
                if (t < 1) requestAnimationFrame(frame);
                else resolve();
              } catch (e) {
                reject(e);
              }
            }
            requestAnimationFrame(frame);
          });
        } finally {
          if (clip instanceof HTMLVideoElement) clip.pause();
          else clip?.close();
          if (src) URL.revokeObjectURL(src);
        }
      }
    } finally {
      if (recorder.state !== 'inactive') recorder.stop();
    }
    await ended;
    if (issue || !pieces.length) throw Error('No se completó el montaje.');
    return new Blob(pieces, { type: type.split(';')[0]! });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    await audio.close();
  }
}

export async function renderFilm(
  canvas: HTMLCanvasElement,
  studio: Studio,
  base: string,
  signal: AbortSignal,
  progress: (i: number, cached?: boolean) => void,
  sceneOffset = 0,
  durations: number[] = [],
) {
  if ('VideoEncoder' in window && 'AudioEncoder' in window) {
    const { encodeMovie } = await import('./encodeMovie');
    const movie = await encodeMovie(canvas, studio, base, signal, progress, sceneOffset, durations);
    if (movie) return movie;
  }
  return realtime(canvas, studio, base, signal, progress, sceneOffset, durations);
}
