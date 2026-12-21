/**
 * CONTENIDO · proyectos audiovisuales. Tres vistas sobre los mismos datos: Tablero (etapas),
 * Guiones (registro por proyecto y por mes, con versiones y puntaje) y Calendario. Cada proyecto
 * guarda versiones de su guion (v1, v2…) con puntaje 1–100; al marcar una como definitiva el
 * proyecto queda cerrado hasta que se reabra. Guardado automático.
 */
import { narration } from '@/lib/content/narration';
import FromChat from './FromChat';
import Production from './Production';
import WebStudio from './WebStudio';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  blankVideo,
  currentDraft,
  MAX_DRAFTS,
  newDraft,
  normalize,
  platforms,
  stageHints,
  stageIds,
  stageLabels,
  type Board as BoardData,
  type Draft,
  type StageId,
  type Video,
} from '@/lib/content/videos';
import { scoreScript, type ScriptScore } from '@/lib/content/scriptScore';
import './board.css';

type View = 'estudio' | 'tablero' | 'guiones' | 'calendario';
const views: { id: View; label: string }[] = [
  { id: 'estudio', label: 'Estudio de producción' },
  { id: 'tablero', label: 'Tablero' },
  { id: 'guiones', label: 'Guiones' },
  { id: 'calendario', label: 'Calendario' },
];
const tier = (n: number) => (n >= 80 ? 'top' : n >= 60 ? 'good' : n >= 40 ? 'mid' : 'low');
const byN = (a: Draft, b: Draft) => a.n - b.n;
/** Fecha local AAAA-MM-DD de un instante ISO (la versión se escribió ese día, en tu zona). */
const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA');
const monthKey = (d: string) => d.slice(0, 7);
const monthName = (key: string) => {
  const s = new Intl.DateTimeFormat('es-PE', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${key}-01T00:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const api = '/api/equipo/videos';
type Save = 'ok' | 'saving' | 'error' | 'offline';

const nextStage = (s: StageId): StageId | null => stageIds[stageIds.indexOf(s) + 1] ?? null;
const words = (t: string) => (narration(t) ? narration(t).split(/\s+/).length : 0);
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
  const [view, setView] = useState<View>('estudio');
  const [selection, select] = useState({ video: '', draft: '' });
  const [busy, setBusy] = useState(false);
  const launch = (v: Video, d?: Draft) => {
    select({ video: v.id, draft: d?.id ?? '' });
    localStorage.setItem('xp-ws-project', v.id);
    setOpenId(null);
    pick('estudio');
  };
  useEffect(() => {
    const saved = localStorage.getItem('xp-vb-view');
    select({ video: localStorage.getItem('xp-ws-project') || '', draft: '' });
    if (saved === 'guiones' || saved === 'calendario' || saved === 'tablero') setView(saved);
  }, []);
  const pick = (v: View) => {
    setView(v);
    localStorage.setItem('xp-vb-view', v);
  };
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
      setBoard(normalize(data.board));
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
  const add = (title: string, stage: StageId = 'idea', date = '') => {
    if (!board || !title.trim()) return null;
    const v = { ...blankVideo(title, stage), date };
    if (view === 'estudio') v.drafts = [newDraft(1)];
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
  const closedCount = (board?.videos ?? []).filter((v) => v.finalDraft).length;
  const active = board?.videos.find((v) => v.id === selection.video) ?? board?.videos[0];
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
            if (busy) return;
            const created = add(draft);
            if (created) {
              setDraft('');
              if (view === 'estudio') launch(created);
            }
          }}
        >
          <label class="vb-sr" for="vb-new">
            Nuevo proyecto audiovisual
          </label>
          <input
            id="vb-new"
            value={draft}
            maxLength={160}
            placeholder="Nuevo proyecto: escribe el tema y pulsa Enter…"
            onInput={(e) => setDraft(e.currentTarget.value)}
          />
          <button class="eq-btn is-primary" type="submit" disabled={busy || !draft.trim()}>
            Agregar
          </button>
        </form>
        <FromChat
          board={board}
          disabled={busy || !connected || save !== 'ok'}
          revision={() => rev.current}
          saved={({ board: next, revision, videoId, draftId }) => {
            const video = next.videos.find((item) => item.id === videoId)!;
            const version = video.drafts.find((item) => item.id === draftId)!;
            rev.current = revision;
            setBoard(next);
            setMessage('Guardado desde el chat · ' + video.title + ' · v' + version.n);
            launch(video, version);
          }}
        />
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
          <b>{closedCount}</b> con guion definitivo
        </span>
        <span>
          <b>{totalLeads}</b> leads de videos
        </span>
      </p>

      <div class="vb-views" role="group" aria-label="Vista">
        {views.map((x) => (
          <button
            type="button"
            key={x.id}
            disabled={busy}
            aria-pressed={view === x.id}
            onClick={() => pick(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      {view === 'estudio' &&
        (active ? (
          <WebStudio
            key={active.id}
            video={active}
            videos={board.videos}
            initialDraft={selection.draft}
            saved={save === 'ok'}
            busy={busy}
            setBusy={setBusy}
            change={(patch, now) => update(active.id, patch, now)}
            pick={launch}
            edit={() => setOpenId(active.id)}
          />
        ) : (
          <p>Escribe el título de tu primer proyecto arriba para comenzar.</p>
        ))}
      {view === 'guiones' && <Registry videos={board.videos} onOpen={setOpenId} />}
      {view === 'calendario' && (
        <Calendar
          videos={board.videos}
          onOpen={setOpenId}
          onAdd={(title, date) => add(title, 'idea', date)}
        />
      )}

      <div class="vb-cols" hidden={view !== 'tablero'}>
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
                        <DraftChip video={v} />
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
          launch={launch}
          onClose={() => setOpenId(null)}
          onDelete={() => remove(open.id)}
          save={save}
        />
      )}
    </div>
  );
}

interface EditorProps {
  launch: (v: Video, d: Draft) => void;
  video: Video;
  onChange: (patch: Partial<Video>, now?: boolean) => void;
  onClose: () => void;
  onDelete: () => void;
  save: Save;
}

function Editor({ launch, video: v, onChange, onClose, onDelete, save }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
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
            Proyecto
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
            placeholder="¿De qué trata el proyecto?"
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

        <Versions launch={launch} save={save} video={v} onChange={onChange} />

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
              if (
                confirm(
                  `¿Borrar «${v.title || 'este proyecto'}» y todas sus versiones? No se puede deshacer.`,
                )
              )
                onDelete();
            }}
          >
            Borrar proyecto
          </button>
          <button type="button" class="eq-btn is-primary" onClick={() => dialog.current?.close()}>
            Listo
          </button>
        </footer>
      </div>
    </dialog>
  );
}

