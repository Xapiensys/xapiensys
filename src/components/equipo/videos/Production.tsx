import { useEffect, useState } from 'preact/hooks';
import type { Draft, Video } from '@/lib/content/videos';
import { productionId, productionJob, estimate } from '@/lib/content/production.mjs';

let connected: FileSystemDirectoryHandle | null = null;
type Picker = () => Promise<FileSystemDirectoryHandle>;
type Status = {
  phase: string;
  current?: number;
  title?: string;
  block?: number;
  planned?: number;
  calls?: number;
  corrections?: number;
  peak?: number;
  seconds?: number;
  verified?: boolean;
  error?: string;
  total?: number;
  Claude: number;
  Codex: number;
  voz: number;
  clips: number;
};
async function read(folder: FileSystemDirectoryHandle, name: string) {
  const file = await (await folder.getFileHandle(name)).getFile();
  if (file.size > 4096) throw Error();
  return JSON.parse(await file.text());
}
async function heartbeat(folder: FileSystemDirectoryHandle) {
  const h = await read(folder, 'motor.json');
  if (h.version !== 1) throw Error();
  return {
    studio: h.studio === 2,
    engine: [
      h.encoder === 'NVENC' ? 'NVIDIA NVENC' : 'CPU',
      h.voice === 'Piper' ? 'Piper' : 'Voz del sistema',
    ].join(' · '),
    active: Math.abs(Date.now() - h.at) < 16000,
    duo: h.duo === true,
  };
}
export default function Production({
  video,
  draft,
  saved,
}: {
  video: Video;
  draft: Draft;
  saved: boolean;
}) {
  const [folder, setFolder] = useState(connected);
  const [local, setLocal] = useState(false);
  const [error, setError] = useState('');
  async function connect() {
    try {
      const pick = (
        window as Window & {
          showDirectoryPicker?: (options: { mode: string }) => ReturnType<Picker>;
        }
      ).showDirectoryPicker;
      if (!pick) {
        setError('Abre esta página en Chrome o Edge de escritorio.');
        return;
      }
      const dir = await pick.call(window, { mode: 'readwrite' });
      await heartbeat(dir);
      connected = dir;
      setFolder(dir);
      setError('');
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        setError('Elige la carpeta produccion creada por el motor y permite lectura y escritura.');
    }
  }
  let forecast;
  try {
    forecast = estimate(draft.text);
  } catch (e) {
    return <p class="vb-production">{(e as Error).message}</p>;
  }
  const input = {
    version: 2,
    video: video.id,
    draft: draft.id,
    n: draft.n,
    title: video.title,
    text: draft.text,
    maxCalls: local ? 0 : forecast.blocks * 2,
    mode: local ? 'local' : 'duo',
  };
  return (
    <div class="vb-production">
      <strong>Producción · v{draft.n} · 1080p</strong>
      <div class="vb-costs">
        <span>
          <b>{forecast.total}</b> {forecast.total === 1 ? 'escena' : 'escenas'}
        </span>
        <span>
          <b>{forecast.blocks}</b> {forecast.blocks === 1 ? 'bloque' : 'bloques'}
        </span>
        <span>
          <b>≈ {forecast.seconds < 60 ? forecast.seconds : Math.round(forecast.seconds / 60)}</b>{' '}
          {forecast.seconds < 60 ? 's' : 'min'}
        </span>
        <span>
          <b>{forecast.gb}</b> GB libres
        </span>
      </div>
      <details open={!folder}>
        <summary>Preparar la laptop</summary>
        <p>
          Usa Windows, Node 22+, FFmpeg con libass y ffprobe, voz española de escritorio o Piper y
          las sesiones de Claude Code y Codex CLI con ChatGPT.{' '}
          <a href="/api/equipo/motor" download>
            Descargar motor
          </a>
        </p>
        <p>
          Desde Descargas ejecuta <code>node motor-xapiensys.mjs --duo</code>. Mantén la consola
          abierta. Conecta solo la carpeta produccion que aparece allí, en esta misma laptop. Añade{' '}
          <code>--nvenc</code> si tu NVIDIA lo admite.
        </p>
      </details>
      <details>
        <summary>Voz, música y demostraciones</summary>
        <p>
          El motor crea gráficos y narración a partir del guion. Para dirigir una escena, coloca
          archivos propios en <code>produccion/recursos</code> y añade etiquetas al mismo párrafo.
        </p>
        <p>
          <code>[plano:pedido] [voz:locucion]</code> usa pedido.mp4 y locucion.wav. El plano
          conserva sus propios gráficos y subtítulos. <code>[titulo:El total correcto]</code> fija
          el titular de una escena gráfica.
        </p>
        <p>
          Empieza el guion con <code>[musica:ondas]</code> para mezclar ondas.wav. Usa nombres
          nuevos si cambias un archivo.
        </p>
      </details>
      <div class="vb-vers-actions">
        <button type="button" class="eq-btn" onClick={connect}>
          {folder ? 'Cambiar carpeta' : 'Conectar carpeta'}
        </button>
        <label>
          <input type="checkbox" checked={local} onChange={() => setLocal(!local)} /> Prueba local
          sin IA
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {folder && <Queue key={JSON.stringify(input)} folder={folder} input={input} saved={saved} />}
    </div>
  );
}

