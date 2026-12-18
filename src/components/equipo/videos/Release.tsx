import { useState, useRef, useEffect } from 'preact/hooks';
import { subtitles } from '@/lib/content/narration';
import { timecode, type Studio } from '@/lib/content/webStudio';

type Release = NonNullable<Studio['release']>;
type Props = {
  movie: Blob;
  video: HTMLVideoElement | null;
  name: string;
  studio: Studio;
  save: (r: Release) => void;
};
function chapters(studio: Studio) {
  let t = 0;
  const lines: string[] = [];
  studio.shots.forEach((shot, i) => {
    if (i % 6 === 0) lines.push(timecode(t) + ' ' + shot.heading);
    t += studio.renderTimes?.[i] ?? shot.seconds;
  });
  return lines.join('\n');
}

function paint(canvas: HTMLCanvasElement, video: HTMLVideoElement, title: string) {
  if (!video.videoWidth || video.readyState < 2)
    throw Error('Reproduce y pausa el video en el fotograma que quieres para la miniatura.');

  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071722';
  ctx.fillRect(0, 0, 1280, 720);
  const scale = Math.min(1280 / video.videoWidth, 720 / video.videoHeight);
  const w = video.videoWidth * scale,
    h = video.videoHeight * scale;
  ctx.drawImage(video, (1280 - w) / 2, (720 - h) / 2, w, h);
  if (title.trim()) {
    const gradient = ctx.createLinearGradient(0, 240, 0, 720);
    gradient.addColorStop(0, '#02071100');
    gradient.addColorStop(0.69, '#020711');
    gradient.addColorStop(1, '#020711');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 240, 1280, 480);
    ctx.fillStyle = '#71f9de';
    ctx.fillRect(60, 670, 154, 7);
    ctx.font = 'bold 78px sans-serif';
    ctx.fillStyle = 'white';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 15;
    const lines = [''];
    for (const word of title.trim().split(/\s+/)) {
      const text = (lines.at(-1) + ' ' + word).trim();
      if (ctx.measureText(text).width > 1150 && lines.length < 3) lines.push(word);
      else lines[lines.length - 1] = text;
    }
    lines.forEach((line, i) => ctx.fillText(line, 58, 634 - (lines.length - i - 1) * 86, 1160));
  }
}
async function cover(video: HTMLVideoElement, title: string) {
  const canvas = document.createElement('canvas');
  paint(canvas, video, title);
  return new Promise<Blob>((ok, fail) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : fail(Error('No pude crear la miniatura.'))),
      'image/jpeg',
      0.91,
    ),
  );
}

export default function ReleasePanel({ movie, video, name, studio, save }: Props) {
  const [status, set] = useState(''),
    [busy, work] = useState(false);
  const data = studio.release ?? {
    title: name.slice(0, 100),
    description: studio.brief?.promise || '',
    cover: '',
    chapters: chapters(studio),
  };
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!video) return;
    const refresh = () => {
      if (preview.current && video.readyState >= 2) paint(preview.current, video, data.cover);
    };
    refresh();
    const events = ['loadeddata', 'pause', 'seeked'];
    events.forEach((event) => video.addEventListener(event, refresh));
    return () => events.forEach((event) => video.removeEventListener(event, refresh));
  }, [video, data.cover]);
  const edit = (delta: Partial<Release>) => save({ ...data, ...delta });
  async function download() {
    if (busy || !video) return;
    work(true);
    set('Empaquetando la entrega…');
    try {
      video.pause();
      const thumb = await cover(video!, data.cover);
      const { Zip, ZipPassThrough, strToU8 } = await import('fflate');
      const chunks: BlobPart[] = [];
      const zip = new Zip((err, buf) => {
        if (err) throw err;
        chunks.push(new Blob([buf.slice()]));
      });
      const add = async (path: string, file: Blob) => {
        const entry = new ZipPassThrough(path);
        zip.add(entry);
        for (let i = 0; i < file.size; i += 1024 * 1024) {
          entry.push(new Uint8Array(await file.slice(i, i + 1024 * 1024).arrayBuffer()));
        }
        entry.push(new Uint8Array(), true);
      };
      const text = (value: string) => new Blob([strToU8(value).slice()]);
      const shots = studio.shots.map((s, i) => ({
        ...s,
        seconds: studio.renderTimes?.[i] ?? s.seconds,
      }));
      await add('video.' + (movie.type.startsWith('video/mp4') ? 'mp4' : 'webm'), movie);
      await add('miniatura.jpg', thumb);
      await add('subtitulos.srt', text(subtitles(shots)));
      await add(
        'publicacion.txt',
        text([data.title, data.description, data.chapters].join('\n\n')),
      );
      await add('narracion.txt', text(shots.map((x) => x.line).join('\n\n')));
      zip.end();
      const a = document.createElement('a');
      a.download = (name.replace(/[^a-z0-9áéíóúñ-]+/gi, '-').slice(0, 65) || 'Video') + '.zip';
      a.href = URL.createObjectURL(new Blob(chunks, { type: 'application/zip' }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      set('Paquete preparado. Revisa la copia y súbela en privado a YouTube Studio.');
    } catch (e) {
      set((e as Error).message);
    } finally {
      work(false);
    }
  }
  return (
    <article class="ws-launch">
      <h3>Preparar publicación</h3>
      <p>
        Pausa el reproductor en el fotograma de portada. El ZIP incluye el video, la miniatura 1280
        × 720, la narración, los subtítulos SRT y la ficha de publicación.
      </p>
      <div class="ws-grid">
        <label>
          Título
          <input
            maxLength={100}
            value={data.title}
            onInput={(e) => edit({ title: e.currentTarget.value })}
          />
        </label>
        <label>
          Texto de miniatura
          <input
            maxLength={90}
            value={data.cover}
            placeholder="Opcional · Unas pocas palabras"
            onInput={(e) => edit({ cover: e.currentTarget.value })}
          />
        </label>
        <label>
          Descripción
          <textarea
            rows={5}
            value={data.description}
            maxLength={4800}
            onInput={(e) => edit({ description: e.currentTarget.value })}
          />
        </label>
        <label>
          Capítulos sugeridos por bloque
          <textarea
            rows={5}
            value={data.chapters}
            maxLength={3500}
            onInput={(e) => edit({ chapters: e.currentTarget.value })}
          />
        </label>
      </div>
      <div class="ws-grid">
        <canvas
          class="ws-cover"
          ref={preview}
          aria-label="Vista previa de la miniatura"
          width={1280}
          height={720}
        />
        <div>
          <h4>Vista previa de portada</h4>
          <p>Para cambiar de imagen, mueve la barra del reproductor y pausa en otro instante.</p>
          <button
            class="eq-btn"
            type="button"
            onClick={() => video?.scrollIntoView({ block: 'center' })}
          >
            Volver al reproductor ↑
          </button>
        </div>
      </div>
      {data.description.length + data.chapters.length + 2 > 5000 && (
        <small class="ws-warning">
          Acorta la descripción y los capítulos a 5000 caracteres en conjunto para YouTube.
        </small>
      )}
      <button type="button" class="eq-btn" onClick={() => edit({ chapters: chapters(studio) })}>
        Actualizar capítulos con este montaje
      </button>
      <small>
        Revisa los tiempos de cada frase, los derechos y los avisos de IA. Si ya integraste los
        subtítulos en la imagen, evita duplicarlos. La descarga no publica en redes.
      </small>
      <button disabled={busy} class="eq-btn is-primary" type="button" onClick={download}>
        Descargar paquete ZIP ↓
      </button>
      <small role="status">{status}</small>
    </article>
  );
}
