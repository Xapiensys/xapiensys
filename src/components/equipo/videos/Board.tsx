/**
 * CONTENIDO · tablero de videos. Cuatro columnas (Idea → Guion → Grabar → Publicado), tarjetas
 * que se abren en un panel para escribir, y guardado automático. Nada obligatorio.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  blankVideo,
  platforms,
  stageHints,
  stageIds,
  stageLabels,
  type Board as BoardData,
  type StageId,
  type Video,
} from '@/lib/content/videos';
import './board.css';

const api = '/api/equipo/videos';
type Save = 'ok' | 'saving' | 'error' | 'offline';

const nextStage = (s: StageId): StageId | null => stageIds[stageIds.indexOf(s) + 1] ?? null;
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
/** Locución en español: unas 150 palabras por minuto. */
const duration = (t: string) => {
  const s = Math.round((words(t) / 150) * 60);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
};
const shortDate = (d: string) =>
  d
    ? new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
        new Date(`${d}T00:00:00Z`),
      )
    : '';
const order = (a: Video, b: Video) =>
  (a.date || '9999') < (b.date || '9999')
    ? -1
    : (a.date || '9999') > (b.date || '9999')
      ? 1
      : b.updatedAt.localeCompare(a.updatedAt);

export default function Board() {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [connected, setConnected] = useState(true);
  const [save, setSave] = useState<Save>('ok');
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const inFlight = useRef(false);
  const queued = useRef<BoardData | null>(null);
  const rev = useRef(0);

  async function load(note = '') {
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (res.status === 401) return location.assign('/admin/login?next=/equipo/contenido');
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { board: BoardData; revision: number; connected: boolean };
      setBoard(data.board);
      rev.current = data.revision;
      setConnected(data.connected);
      setSave(data.connected ? 'ok' : 'offline');
      setMessage(note);
    } catch {
      setMessage('No pude abrir tus videos. Revisa tu conexión y recarga.');
    }
  }
  useEffect(() => {
    void load();
  }, []);

  async function persist(next: BoardData) {
    if (!connected) return;
    if (inFlight.current) {
      queued.current = next;
      return;
    }
    inFlight.current = true;
    setSave('saving');
    try {
      const res = await fetch(api, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ board: next, revision: rev.current }),
      });
      if (res.status === 401) return location.assign('/admin/login?next=/equipo/contenido');
      if (res.status === 409) {
        queued.current = null;
        await load('Había cambios desde otra pestaña: te muestro la versión más reciente.');
        return;
      }
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { revision: number };
      rev.current = data.revision;
      setSave('ok');
    } catch {
      setSave('error');
    } finally {
      inFlight.current = false;
      const again = queued.current;
      queued.current = null;
      if (again) void persist(again);
    }
  }

  function commit(next: BoardData, now = false) {
    setBoard(next);
    setSave('saving');
    window.clearTimeout(timer.current);
    if (now) void persist(next);
    else timer.current = window.setTimeout(() => void persist(next), 700);
  }

  // Avisa antes de cerrar si queda algo sin guardar.
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (save === 'saving' || save === 'error') e.preventDefault();
    };
    addEventListener('beforeunload', leave);
    return () => removeEventListener('beforeunload', leave);
  }, [save]);

  const update = (id: string, patch: Partial<Video>, now = false) => {
    if (!board) return;
    commit(
      {
        ...board,
        videos: board.videos.map((v) =>
          v.id === id ? { ...v, ...patch, updatedAt: new Date().toISOString() } : v,
        ),
      },
      now,
    );
  };
  const add = (title: string, stage: StageId = 'idea') => {
    if (!board || !title.trim()) return null;
    const v = blankVideo(title, stage);
    commit({ ...board, videos: [v, ...board.videos] }, true);
    return v;
  };
  const remove = (id: string) => {
    if (!board) return;
    commit({ ...board, videos: board.videos.filter((v) => v.id !== id) }, true);
    setOpenId(null);
  };

  const columns = useMemo(() => {
    const by: Record<StageId, Video[]> = { idea: [], guion: [], grabar: [], publicado: [] };
    for (const v of board?.videos ?? []) by[v.stage].push(v);
    for (const s of stageIds) by[s].sort(order);
    return by;
  }, [board]);
  const totalLeads = (board?.videos ?? []).reduce((n, v) => n + (v.leads ?? 0), 0);
  const open = board?.videos.find((v) => v.id === openId) ?? null;

  if (!board)
    return (
      <p class="vb-loading" role="status">
        {message || 'Abriendo tus videos…'}
      </p>
    );

  return (
    <div class="vb">
      <div class="vb-top">
        <form
          class="vb-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (add(draft)) setDraft('');
          }}
        >
          <label class="vb-sr" for="vb-new">
            Nueva idea de video
          </label>
          <input
            id="vb-new"
            value={draft}
            maxLength={160}
            placeholder="Escribe una idea de video y pulsa Enter…"
            onInput={(e) => setDraft(e.currentTarget.value)}
          />
          <button class="eq-btn is-primary" type="submit" disabled={!draft.trim()}>
            Agregar idea
          </button>
        </form>
        <p class={`vb-save is-${save}`} role="status" aria-live="polite">
          {save === 'ok' && 'Guardado'}
          {save === 'saving' && 'Guardando…'}
          {save === 'error' && 'Sin guardar · reintentando al próximo cambio'}
          {save === 'offline' && 'Sin base de datos: los cambios no se guardan'}
        </p>
      </div>
      {message && (
        <p class="eq-notice" role="status">
          {message}
        </p>
      )}
      <p class="vb-sum">
        {stageIds.map((s) => (
          <span key={s}>
            <b>{columns[s].length}</b> {stageLabels[s].toLowerCase()}
          </span>
        ))}
        <span>
          <b>{totalLeads}</b> leads de videos
        </span>
      </p>

      <div class="vb-cols">
        {stageIds.map((s) => (
          <section class={`vb-col st-${s}`} key={s} aria-labelledby={`vb-h-${s}`}>
            <header>
              <h2 id={`vb-h-${s}`}>
                {stageLabels[s]} <span>{columns[s].length}</span>
              </h2>
              <p>{stageHints[s]}</p>
            </header>
            {columns[s].length === 0 && <p class="vb-empty">Nada aquí todavía.</p>}
            <ul>
              {columns[s].map((v) => {
                const to = nextStage(v.stage);
                return (
                  <li key={v.id} class="vb-card">
                    <button type="button" class="vb-open" onClick={() => setOpenId(v.id)}>
                      <b>{v.title || 'Sin título'}</b>
                      {v.hook && <i>«{v.hook}»</i>}
                      <span class="vb-meta">
                        {v.date && <span class="chip">{shortDate(v.date)}</span>}
                        {v.platforms.map((p) => (
                          <span class="chip" key={p}>
                            {p}
                          </span>
                        ))}
                        {v.script && <span class="chip ghost">{duration(v.script)}</span>}
                        {v.views !== null && <span class="chip">{v.views} vistas</span>}
                        {(v.leads ?? 0) > 0 && <span class="chip hot">{v.leads} leads</span>}
                      </span>
                    </button>
                    {to && (
                      <button
                        type="button"
                        class="vb-next"
                        onClick={() => update(v.id, { stage: to }, true)}
                        aria-label={`Pasar «${v.title}» a ${stageLabels[to]}`}
                      >
                        {stageLabels[to]} →
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {open && (
        <Editor
          key={open.id}
          video={open}
          onChange={(patch, now) => update(open.id, patch, now)}
          onClose={() => setOpenId(null)}
          onDelete={() => remove(open.id)}
          save={save}
        />
      )}
    </div>
  );
}

interface EditorProps {
  video: Video;
  onChange: (patch: Partial<Video>, now?: boolean) => void;
  onClose: () => void;
  onDelete: () => void;
  save: Save;
}

function Editor({ video: v, onChange, onClose, onDelete, save }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const togglePlatform = (p: (typeof platforms)[number]) =>
    onChange(
      {
        platforms: v.platforms.includes(p)
          ? v.platforms.filter((x) => x !== p)
          : platforms.filter((x) => x === p || v.platforms.includes(x)),
      },
      true,
    );
  const num = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(Number(s) || 0)));

  return (
    <dialog
      ref={dialog}
      class="vb-dialog"
      aria-labelledby="vb-ed-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close();
      }}
    >
      <div class="vb-ed">
        <header class="vb-ed-head">
          <p id="vb-ed-title" class="vb-ed-kicker">
            Video
          </p>
          <span class={`vb-save is-${save}`}>
            {save === 'saving' ? 'Guardando…' : save === 'ok' ? 'Guardado' : ''}
          </span>
          <button type="button" class="vb-x" onClick={() => dialog.current?.close()}>
            Cerrar
          </button>
        </header>

        <div class="vb-steps" role="group" aria-label="Etapa">
          {stageIds.map((s) => (
            <button
              type="button"
              key={s}
              class={`st-${s}`}
              aria-pressed={v.stage === s}
              onClick={() => onChange({ stage: s }, true)}
            >
              {stageLabels[s]}
            </button>
          ))}
        </div>

        <label class="vb-f">
          <span>Título</span>
          <input
            class="vb-title"
            value={v.title}
            maxLength={160}
            placeholder="¿De qué trata el video?"
            onInput={(e) => onChange({ title: e.currentTarget.value })}
          />
        </label>

        <label class="vb-f">
          <span>Gancho · lo primero que dices (3 segundos)</span>
          <textarea
            rows={2}
            value={v.hook}
            maxLength={400}
            placeholder="Una pregunta o frase que haga que se queden."
            onInput={(e) => onChange({ hook: e.currentTarget.value })}
          />
        </label>

        <label class="vb-f">
          <span>
            Guion
            <small>
              {words(v.script)} palabras · ≈ {duration(v.script)}
            </small>
          </span>
          <textarea
            class="vb-script"
            rows={12}
            value={v.script}
            maxLength={20000}
            placeholder={
              'Escribe lo que vas a decir, escena por escena.\n\n1. Gancho…\n2. El problema…\n3. La solución…\n4. Llamado a la acción…'
            }
            onInput={(e) => onChange({ script: e.currentTarget.value })}
          />
        </label>
        {v.script && (
          <button
            type="button"
            class="eq-btn vb-copy"
            onClick={() => {
              void navigator.clipboard?.writeText(v.script).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              });
            }}
          >
            {copied ? 'Guion copiado ✓' : 'Copiar guion'}
          </button>
        )}

        <fieldset class="vb-f">
          <legend>Dónde se publica</legend>
          <div class="vb-chips">
            {platforms.map((p) => (
              <button
                type="button"
                key={p}
                aria-pressed={v.platforms.includes(p)}
                onClick={() => togglePlatform(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </fieldset>

        <label class="vb-f vb-half">
          <span>{v.stage === 'publicado' ? 'Publicado el' : 'Fecha para publicar'}</span>
          <input
            type="date"
            value={v.date}
            onInput={(e) => onChange({ date: e.currentTarget.value }, true)}
          />
        </label>

        {v.stage === 'publicado' && (
          <div class="vb-pub">
            <label class="vb-f">
              <span>Enlace del video</span>
              <input
                type="url"
                inputMode="url"
                value={v.url}
                placeholder="https://www.tiktok.com/@…"
                onInput={(e) => {
                  const url = e.currentTarget.value.trim();
                  if (url === '' || /^https?:\/\/\S+$/.test(url)) onChange({ url });
                }}
              />
            </label>
            <label class="vb-f">
              <span>Vistas</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={v.views ?? ''}
                onInput={(e) => onChange({ views: num(e.currentTarget.value) })}
              />
            </label>
            <label class="vb-f">
              <span>Leads que trajo</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={v.leads ?? ''}
                onInput={(e) => onChange({ leads: num(e.currentTarget.value) })}
              />
            </label>
            {v.url && (
              <a class="vb-link" href={v.url} target="_blank" rel="noopener noreferrer">
                Abrir el video ↗
              </a>
            )}
          </div>
        )}

        <label class="vb-f">
          <span>Notas</span>
          <textarea
            rows={4}
            value={v.notes}
            maxLength={4000}
            placeholder="Ideas sueltas, tomas, música, qué mejorar…"
            onInput={(e) => onChange({ notes: e.currentTarget.value })}
          />
        </label>

        <footer class="vb-ed-foot">
          <button
            type="button"
            class="vb-del"
            onClick={() => {
              if (confirm(`¿Borrar «${v.title || 'este video'}»? No se puede deshacer.`))
                onDelete();
            }}
          >
            Borrar video
          </button>
          <button type="button" class="eq-btn is-primary" onClick={() => dialog.current?.close()}>
            Listo
          </button>
        </footer>
      </div>
    </dialog>
  );
}