function Queue({
  folder,
  input,
  saved,
}: {
  folder: FileSystemDirectoryHandle;
  input: Parameters<typeof productionJob>[0];
  saved: boolean;
}) {
  const [id, setId] = useState('');
  const [online, setOnline] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const duo = input.mode === 'duo';
  const [limit, setLimit] = useState(input.maxCalls ?? 0);
  const [paused, setPaused] = useState(false);
  const [previous, setPrevious] = useState('');
  const [engine, setEngine] = useState('');
  const [preview, setPreview] = useState({ url: '', name: '' });
  useEffect(
    () => () => {
      if (preview.url) URL.revokeObjectURL(preview.url);
    },
    [preview.url],
  );
  useEffect(() => {
    setPreview({ url: '', name: '' });
  }, [folder]);
  async function togglePause() {
    try {
      if (paused) await folder.removeEntry(id + '.pause');
      else await folder.getFileHandle(id + '.pause', { create: true });
      setPaused(!paused);
    } catch {
      setError('No pude cambiar la pausa. Vuelve a conectar la carpeta.');
    }
  }
  async function downloadFile(name: string) {
    try {
      const dir = await folder.getDirectoryHandle(id);
      const file = await (await dir.getFileHandle(name)).getFile();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'v' + input.n + '-' + name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setError('No se pudo recuperar el archivo local.');
    }
  }
  async function review(n: number) {
    try {
      const dir = await folder.getDirectoryHandle(id);
      const scene = await dir.getDirectoryHandle(String(n));
      const data = await read(scene, 'revision.json');
      const file = await (await scene.getFileHandle('clip.mp4')).getFile();
      setPreview({
        url: URL.createObjectURL(file),
        name:
          'Escena ' +
          (n + 1) +
          ' · ' +
          data.title +
          ' · ' +
          Number(data.duration).toFixed(1) +
          ' s',
      });
    } catch {
      setError('No se pudo abrir esta escena. Revisa la carpeta del proyecto.');
    }
  }
  useEffect(() => {
    let stopped = false,
      timer: number,
      blob = '';
    setUrl('');
    setPrevious('');
    let old = '';
    void productionId({ ...input, version: 1 }).then(async (hash) => {
      try {
        const file = await (await folder.getFileHandle(hash + '.mp4')).getFile();
        if (!stopped) {
          old = URL.createObjectURL(file);
          setPrevious(old);
        }
      } catch {
        /* Sin entrega del motor anterior. */
      }
    });
    setOnline(false);
    setStatus(null);
    setPending(false);
    async function poll() {
      try {
        const hash = await productionId(input);
        const beat = await heartbeat(folder);
        const exists = await folder.getFileHandle(hash + '.job.json').then(
          () => true,
          () => false,
        );
        const onHold = await folder.getFileHandle(hash + '.pause').then(
          () => true,
          () => false,
        );
        const state = await read(folder, hash + '.status.json').catch(() => null);
        if (stopped) return;
        setPaused(onHold);
        setEngine(
          beat.studio ? beat.engine : 'Actualiza el motor con la descarga de Preparar la laptop.',
        );
        setId(hash);
        setPending(exists);
        setOnline(beat.studio && beat.active && (!duo || beat.duo));
        setStatus(state);
        if (state?.phase === 'Listo' && !blob) {
          const file = await (await folder.getFileHandle(hash + '.mp4')).getFile();
          if (stopped) return;
          blob = URL.createObjectURL(file);
          setUrl(blob);
          setError('');
        }
      } catch {
        if (!stopped) {
          setOnline(false);
          setError('No se pudo leer el proyecto. Revisa la carpeta y el MP4.');
        }
      }
      if (!stopped) timer = window.setTimeout(poll, 2000);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (blob) URL.revokeObjectURL(blob);
      if (old) URL.revokeObjectURL(old);
    };
  }, [folder]);
  async function submit() {
    setPending(true);
    setError('');
    try {
      const file = await folder.getFileHandle(id + '.job.json', { create: true });
      const writer = await file.createWritable();
      await writer.write(JSON.stringify(productionJob({ ...input, maxCalls: limit })));
      await writer.close();
    } catch {
      setPending(false);
      setError('No se pudo guardar. Vuelve a conectar la carpeta con permiso de escritura.');
    }
  }
  return (
    <>
      {previous && (
        <a class="eq-btn" href={previous} download={`v${input.n}-anterior.mp4`}>
          Descargar entrega anterior
        </a>
      )}
      <div class="vb-engine">
        {engine} · {online ? 'Disponible' : 'Desconectado'}
      </div>
      {duo && !pending && !url && (
        <label>
          Límite de consultas por intento
          <select value={limit} onChange={(e) => setLimit(Number(e.currentTarget.value))}>
            {Array.from({ length: (input.maxCalls ?? 0) + 1 }, (_, i) => (
              <option value={i} key={i}>
                {i} consultas
              </option>
            ))}
          </select>
          <small>
            Hasta {input.maxCalls} llamadas a las dos herramientas en total. Si no alcanza, el motor
            detiene el trabajo antes de consultar. La cuota en tokens varía.
          </small>
        </label>
      )}
      {!url && (
        <>
          <p>
            {duo
              ? 'Envía el guion a Claude y Codex. Consume cuota de ambas cuentas. '
              : 'Usa voz y gráficos locales. '}
            {online
              ? 'Motor conectado.'
              : 'Inicia el motor ' + (duo ? 'con --duo' : '') + ' en esta laptop.'}
          </p>
          <button
            type="button"
            class="eq-btn is-primary"
            disabled={!saved || !online || pending || !id}
            onClick={submit}
          >
            {pending
              ? 'En producción o en cola'
              : !saved
                ? 'Requiere guion guardado'
                : (status?.phase === 'Error' ? 'Reintentar' : 'Producir') +
                  (duo ? ' con Claude + Codex' : ' prueba local')}
          </button>
        </>
      )}
      {pending && (
        <div class="vb-vers-actions">
          <button class="eq-btn" type="button" onClick={togglePause}>
            {paused ? 'Reanudar' : 'Pausar'}
          </button>
          <small>
            {paused
              ? 'La pausa se aplica al terminar la operación en curso.'
              : 'El motor guarda los clips terminados.'}
          </small>
        </div>
      )}
      <div aria-live="polite">
        {status && (
          <p>
            {status.phase} {status.error}{' '}
            {status.total && (
              <>
                <br />
                {duo &&
                  `Claude ${status.Claude}/${status.total} · Codex ${status.Codex}/${status.total} · `}
                Voz {status.voz}/{status.total} · Escenas {status.clips}/{status.total}
              </>
            )}
          </p>
        )}
        {status?.total && (
          <>
            <progress class="vb-meter" value={status.clips || 0} max={status.total} />
            <small>
              Storyboard {status.planned || 0}/{status.total} · Consultas {status.calls || 0} ·
              Ajustes {status.corrections || 0}
            </small>
            {status.current && !url && (
              <p>
                Bloque {status.block} · Escena {status.current} · {status.title}
              </p>
            )}
            {status.verified && (
              <p>
                ✓ Audio e imagen verificados · {status.seconds?.toFixed(1)} s · Pico {status.peak}{' '}
                dBFS
              </p>
            )}
          </>
        )}
        {error && <p>{error}</p>}
      </div>
      {!!status?.clips && (
        <details>
          <summary>Ver avances · {status.clips} escenas</summary>
          <div class="vb-sequence">
            {Array.from({ length: Math.min(150, status.clips) }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-label={'Ver escena ' + (i + 1)}
                onClick={() => review(i)}
              >
                {String(i + 1).padStart(2, '0')}
              </button>
            ))}
          </div>
          {preview.url && (
            <>
              <p>{preview.name}</p>
              <video controls src={preview.url} preload="metadata" />
            </>
          )}
        </details>
      )}
      {url && (
        <>
          <video controls preload="metadata" src={url} />
          <a
            class="eq-btn"
            href={url}
            download={`xapiensys-${input.video}-v${input.n}-${input.mode}.mp4`}
          >
            Descargar MP4 local
          </a>
          <div class="vb-vers-actions">
            <button type="button" onClick={() => downloadFile('subtitulos.srt')} class="eq-btn">
              Subtítulos SRT
            </button>
            <button type="button" onClick={() => downloadFile('guion-tecnico.json')} class="eq-btn">
              Guion técnico
            </button>
          </div>
        </>
      )}
    </>
  );
}
