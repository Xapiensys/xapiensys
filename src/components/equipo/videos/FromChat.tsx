import { useMemo, useRef, useState } from 'preact/hooks';
import { readEpisode } from '@/lib/content/chat';
import { timecode } from '@/lib/content/webStudio';
import type { Board } from '@/lib/content/videos';

type Receipt = { board: Board; videoId: string; draftId: string; revision: number };
type Props = {
  board: Board;
  disabled: boolean;
  revision: () => number;
  saved: (receipt: Receipt) => void;
};

const example = JSON.stringify(
  {
    titulo: 'Mi primer episodio',
    minutos: 7,
    publico: 'Dueños de negocios',
    escenas: [
      {
        voz: '¿Qué pasa cuando llega el primer mensaje?',
        plano: 'Acercamiento al teléfono.',
        rotulo: 'El primer mensaje',
        segundos: 5,
      },
    ],
  },
  null,
  2,
);

function preview(raw: string) {
  if (!raw.trim()) return null;
  try {
    const episode: unknown = JSON.parse(raw);
    return { episode, ...readEpisode(episode) };
  } catch (e) {
    return {
      error:
        e instanceof SyntaxError
          ? 'Pega el JSON completo, sin bloques de Markdown.'
          : (e as Error).message,
    };
  }
}

export default function FromChat({ board, disabled, revision, saved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [raw, setRaw] = useState('');
  const [target, setTarget] = useState('');
  const [sending, send] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, warn] = useState('');
  const plan = useMemo(() => preview(raw), [raw]);
  const ready = plan && 'p' in plan && plan.p ? plan : null;
  const current = board.videos.find((v) => v.id === target);

  async function submit() {
    if (!ready || disabled || sending || reading) return;
    send(true);
    warn('');
    try {
      const response = await fetch('/api/equipo/desde-chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          revision: revision(),
          target: target || null,
          episode: ready.episode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        warn(data.error || 'Revisa la conexión y tu sesión.');
        return;
      }
      saved(data);
      setRaw('');
      setTarget('');
      dialog.current?.close();
    } catch {
      warn('No se confirmó el guardado. Conserva el texto y revisa el tablero antes de repetir.');
    } finally {
      send(false);
    }
  }
  return (
    <>
      <button
        class="eq-btn vb-chat-open"
        type="button"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        Desde el chat
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="chat-heading"
        class="vb-chat"
        onCancel={(e) => {
          if (sending) e.preventDefault();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <header>
            <small>CONTENT / YOUTUBE · 16:9</small>
            <button
              type="button"
              aria-label="Cerrar"
              disabled={sending}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </header>
          <h2 id="chat-heading">Desde el chat</h2>
          <p>
            Trae la narración y los planos en un solo paso. El episodio se abre en Secuencia para
            que lo revises.
          </p>
          <label>
            Guardar en
            <select
              disabled={sending}
              value={target}
              onChange={(e) => {
                setTarget(e.currentTarget.value);
                warn('');
              }}
            >
              <option value="">Nuevo proyecto</option>
              {board.videos
                .filter((v) => !v.finalDraft && v.stage !== 'publicado')
                .map((v) => (
                  <option value={v.id} key={v.id}>
                    Nueva versión · {v.title}
                  </option>
                ))}
            </select>
          </label>
          {current && (
            <p>
              Se conservan la ficha y los montajes anteriores. La nueva versión tendrá su propia
              secuencia.
            </p>
          )}
          <label>
            Abrir archivo del chat
            <input
              type="file"
              accept=".json,application/json"
              disabled={sending || reading}
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                if (!file) return;
                event.currentTarget.value = '';
                setRaw('');
                warn('');
                if (file.size > 900000) {
                  warn('El archivo supera los 900 kB.');
                  return;
                }
                setReading(true);
                try {
                  setRaw(await file.text());
                } catch {
                  warn('No se pudo leer el archivo. Pega el texto del episodio.');
                } finally {
                  setReading(false);
                }
              }}
            />
          </label>
          <label>
            Episodio en JSON
            <textarea
              spellcheck={false}
              rows={6}
              maxLength={900000}
              disabled={sending || reading}
              value={raw}
              placeholder={'{"titulo":"…","guion":"…"}'}
              onInput={(e) => {
                setRaw(e.currentTarget.value);
                warn('');
              }}
            />
          </label>
          <details>
            <summary>Ver formato por escenas</summary>
            <pre>{example}</pre>
            <p>
              También puedes usar el campo guion en lugar de escenas. Se generarán planos editables.
              No incluyas contraseñas ni claves.
            </p>
          </details>
          {ready && (
            <section role="status">
              <strong>{ready.p!.titulo}</strong>
              <div>
                {ready.shots!.length} escenas · {timecode(ready.seconds!)} estimados · YouTube
              </div>
              <p>{ready.shots![0]!.line.slice(0, 160)}</p>
            </section>
          )}
          {plan?.error && <p role="alert">{plan.error}</p>}
          {error && <p role="alert">{error}</p>}
          <footer>
            <span>Solo borrador · sin llamadas de pago</span>
            <button
              type="submit"
              class="eq-btn is-primary"
              disabled={!ready || sending || reading || disabled}
            >
              {sending
                ? 'Guardando…'
                : current
                  ? 'Guardar nueva versión'
                  : 'Guardar y abrir secuencia'}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
