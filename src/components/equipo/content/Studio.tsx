import { useEffect, useRef, useState } from 'preact/hooks';
import type { Engine, Project } from '@/lib/content-engine/content-engine.schema';
import { maxBytes } from '@/lib/content-engine/vocabulary';
import { download, tabs, now, next } from './common';
import { Overview } from './Overview';
import { Research, Arena, Script } from './Editorial';
import { Production, Distribution, Growth, Finance } from './Pipeline';
import './studio.css';

const api = '/api/equipo/contenido';
const views = [Overview, Research, Arena, Script, Production, Distribution, Growth, Finance];
interface Session {
  document: Engine;
  revision: number;
  connected: boolean;
}
async function request(body: unknown): Promise<Pick<Session, 'document' | 'revision'>> {
  const response = await fetch(api, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error ?? 'No se pudo guardar.');
  return result;
}
export default function Studio() {
  const [initial, open] = useState<Session>();
  const [error, fail] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(api, { signal: controller.signal });
        if (response.status === 401) {
          window.location.replace('/admin/login?next=/equipo/contenido/avanzado');
          return;
        }
        if (!response.ok) throw Error();
        open(await response.json());
      } catch {
        if (!controller.signal.aborted)
          fail('No se pudo abrir el banco. Comprueba la conexión y la migración.');
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  if (initial) return <Workspace initial={initial} />;
  return (
    <main class="ce">
      <p role="status">{error || 'Abriendo el estudio…'}</p>
      {error && <a href="/equipo/contenido/avanzado">Reintentar</a>}
    </main>
  );
}
function Workspace({ initial }: { initial: Session }) {
  const [state, set] = useState<Session>(initial),
    [tab, select] = useState(0),
    [error, fail] = useState(''),
    [busy, lock] = useState(false),
    [notice, say] = useState(''),
    [dirty, mark] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const [recovery, recover] = useState<Engine | null>(null);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty || busy) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, [dirty, busy]);
  const { document: doc, revision, connected } = state;
  const p = doc.projects.find((x) => x.id === doc.active)!;
  const backup = () => {
    download('xapiensys-v4-r' + revision, doc);
    mark(false);
  };
  function go(i: number) {
    select(i);
    fail('');
    say('');
    window.scrollTo(0, 0);
  }
  async function commit(document: Engine, message: string, after?: number) {
    if (pending.current) return;
    pending.current = true;
    lock(true);
    fail('');
    say('');
    try {
      const result = await request({ document, revision, validateOnly: !connected });
      recover(null);
      set({ ...result, connected });
      mark(!connected);
      if (after !== undefined) go(after);
      say(message + (connected ? ' · Guardado' : ' · En memoria, exporta una copia'));
    } catch (e) {
      recover(document);
      fail(e instanceof Error ? e.message : 'Error de conexión. Reintenta.');
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  function edit(label: string, fn: (draft: Project) => void) {
    const document = structuredClone(doc);
    const draft = document.projects.find((x) => x.id === p.id)!;
    fn(draft);
    draft.version++;
    draft.updatedAt = now();
    draft.history = [{ at: draft.updatedAt, action: label }, ...draft.history].slice(0, 100);
    void commit(document, label);
  }
  const choose = (id: string) => {
    if (id === doc.active) go(next(p)[1]);
    else void commit({ ...doc, active: id }, 'Proyecto activo', 0);
  };
  const create = (project: Project) =>
    void commit(
      { ...doc, active: project.id, projects: [project, ...doc.projects] },
      'Idea creada',
      1,
    );
  async function restore(file: File) {
    try {
      if (file.size > maxBytes) throw Error('El archivo supera 1 MiB.');
      const result = await request({
        document: JSON.parse(await file.text()),
        revision,
        validateOnly: true,
      });
      if (
        !confirm(
          '¿Reemplazar el banco compartido por ' +
            result.document.projects.length +
            ' proyectos? Se descargará la versión actual antes de restaurar.',
        )
      )
        return;
      backup();
      await commit(result.document, 'Copia restaurada', 0);
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Copia inválida.');
    }
  }
  const View = views[tab]!;
  return (
    <main class="ce">
      <header>
        <a href="/equipo" class="logo">
          <b>✕</b> XAPIENSYS <span>/ Command</span>
        </a>
        <div class="tools">
          <small>{connected ? 'Equipo · r' + revision : 'Solo memoria'}</small>
          <button onClick={backup}>Exportar</button>
          <button disabled={busy} onClick={() => input.current?.click()}>
            Restaurar
          </button>
          <input
            hidden
            type="file"
            ref={input}
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = '';
              if (f) void restore(f);
            }}
          />
        </div>
      </header>
      <div class="shell">
        <aside>
          <strong>
            Content Engine <em>V4</em>
          </strong>
          <nav aria-label="Estudio">
            {tabs.map((t, i) => (
              <button aria-current={tab === i ? 'page' : undefined} onClick={() => go(i)}>
                <small>0{i + 1}</small> {t}
              </button>
            ))}
          </nav>
          <div class="legacy">
            <a href="/admin/agenda">Agenda de reels →</a>
            <a href="/admin/guiones">Guiones previos →</a>
          </div>
        </aside>
        <article>
          <div class="top">
            <h1>{tab ? tabs[tab] : 'Centro de operaciones'}</h1>
            <select
              aria-label="Proyecto activo"
              value={p.id}
              disabled={busy}
              onChange={(e) => choose(e.currentTarget.value)}
            >
              {doc.projects.map((x) => (
                <option value={x.id}>{x.idea}</option>
              ))}
            </select>
          </div>
          {!connected && (
            <p class="warning">
              Sin base de datos. Exporta antes de salir para recuperar el trabajo en otra sesión.
            </p>
          )}
          <div class="feedback" role="status" aria-live="polite">
            {busy ? 'Guardando…' : error ? <span role="alert">{error}</span> : notice}
          </div>
          {recovery && (
            <button onClick={() => download('cambios-sin-guardar', recovery)}>
              Descargar intento sin guardar
            </button>
          )}
          {tab > 0 && (
            <p class="crumb">
              {p.idea} <em>{p.stage}</em>
            </p>
          )}
          <fieldset disabled={busy} key={p.id + ':' + tab}>
            <View key={p.version + ':' + revision} {...{ p, edit, go, doc, choose, create }} />
          </fieldset>
        </article>
      </div>
    </main>
  );
}