/* ───────────────────────── Versiones del guion ───────────────────────── */

function Versions({
  launch,
  save,
  video: v,
  onChange,
}: {
  launch: EditorProps['launch'];
  save: Save;
  video: Video;
  onChange: (patch: Partial<Video>, now?: boolean) => void;
}) {
  const drafts = [...v.drafts].sort(byN);
  const [sel, setSel] = useState<string | null>(() => currentDraft(v)?.id ?? null);
  const [copied, setCopied] = useState(false);
  const d = drafts.find((x) => x.id === sel) ?? drafts[drafts.length - 1] ?? null;
  const closed = Boolean(v.finalDraft);
  const final = drafts.find((x) => x.id === v.finalDraft) ?? null;
  const score = useMemo(
    () => scoreScript(d?.text ?? '', v.hook, v.platforms.includes('YouTube')),
    [d?.text, v.hook, v.platforms],
  );

  /** Aplica cambios a las versiones y mantiene `script` igual al texto que manda. */
  const apply = (
    next: Draft[],
    finalDraft = v.finalDraft,
    extra: Partial<Video> = {},
    now = false,
  ) => {
    const pickd = next.find((x) => x.id === finalDraft) ?? [...next].sort(byN).at(-1);
    onChange({ drafts: next, finalDraft, script: pickd?.text ?? '', ...extra }, now);
  };
  const write = (text: string) => {
    if (closed) return;
    if (!d) {
      const first = newDraft(1, text);
      setSel(first.id);
      apply([first], null, v.stage === 'idea' ? { stage: 'guion' } : {});
      return;
    }
    apply(drafts.map((x) => (x.id === d.id ? { ...x, text } : x)));
  };
  const addVersion = () => {
    const n = (drafts.at(-1)?.n ?? 0) + 1;
    const next = newDraft(n, d?.text ?? '');
    setSel(next.id);
    apply([...drafts, next], v.finalDraft, v.stage === 'idea' ? { stage: 'guion' } : {}, true);
  };
  const removeVersion = () => {
    if (!d || d.id === v.finalDraft) return;
    if (d.text.trim() && !confirm(`¿Borrar la versión ${d.n}? No se puede deshacer.`)) return;
    const next = drafts.filter((x) => x.id !== d.id);
    setSel(next.at(-1)?.id ?? null);
    apply(next, v.finalDraft, {}, true);
  };
  const markFinal = () => {
    if (!d) return;
    apply(drafts, d.id, v.stage === 'idea' || v.stage === 'guion' ? { stage: 'grabar' } : {}, true);
  };

  return (
    <section class="vb-vers" aria-labelledby="vb-vers-h">
      <header class="vb-vers-head">
        <h3 id="vb-vers-h">Guiones</h3>
        <small>
          {drafts.length
            ? `${drafts.length} ${drafts.length === 1 ? 'versión' : 'versiones'}`
            : 'Aún sin versiones'}
        </small>
      </header>

      {closed && final && (
        <div class="vb-final" role="status">
          <p>
            <b>★ Guion definitivo: versión {final.n}</b> ·{' '}
            {scoreScript(final.text, v.hook, v.platforms.includes('YouTube')).total}
            /100. El proyecto quedó cerrado.
          </p>
          <button type="button" class="eq-btn" onClick={() => apply(drafts, null, {}, true)}>
            Reabrir para seguir editando
          </button>
        </div>
      )}

      {drafts.length > 0 && (
        <div class="vb-tabs" role="group" aria-label="Versiones del guion">
          {drafts.map((x) => {
            const n = scoreScript(x.text, v.hook, v.platforms.includes('YouTube')).total;
            return (
              <button
                type="button"
                key={x.id}
                aria-pressed={x.id === d?.id}
                class={x.id === v.finalDraft ? 'is-final' : ''}
                onClick={() => setSel(x.id)}
              >
                {x.id === v.finalDraft && <span aria-hidden="true">★ </span>}v{x.n}
                <span class={`vb-pill t-${tier(n)}`}>{n}</span>
              </button>
            );
          })}
          {!closed && (
            <button
              type="button"
              class="vb-tab-add"
              onClick={addVersion}
              disabled={drafts.length >= MAX_DRAFTS}
              title="Copia esta versión para mejorarla sin perder la anterior"
            >
              + Versión {(drafts.at(-1)?.n ?? 0) + 1}
            </button>
          )}
        </div>
      )}

      <label class="vb-f">
        <span>
          {d ? `Versión ${d.n}` : 'Versión 1'}
          {d && (
            <small>
              escrita el {shortDate(localDay(d.createdAt))} · {words(d.text)} palabras · ≈{' '}
              {duration(d.text)}
            </small>
          )}
        </span>
        <textarea
          class="vb-script"
          rows={12}
          value={d?.text ?? ''}
          maxLength={20000}
          readOnly={closed}
          placeholder={
            'Escribe lo que vas a decir, escena por escena.\n\n1. Gancho…\n2. El problema…\n3. La solución…\n4. Llamado a la acción…'
          }
          onInput={(e) => write(e.currentTarget.value)}
        />
      </label>

      {d && (
        <label class="vb-f">
          <span>Qué cambió en esta versión</span>
          <input
            value={d.note}
            maxLength={300}
            readOnly={closed}
            placeholder="Ej.: gancho más corto, cierre con WhatsApp"
            onInput={(e) => {
              const note = e.currentTarget.value;
              apply(drafts.map((x) => (x.id === d.id ? { ...x, note } : x)));
            }}
          />
        </label>
      )}

      {d && d.text.trim() && <ScoreCard score={score} />}
      {d && d.text.trim() && (!closed || d.id === final?.id) && (
        <>
          <button type="button" class="eq-btn is-primary" onClick={() => launch(v, d)}>
            Abrir en Estudio de producción →
          </button>
          <details>
            <summary>Motor anterior de escritorio</summary>
            <Production video={v} draft={d} saved={save === 'ok'} />
          </details>
        </>
      )}

      {d && (
        <div class="vb-vers-actions">
          {!closed && d.text.trim() && (
            <button type="button" class="eq-btn is-primary" onClick={markFinal}>
              ★ Marcar versión {d.n} como definitiva
            </button>
          )}
          {d.text && (
            <button
              type="button"
              class="eq-btn"
              onClick={() => {
                void navigator.clipboard?.writeText(d.text).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                });
              }}
            >
              {copied ? 'Copiado ✓' : `Copiar v${d.n}`}
            </button>
          )}
          {!closed && (
            <button type="button" class="vb-del" onClick={removeVersion}>
              Borrar versión
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ScoreCard({ score }: { score: ScriptScore }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div class={`vb-score t-${tier(score.total)}`}>
      <div class="vb-ring" role="img" aria-label={`Puntaje ${score.total} de 100: ${score.grade}`}>
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={r} class="bg" />
          <circle
            cx="40"
            cy="40"
            r={r}
            class="fg"
            stroke-dasharray={`${(score.total / 100) * c} ${c}`}
          />
        </svg>
        <b>{score.total}</b>
        <span>/100</span>
      </div>
      <div class="vb-score-body">
        <p class="vb-grade">{score.grade}</p>
        <ul>
          {score.criteria.map((k) => (
            <li key={k.id}>
              <span class="k">{k.label}</span>
              <span class="bar" aria-hidden="true">
                <i style={{ width: `${(k.pts / k.max) * 100}%` }} />
              </span>
              <span class="n">
                {k.pts}/{k.max}
              </span>
              {k.tip && <small>{k.tip}</small>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Chip de la tarjeta: versión que manda y su puntaje. */
function DraftChip({ video: v }: { video: Video }) {
  const d = currentDraft(v);
  if (!d || !d.text.trim()) return null;
  const n = scoreScript(d.text, v.hook, v.platforms.includes('YouTube')).total;
  return (
    <span class={`chip vb-dchip t-${tier(n)}`}>
      {v.finalDraft ? '★ ' : ''}v{d.n} · {n}
    </span>
  );
}

/* ───────────────────────── Registro de guiones ───────────────────────── */

type Filter = 'todos' | 'curso' | 'definitivos';

function Registry({ videos, onOpen }: { videos: Video[]; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('todos');
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = videos.filter(
      (v) =>
        (filter === 'todos' ||
          (filter === 'definitivos' ? Boolean(v.finalDraft) : !v.finalDraft)) &&
        (!needle ||
          v.title.toLowerCase().includes(needle) ||
          v.drafts.some((d) => d.text.toLowerCase().includes(needle))),
    );
    const map = new Map<string, Video[]>();
    for (const v of list) {
      const k = v.date ? monthKey(v.date) : 'sin-fecha';
      map.set(k, [...(map.get(k) ?? []), v]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => (a === 'sin-fecha' ? 1 : b === 'sin-fecha' ? -1 : b.localeCompare(a)))
      .map(([k, vs]) => [k, vs.sort(order)] as const);
  }, [videos, filter, q]);

  return (
    <div class="vb-reg">
      <div class="vb-reg-tools">
        <div class="vb-seg" role="group" aria-label="Filtrar proyectos">
          {(
            [
              ['todos', 'Todos'],
              ['curso', 'En curso'],
              ['definitivos', 'Definitivos'],
            ] as const
          ).map(([id, label]) => (
            <button
              type="button"
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label class="vb-sr" for="vb-q">
          Buscar en guiones
        </label>
        <input
          id="vb-q"
          class="vb-q"
          type="search"
          value={q}
          placeholder="Buscar en títulos y guiones…"
          onInput={(e) => setQ(e.currentTarget.value)}
        />
      </div>

      {groups.length === 0 && <p class="vb-empty">No hay proyectos con ese filtro.</p>}
      {groups.map(([k, vs]) => (
        <section
          key={k}
          class="vb-month"
          aria-label={k === 'sin-fecha' ? 'Sin fecha' : monthName(k)}
        >
          <h2>
            {k === 'sin-fecha' ? 'Sin fecha' : monthName(k)} <span>{vs.length}</span>
          </h2>
          <ul>
            {vs.map((v) => {
              const ds = [...v.drafts].sort(byN);
              return (
                <li key={v.id} class={`st-${v.stage}`}>
                  <button type="button" class="vb-row" onClick={() => onOpen(v.id)}>
                    <span class="vb-row-date">{v.date ? shortDate(v.date) : '—'}</span>
                    <span class="vb-row-main">
                      <b>{v.title || 'Sin título'}</b>
                      <span class="vb-row-sub">
                        <span class="vb-stage">{stageLabels[v.stage]}</span>
                        {v.finalDraft ? (
                          <span class="vb-done">★ Definitivo</span>
                        ) : ds.length ? (
                          <span>En versión {ds.at(-1)?.n}</span>
                        ) : (
                          <span>Sin guion</span>
                        )}
                      </span>
                    </span>
                    <span class="vb-trend" aria-label="Puntaje por versión">
                      {ds.map((d) => {
                        const n = scoreScript(
                          d.text,
                          v.hook,
                          v.platforms.includes('YouTube'),
                        ).total;
                        return (
                          <span
                            key={d.id}
                            class={`vb-pill t-${tier(n)}${d.id === v.finalDraft ? ' is-final' : ''}`}
                          >
                            v{d.n} {n}
                          </span>
                        );
                      })}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ───────────────────────── Calendario ───────────────────────── */

interface DayItem {
  kind: 'project' | 'draft';
  video: Video;
  label: string;
}
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function Calendar({
  videos,
  onOpen,
  onAdd,
}: {
  videos: Video[];
  onOpen: (id: string) => void;
  onAdd: (title: string, date: string) => unknown;
}) {
  const today = new Date().toLocaleDateString('en-CA');
  const [month, setMonth] = useState(monthKey(today));
  const shift = (delta: number) => {
    const [y, m] = month.split('-').map(Number) as [number, number];
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7));
  };

  const items = useMemo(() => {
    const map = new Map<string, DayItem[]>();
    const push = (day: string, it: DayItem) => map.set(day, [...(map.get(day) ?? []), it]);
    for (const v of videos) {
      if (v.date) push(v.date, { kind: 'project', video: v, label: v.title || 'Sin título' });
      for (const d of v.drafts)
        push(localDay(d.createdAt), {
          kind: 'draft',
          video: v,
          label: `v${d.n} · ${v.title || 'Sin título'}`,
        });
    }
    return map;
  }, [videos]);

  const cells = useMemo(() => {
    const [y, m] = month.split('-').map(Number) as [number, number];
    const first = new Date(Date.UTC(y, m - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7; // lunes = 0
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const out: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let i = 1; i <= days; i++) out.push(`${month}-${String(i).padStart(2, '0')}`);
    while (out.length % 7) out.push(null);
    return out;
  }, [month]);

  const undated = videos.filter((v) => !v.date && v.stage !== 'publicado').length;
  const agenda = cells.filter((c): c is string => Boolean(c && items.get(c)?.length));

  const addOn = (day: string) => {
    const title = prompt(`Nuevo proyecto para el ${shortDate(day)}:`);
    if (title?.trim()) onAdd(title, day);
  };
  const Item = ({ it }: { it: DayItem }) => (
    <button
      type="button"
      class={`vb-ev ${it.kind === 'draft' ? 'is-draft' : `st-${it.video.stage}`}`}
      onClick={() => onOpen(it.video.id)}
      title={it.kind === 'draft' ? `Versión escrita: ${it.label}` : it.label}
    >
      {it.kind === 'draft' ? '✎ ' : it.video.finalDraft ? '★ ' : ''}
      {it.label}
    </button>
  );

  return (
    <div class="vb-cal">
      <div class="vb-cal-head">
        <button type="button" class="vb-x" onClick={() => shift(-1)} aria-label="Mes anterior">
          ‹
        </button>
        <h2>{monthName(month)}</h2>
        <button type="button" class="vb-x" onClick={() => shift(1)} aria-label="Mes siguiente">
          ›
        </button>
        {month !== monthKey(today) && (
          <button type="button" class="vb-x" onClick={() => setMonth(monthKey(today))}>
            Hoy
          </button>
        )}
        <p class="vb-legend">
          {stageIds.map((s) => (
            <span key={s} class={`st-${s}`}>
              {stageLabels[s]}
            </span>
          ))}
          <span class="is-draft">✎ versión escrita</span>
        </p>
      </div>

      <div class="vb-grid" role="grid" aria-label={`Calendario de ${monthName(month)}`}>
        {weekdays.map((w) => (
          <div key={w} class="vb-wd" role="columnheader">
            {w}
          </div>
        ))}
        {cells.map((c, i) => {
          if (!c) return <div key={`e${i}`} class="vb-day is-out" aria-hidden="true" />;
          const list = items.get(c) ?? [];
          return (
            <div key={c} class={`vb-day${c === today ? ' is-today' : ''}`} role="gridcell">
              <button
                type="button"
                class="vb-dnum"
                onClick={() => addOn(c)}
                aria-label={`${shortDate(c)}: agregar proyecto`}
                title="Agregar un proyecto en esta fecha"
              >
                {Number(c.slice(8))}
              </button>
              {list.slice(0, 3).map((it, k) => (
                <Item key={k} it={it} />
              ))}
              {list.length > 3 && <span class="vb-more">+{list.length - 3} más</span>}
            </div>
          );
        })}
      </div>

      <div class="vb-agenda">
        {agenda.length === 0 && <p class="vb-empty">Nada programado este mes.</p>}
        {agenda.map((c) => (
          <section key={c} class={c === today ? 'is-today' : ''}>
            <h3>{shortDate(c)}</h3>
            {(items.get(c) ?? []).map((it, k) => (
              <Item key={k} it={it} />
            ))}
          </section>
        ))}
      </div>

      {undated > 0 && (
        <p class="vb-undated">
          {undated} {undated === 1 ? 'proyecto en curso no tiene' : 'proyectos en curso no tienen'}{' '}
          fecha: ábrelos y ponles una para verlos aquí.
        </p>
      )}
    </div>
  );
}
