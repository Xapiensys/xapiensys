/** Exportación con reloj de fotogramas. Cada toma se codifica de forma independiente.
 * Los segmentos de video terminados se reutilizan incluso al cerrar la pestaña.
 * El audio se mezcla de nuevo para que la música sea continua entre tomas. */
import {
  Input,
  BlobSource,
  ALL_FORMATS,
  CanvasSink,
  Output,
  BufferTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
  CanvasSource,
  EncodedPacketSink,
  EncodedVideoPacketSource,
  AudioBufferSource,
  canEncodeVideo,
  canEncodeAudio,
} from 'mediabunny';
import { draw, media } from './webRender';
import type { Shot, Studio } from '@/lib/content/webStudio';

const fps = 30,
  rate = 48000;
const read = (blob: Blob) => new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
const output = (avc: boolean) =>
  new Output({
    format: avc ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
const digest = async (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

async function segment(
  canvas: HTMLCanvasElement,
  shot: Shot,
  i: number,
  art: Blob | undefined,
  frames: number,
  avc: boolean,
  signal: AbortSignal,
) {
  const part = output(avc);
  const source = new CanvasSource(canvas, {
    codec: avc ? 'avc' : 'vp8',
    bitrate: 7_000_000,
    keyFrameInterval: 2,
    latencyMode: 'realtime',
  });
  part.addVideoTrack(source, { frameRate: fps });
  const ctx = canvas.getContext('2d')!;
  let bitmap: ImageBitmap | undefined, input: Input | undefined;
  let iterator: ReturnType<CanvasSink['canvasesAtTimestamps']> | undefined;
  try {
    if (art?.type.startsWith('video/')) {
      input = read(art);
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode()))
        throw Error('Clip incompatible en la escena ' + (i + 1));
      const start = await track.getFirstTimestamp();
      const duration = (await track.computeDuration()) - start;
      if (duration < shot.seconds * 0.5)
        throw Error('El clip de la escena ' + (i + 1) + ' necesita una toma más larga.');
      const speed = Math.min(1.12, duration / shot.seconds);
      iterator = new CanvasSink(track, { poolSize: 2 }).canvasesAtTimestamps(
        Array.from({ length: frames }, (_, j) => start + (j * speed) / fps),
      );
    } else if (art) bitmap = await createImageBitmap(art);
    await part.start();
    for (let j = 0; j < frames; j++) {
      signal.throwIfAborted();
      const frame = iterator ? (await iterator.next()).value?.canvas : bitmap;
      if (art && !frame) throw Error('Falta un fotograma en la escena ' + (i + 1));
      draw(ctx, shot, i, j / frames, frame ?? null);
      await source.add(j / fps, 1 / fps);
    }
    await part.finalize();
    return new Blob([part.target.buffer!], { type: avc ? 'video/mp4' : 'video/webm' });
  } finally {
    bitmap?.close();
    input?.dispose();
    if (part.state === 'started') await part.cancel();
  }
}
function mix(
  voice: AudioBuffer | undefined,
  bed: AudioBuffer | undefined,
  frames: number,
  offset: number,
) {
  const length = frames * (rate / fps);
  const result = new AudioBuffer({ numberOfChannels: 2, sampleRate: rate, length });
  for (let k = 0; k < 2; k++) {
    const samples = result.getChannelData(k);
    const speech = voice?.getChannelData(k % voice.numberOfChannels),
      music = bed?.getChannelData(k % bed.numberOfChannels);
    if (!speech && !music) break;
    for (let j = 0; j < length; j++) {
      const v = (speech?.[j] ?? 0) + (music?.[(j + offset) % music.length] ?? 0) * 0.1;
      samples[j] = Math.max(-1, Math.min(1, v));
    }
  }
  return result;
}
export async function encodeMovie(
  canvas: HTMLCanvasElement,
  studio: Studio,
  base: string,
  signal: AbortSignal,
  progress: (i: number, cached?: boolean) => void,
  offset: number,
  durations: number[],
) {
  const wide = studio.format === '16:9';
  const dimensions = {
    width: wide ? 1920 : 1080,
    height: wide ? 1080 : 1920,
    frameRate: fps,
    bitrate: 7_000_000,
  };
  const audio = { numberOfChannels: 2, sampleRate: rate, bitrate: 160000 };
  const avc = (await canEncodeVideo('avc', dimensions)) && (await canEncodeAudio('aac', audio));
  if (!avc && !((await canEncodeVideo('vp8', dimensions)) && (await canEncodeAudio('opus', audio))))
    return;
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const decoder = new OfflineAudioContext(2, 1, rate);
  const decode = async (blob?: Blob) =>
    blob ? decoder.decodeAudioData(await blob.arrayBuffer()) : undefined;
  const bed = await decode(await media(base + 'music'));
  const final = output(avc);
  const video = new EncodedVideoPacketSource(avc ? 'avc' : 'vp8');
  const sound = new AudioBufferSource({ codec: avc ? 'aac' : 'opus', bitrate: audio.bitrate });
  final.addVideoTrack(video, { frameRate: fps });
  final.addAudioTrack(sound);
  let elapsed = 0;
  try {
    await final.start();
    for (const [i, item] of studio.shots.entries()) {
      signal.throwIfAborted();
      progress(i);
      const key = base + item.id;
      const [art, v] = await Promise.all([media(key + 'art'), media(key + 'voice')]);
      const voice = await decode(v);
      const frames = Math.ceil(Math.max(item.seconds, voice?.duration ?? 0) * fps);
      const shot = { ...item, seconds: frames / fps };
      durations.push(shot.seconds);
      // Se excluyen la aprobación y las notas de dirección, que no cambian la imagen.
      const identity = JSON.stringify([
        'v1',
        avc,
        i + offset,
        studio.format,
        shot.line,
        shot.heading,
        frames,
        shot.framing,
        shot.captions,
        shot.showTitle,
        art?.type,
        art && (await digest(await art.arrayBuffer())),
      ]);
      const fingerprint = await digest(new TextEncoder().encode(identity).buffer);
      const cache = key + ':frames:';
      // La huella y el segmento se escriben juntos, incluso si se abren dos pestañas.
      const cached = await media(cache + 'clip');
      let blob =
        cached && (await cached.slice(0, 64).text()) === fingerprint ? cached.slice(64) : undefined;
      if (!blob) {
        blob = await segment(canvas, shot, i + offset, art, frames, avc, signal);
        await media(cache + 'clip', new Blob([fingerprint, blob]));
      } else progress(i, true);
      const input = read(blob);
      try {
        const track = await input.getPrimaryVideoTrack();
        if (!track) throw Error('No se pudo verificar la escena ' + (i + 1));
        const config = await track.getDecoderConfig();
        const mux = async () => {
          let count = 0;
          for await (const packet of new EncodedPacketSink(track).packets()) {
            signal.throwIfAborted();
            const meta = !count && config ? { decoderConfig: config } : undefined;
            await video.add(packet.clone({ timestamp: packet.timestamp + elapsed / fps }), meta);
            count++;
          }
          if (count !== frames)
            throw Error('Video incompleto en la escena ' + (i + 1) + '. Vuelve a montar.');
        };
        await Promise.all([mux(), sound.add(mix(voice, bed, frames, (elapsed * rate) / fps))]);
      } catch (e) {
        if (!signal.aborted) await media(cache + 'clip', null);
        throw e;
      } finally {
        input.dispose();
      }
      elapsed += frames;
    }
    signal.throwIfAborted();
    await final.finalize();
    const movie = new Blob([final.target.buffer!], { type: avc ? 'video/mp4' : 'video/webm' });
    const check = read(movie);
    try {
      const [v, a] = await Promise.all([
        check.getPrimaryVideoTrack(),
        check.getPrimaryAudioTrack(),
      ]);
      if (
        !v ||
        !a ||
        Math.abs((await v.computeDuration()) - elapsed / fps) > 0.12 ||
        Math.abs((await a.computeDuration()) - elapsed / fps) > 0.12
      )
        throw Error('Duración inesperada. Revisa la secuencia y repite el montaje.');
    } finally {
      check.dispose();
    }
    return movie;
  } finally {
    if (final.state === 'started') await final.cancel();
  }
}
