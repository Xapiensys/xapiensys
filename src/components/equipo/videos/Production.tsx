import { useEffect, useState } from 'preact/hooks';
import type { Draft, Video } from '@/lib/content/videos';
import { productionId, productionJob } from '@/lib/content/production.mjs';

let connected: FileSystemDirectoryHandle | null = null;
type Picker = () => Promise<FileSystemDirectoryHandle>;
type Status = {
  phase: string;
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
  return { active: Math.abs(Date.now() - h.at) < 16000, duo: h.duo === true };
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
  const input = {
    version: 1,
    video: video.id,
    draft: draft.id,
    n: draft.n,
    title: video.title,
    text: draft.text,
    mode: local ? 'local' : 'duo',
  };
  return (
    <div class="vb-production">
      <strong>Producción · v{draft.n} · 1080p</strong>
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
  useEffect(() => {
    let stopped = false,
      timer: number,
      blob = '';
    setUrl('');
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
        const state = await read(folder, hash + '.status.json').catch(() => null);
        if (stopped) return;
        setId(hash);
        setPending(exists);
        setOnline(beat.active && (!duo || beat.duo));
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
    };
  }, [folder]);
  async function submit() {
    setPending(true);
    setError('');
    try {
      const file = await folder.getFileHandle(id + '.job.json', { create: true });
      const writer = await file.createWritable();
      await writer.write(JSON.stringify(productionJob(input)));
      await writer.close();
    } catch {
      setPending(false);
      setError('No se pudo guardar. Vuelve a conectar la carpeta con permiso de escritura.');
    }
  }
  return (
    <>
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
        {error && <p>{error}</p>}
      </div>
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
        </>
      )}
    </>
  );
}
