/**
 * CONTENIDO · registro de guiones. Cada video es un proyecto con fecha; cada proyecto guarda sus
 * guiones, cada uno con su fecha. Lista a la izquierda, proyecto abierto a la derecha (en móvil,
 * una cosa a la vez). Guardado automático sobre el mismo tablero de `/api/equipo/videos`.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  blankVideo,
  currentDraft,
  MAX_DRAFTS,
  newDraft,
  normalize,
  type Board as BoardData,
  type Draft,
  type Video,
} from '@/lib/content/videos';
import WebStudio from './WebStudio';
import './guiones.css';

const api = '/api/equipo/videos';
const loginUrl = '/admin/login?next=/equipo/contenido';
type Save = 'ok' | 'saving' | 'error' | 'offline';

const today = () => new Date().toLocaleDateString('en-CA');
/** Día local AAAA-MM-DD de un instante ISO. */
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA');
/** Mediodía UTC: el mismo día en cualquier zona de Latinoamérica. */
const isoOf = (day: string) => `${day}T12:00:00.000Z`;
const fmt = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-PE', { ...opts, timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );
const shortDay = (d: string) => (d ? fmt(d, { day: 'numeric', month: 'short' }) : 'Sin fecha');
const monthName = (key: string) => {
  const s = fmt(`${key}-01`, { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
/** Locución en español: unas 150 palabras por minuto. */
const duration = (t: string) => {
  const s = Math.round((words(t) / 150) * 60);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`;
};
/** Más reciente primero; sin fecha al final. */
const byDate = (a: Video, b: Video) =>
  (b.date || '0000').localeCompare(a.date || '0000') || b.updatedAt.localeCompare(a.updatedAt);
const draftsDesc = (v: Video) =>
  [...v.drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.n - a.n);

export default function Guiones() {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [connected, setConnected] = useState(true);
  const [save, setSave] = useState<Save>('ok');
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  /** Guion abierto en el Estudio de producción (null: vista de guiones). */
  const [producing, setProducing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [focusDraft, setFocusDraft] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const inFlight = useRef(false);
  const queued = useRef<BoardData | null>(null);
  const rev = useRef(0);

  async function load(note = '') {
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (res.status === 401) return location.assign(loginUrl);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { board: BoardData; revision: number; connected: boolean };
      setBoard(normalize(data.board));
      rev.current = data.revision;
      setConnected(data.connected);
      setSave(data.connected ? 'ok' : 'offline');
      setMessage(note);
    } catch {
      setMessage('No pude abrir tus guiones. Revisa tu conexión y recarga.');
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
      if (res.status === 401) return location.assign(loginUrl);
      if (res.status === 409) {
        queued.current = null;
        await load('Había cambios desde otra pestaña: te muestro la versión más reciente.');
        return;
      }
      if (!res.ok) throw new Error();
      rev.current = ((await res.json()) as { revision: number }).revision;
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

  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (save === 'saving' || save === 'error') e.preventDefault();
    };
    addEventListener('beforeunload', leave);
    return () => removeEventListener('beforeunload', leave);
  }, [save]);

  const update = (id: string, patch: Partial<Video>, now = false) => {
    if (!board) return;
    const videos = board.videos.map((v) => {
      if (v.id !== id) return v;
      const next = { ...v, ...patch, updatedAt: new Date().toISOString() };
      // `script` refleja el guion vigente; si queda vacío, el servidor no resucita uno borrado.
      if (patch.drafts) {
        const finalDraft = next.drafts.some((d) => d.id === next.finalDraft)
          ? next.finalDraft
          : null;
        return { ...next, finalDraft, script: currentDraft({ ...next, finalDraft })?.text ?? '' };
      }
      return next;
    });
    commit({ ...board, videos }, now);
  };

  const addProject = () => {
    if (!board || !title.trim()) return;
    const first = { ...newDraft(1), createdAt: isoOf(today()) };
    const v: Video = { ...blankVideo(title, 'guion'), date: today(), drafts: [first] };
    commit({ ...board, videos: [v, ...board.videos] }, true);
    setTitle('');
    setQuery('');
    setOpenId(v.id);
    setFocusDraft(first.id);
  };

  const removeProject = (v: Video) => {
    if (!board || !confirm(`¿Borrar el proyecto «${v.title || 'Sin título'}» y sus guiones?`))
      return;
    commit({ ...board, videos: board.videos.filter((x) => x.id !== v.id) }, true);
    setOpenId(null);
  };

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (board?.videos ?? [])
      .filter(
        (v) =>
          !q ||
          v.title.toLowerCase().includes(q) ||
          v.drafts.some(
            (d) => d.text.toLowerCase().includes(q) || d.note.toLowerCase().includes(q),
          ),
      )
      .sort(byDate);
    const out: { key: string; label: string; items: Video[] }[] = [];
    for (const v of list) {
      const key = v.date ? v.date.slice(0, 7) : 'none';
      let g = out.find((x) => x.key === key);
      if (!g) out.push((g = { key, label: v.date ? monthName(key) : 'Sin fecha', items: [] }));
      g.items.push(v);
    }
    return out;
  }, [board, query]);

  const open = board?.videos.find((v) => v.id === openId) ?? null;

  if (!board)
    return (
      <p class="gx-loading" role="status">
        {message || 'Abriendo tus guiones…'}
      </p>
    );

  if (open && producing !== null)
    return (
      <div class="gx-studio">
        <div class="gx-studio-bar">
          <button
            type="button"
            class="gx-back is-visible"
            disabled={busy}
            onClick={() => setProducing(null)}
          >
            ← Guiones
          </button>
          <p class={`gx-save is-${save}`} role="status" aria-live="polite">
            {save === 'ok' && 'Guardado'}
            {save === 'saving' && 'Guardando…'}
            {save === 'error' && 'Sin guardar · reintento en el próximo cambio'}
            {save === 'offline' && 'Sin base de datos: no se guarda'}
          </p>
        </div>
        <WebStudio
          key={open.id}
          video={open}
          videos={board.videos}
          initialDraft={producing}
          saved={save === 'ok'}
          busy={busy}
          setBusy={setBusy}
          change={(patch, now) => update(open.id, patch, now)}
          pick={(v, d) => {
            setOpenId(v.id);
            setProducing(d?.id ?? '');
          }}
          edit={() => setProducing(null)}
        />
      </div>
    );

  return (
    <div class={`gx${open ? ' has-open' : ''}`}>
      <aside class="gx-side" aria-label="Proyectos">
        <form
          class="gx-new"
          onSubmit={(e) => {
            e.preventDefault();
            addProject();
          }}
        >
          <label class="gx-sr" for="gx-new">
            Nuevo proyecto (un video)
          </label>
          <input
            id="gx-new"
            value={title}
            maxLength={160}
            placeholder="+ Nuevo video y Enter"
            onInput={(e) => setTitle(e.currentTarget.value)}
          />
        </form>
        {board.videos.length > 4 && (
          <>
            <label class="gx-sr" for="gx-q">
              Buscar
            </label>
            <input
              id="gx-q"
              class="gx-search"
              type="search"
              value={query}
              placeholder="Buscar en títulos y guiones"
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
          </>
        )}
        <p class={`gx-save is-${save}`} role="status" aria-live="polite">
          {save === 'ok' && 'Guardado'}
          {save === 'saving' && 'Guardando…'}
          {save === 'error' && 'Sin guardar · reintento en el próximo cambio'}
          {save === 'offline' && 'Sin base de datos: no se guarda'}
        </p>
        {message && <p class="gx-msg">{message}</p>}

        {groups.length === 0 && (
          <p class="gx-empty">
            {query
              ? 'Nada coincide con tu búsqueda.'
              : 'Escribe arriba el tema de tu primer video.'}
          </p>
        )}
        {groups.map((g) => (
          <section key={g.key} class="gx-group">
            <h2>{g.label}</h2>
            <ul>
              {g.items.map((v) => (
                <li key={v.id}>
                  <button
                    type="button"
                    class="gx-item"
                    aria-current={v.id === openId ? 'true' : undefined}
                    onClick={() => setOpenId(v.id)}
                  >
                    <b>{v.title || 'Sin título'}</b>
                    <span>
                      {shortDay(v.date)} · {v.drafts.length}{' '}
                      {v.drafts.length === 1 ? 'guion' : 'guiones'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </aside>

      <section class="gx-main" aria-label="Proyecto abierto">
        {open ? (
          <Project
            key={open.id}
            video={open}
            focusDraft={focusDraft}
            onFocused={() => setFocusDraft(null)}
            onChange={(patch, now) => update(open.id, patch, now)}
            onBack={() => setOpenId(null)}
            onProduce={(draftId) => setProducing(draftId)}
            onDelete={() => removeProject(open)}
          />
        ) : (
          <p class="gx-hint">Elige un video de la lista o crea uno nuevo.</p>
        )}
      </section>
    </div>
  );
}

interface ProjectProps {
  video: Video;
  focusDraft: string | null;
  onFocused: () => void;
  onChange: (patch: Partial<Video>, now?: boolean) => void;
  onBack: () => void;
  onProduce: (draftId: string) => void;
  onDelete: () => void;
}

function Project({
  video: v,
  focusDraft,
  onFocused,
  onChange,
  onBack,
  onProduce,
  onDelete,
}: ProjectProps) {
  const drafts = draftsDesc(v);
  const full = v.drafts.length >= MAX_DRAFTS;
  const setDraft = (id: string, patch: Partial<Draft>, now = false) =>
    onChange({ drafts: v.drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)) }, now);

  const addDraft = (text = '') => {
    if (full) return;
    const n = v.drafts.reduce((m, d) => Math.max(m, d.n), 0) + 1;
    const d = { ...newDraft(n, text), createdAt: isoOf(today()) };
    onChange({ drafts: [...v.drafts, d] }, true);
    return d;
  };

  return (
    <article class="gx-proj">
      <button type="button" class="gx-back" onClick={onBack}>
        ← Videos
      </button>
      <div class="gx-head">
        <label class="gx-sr" for="gx-title">
          Título del video
        </label>
        <input
          id="gx-title"
          class="gx-title"
          value={v.title}
          maxLength={160}
          placeholder="Título del video"
          onInput={(e) => onChange({ title: e.currentTarget.value })}
        />
        <label class="gx-date">
          <span>Fecha</span>
          <input
            type="date"
            value={v.date}
            onInput={(e) => onChange({ date: e.currentTarget.value }, true)}
          />
        </label>
      </div>

      <div class="gx-bar">
        <h2>
          Guiones <span>{v.drafts.length}</span>
        </h2>
        <button type="button" class="eq-btn is-primary" disabled={full} onClick={() => addDraft()}>
          + Nuevo guion
        </button>
      </div>
      {full && <p class="gx-msg">Llegaste a {MAX_DRAFTS} guiones: borra uno para agregar otro.</p>}
      {drafts.length === 0 && <p class="gx-empty">Sin guiones todavía.</p>}

      <ol class="gx-drafts">
        {drafts.map((d) => (
          <DraftCard
            key={d.id}
            draft={d}
            autoFocus={d.id === focusDraft}
            onFocused={onFocused}
            canDuplicate={!full}
            onChange={(patch, now) => setDraft(d.id, patch, now)}
            onDuplicate={() => addDraft(d.text)}
            onProduce={() => onProduce(d.id)}
            onDelete={() => {
              if (d.text.trim() && !confirm('¿Borrar este guion?')) return;
              onChange({ drafts: v.drafts.filter((x) => x.id !== d.id) }, true);
            }}
          />
        ))}
      </ol>

      <button type="button" class="gx-del" onClick={onDelete}>
        Borrar proyecto
      </button>
    </article>
  );
}

interface DraftProps {
  draft: Draft;
  autoFocus: boolean;
  onFocused: () => void;
  canDuplicate: boolean;
  onChange: (patch: Partial<Draft>, now?: boolean) => void;
  onDuplicate: () => void;
  onProduce: () => void;
  onDelete: () => void;
}

function DraftCard({
  draft: d,
  autoFocus,
  onFocused,
  canDuplicate,
  onChange,
  onDuplicate,
  onProduce,
  onDelete,
}: DraftProps) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const grow = () => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  };
  useEffect(grow, [d.text]);
  useEffect(() => {
    if (!autoFocus) return;
    area.current?.focus();
    onFocused();
  }, [autoFocus]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(d.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      area.current?.select();
    }
  };

  return (
    <li class="gx-draft">
      <div class="gx-dhead">
        <span class="gx-n">v{d.n}</span>
        <input
          type="date"
          aria-label={`Fecha del guion v${d.n}`}
          value={dayOf(d.createdAt)}
          onInput={(e) => {
            const day = e.currentTarget.value;
            if (day) onChange({ createdAt: isoOf(day) }, true);
          }}
        />
        <input
          class="gx-note"
          aria-label={`Nota del guion v${d.n}`}
          value={d.note}
          maxLength={300}
          placeholder="Nota (opcional): gancho nuevo, para TikTok…"
          onInput={(e) => onChange({ note: e.currentTarget.value })}
        />
      </div>
      <textarea
        ref={area}
        aria-label={`Texto del guion v${d.n}`}
        value={d.text}
        maxLength={20_000}
        rows={6}
        placeholder="Escribe o pega el guion aquí…"
        onInput={(e) => onChange({ text: e.currentTarget.value })}
      />
      <div class="gx-dfoot">
        <span>
          {words(d.text)} palabras · ~{duration(d.text)}
        </span>
        <button type="button" onClick={copy} disabled={!d.text.trim()}>
          {copied ? 'Copiado' : 'Copiar'}
        </button>
        <button type="button" onClick={onDuplicate} disabled={!canDuplicate || !d.text.trim()}>
          Duplicar
        </button>
        <button type="button" class="is-danger" onClick={onDelete}>
          Borrar
        </button>
        <button type="button" class="is-produce" onClick={onProduce} disabled={!d.text.trim()}>
          Producir ▶
        </button>
      </div>
    </li>
  );
}
