import { useState, useEffect, useRef } from 'preact/hooks';
import { currentDraft, newDraft, MAX_DRAFTS, type Video, type Draft } from '@/lib/content/videos';
import {
  type Studio,
  type Outcome,
  outcomeSchema,
  type Shot,
  sequence,
  cutPlan,
  record,
  blocksOf,
  timecode,
  fingerprint,
  initialStudio,
} from '@/lib/content/webStudio';
import { media, renderFilm, recordingType } from './webRender';
import './studio.css';
const stages = ['Guion', 'Dirección', 'Secuencia', 'Montaje', 'Entregas'];
type Props = {
  video: Video;
  videos: Video[];
  initialDraft: string;
  saved: boolean;
  busy: boolean;
  setBusy: (b: boolean) => void;
  change: (patch: Partial<Video>, now?: boolean) => void;
  pick: (v: Video, d?: Draft) => void;
  edit: () => void;
};
const api = '/api/equipo/direccion';
async function result(r: Response) {
  const data = await r.json();
  if (!r.ok) throw Error(data.error || 'Revisa tu sesión y conexión.');
  return data;
}
export default function WebStudio(props: Props) {
  const { video: v, videos, initialDraft, busy, pick, change, edit } = props;
  const [id, select] = useState(initialDraft);
  useEffect(() => {
    if (initialDraft) select(initialDraft);
  }, [initialDraft]);
  const d = v.drafts.find((x) => x.id === id) || currentDraft(v);
  function add() {
    const next = newDraft(Math.max(0, ...v.drafts.map((x) => x.n)) + 1, d?.text || v.script);
    change(
      {
        drafts: [...v.drafts, next],
        script: next.text,
        finalDraft: null,
        stage: v.stage === 'idea' ? 'guion' : v.stage,
      },
      true,
    );
    select(next.id);
  }
  return (
    <section class="ws">
      <div class="ws-project">
        <label>
          Proyecto
          <select
            disabled={busy}
            onChange={(e) => pick(videos.find((x) => x.id === e.currentTarget.value)!)}
            value={v.id}
          >
            {videos.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
        </label>
        {d && (
          <label>
            Versión
            <select disabled={busy} value={d.id} onChange={(e) => select(e.currentTarget.value)}>
              {v.drafts.map((x) => (
                <option value={x.id} key={x.id}>
                  v{x.n}
                  {v.finalDraft === x.id ? ' · final' : ''}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          class="eq-btn"
          disabled={
            busy ||
            !!v.finalDraft ||
            v.drafts.length >= MAX_DRAFTS ||
            v.drafts.some((x) => x.n >= 99)
          }
          onClick={add}
        >
          {d ? '+ Nueva versión' : 'Crear guion'}
        </button>
        <button type="button" disabled={busy} class="eq-btn" onClick={edit}>
          Ficha del video
        </button>
      </div>
      {d ? (
        <Workspace key={d.id} {...props} draft={d} />
      ) : (
        <div class="ws-empty">
          <h2>Empieza con el guion</h2>
          <p>
            Crea la primera versión para definir la audiencia, guardar referencias y preparar el
            montaje.
          </p>
          <button type="button" class="eq-btn is-primary" onClick={add}>
            Crear primera versión
          </button>
        </div>
      )}
    </section>
  );
}
function Workspace({ video: v, draft: d, saved, busy, setBusy, change }: Props & { draft: Draft }) {
  const path = '/api/equipo/estudio?video=' + v.id + '&draft=' + d.id;
  const storage = 'xp:' + v.id + ':' + d.id + ':';
  const [s, set] = useState(initialStudio);
  const ref = useRef(s);
  const failed = useRef(false);
  const revision = useRef(0),
    loaded = useRef(false),
    queue = useRef(Promise.resolve()),
    pending = useRef(0);
  const [sync, status] = useState('Abriendo…'),
    [error, warn] = useState(''),
    [activity, say] = useState('');
  const [keys, key] = useState({ claude: '', openai: '' }),
    [server, configured] = useState({ claude: false, openai: false });
  const [cap, limit] = useState(16);
  const budget = useRef<{ used: number; max: number } | null>(null);
  const [meter, meterSet] = useState('');
  const [paid, consent] = useState(false);
  const [index, choose] = useState(0);
  const [film, play] = useState('');
  const [files, list] = useState<Record<string, string>>({});
  const [art, show] = useState(''),
    [voice, listen] = useState('');
  const screen = useRef<HTMLCanvasElement>(null);
  const stop = useRef<AbortController | null>(null);
  const [rendering, render] = useState(false);
  const shot = s.shots[index];
  const base = storage + s.fingerprint + ':';
  const available = {
    claude: server.claude || keys.claude.length > 12,
    openai: server.openai || keys.openai.length > 12,
  };
  useEffect(() => {
    let active = true;
    void fetch(path)
      .then(result)
      .then((data) => {
        if (!active) return;
        ref.current = data.studio;
        set(data.studio);
        revision.current = data.revision;
        loaded.current = true;
        status('Guardado');
      })
      .catch(() => {
        status('Sin conexión al registro');
        warn('No pude recuperar esta producción. Recarga para evitar sobrescribirla.');
      });
    void fetch(api)
      .then(result)
      .then(configured)
      .catch(() => {});
    function leave(e: BeforeUnloadEvent) {
      if (pending.current || stop.current) e.preventDefault();
    }
    window.addEventListener('beforeunload', leave);
    return () => {
      active = false;
      stop.current?.abort();
      window.removeEventListener('beforeunload', leave);
    };
  }, []);
  useEffect(() => {
    let valid = true;
    if (!s.fingerprint) return;
    void media(base + 'film')
      .then((b) => {
        if (valid) play(b ? URL.createObjectURL(b) : '');
      })
      .catch(() => warn('El navegador bloqueó el almacenamiento de medios.'));
    return () => {
      valid = false;
    };
  }, [base]);
  useEffect(
    () => () => {
      if (film) URL.revokeObjectURL(film);
    },
    [film],
  );
  useEffect(() => {
    let valid = true;
    const urls: string[] = [];
    show('');
    listen('');
    if (!shot) return;
    for (const kind of ['art', 'voice', 'music']) {
      const name = base + (kind === 'music' ? '' : shot.id) + kind;
      void media(name)
        .then((b) => {
          if (!valid || !b) return;
          list((f) => ({ ...f, [name]: b.type }));
          if (kind === 'music') return;
          const url = URL.createObjectURL(b);
          urls.push(url);
          if (kind === 'art') show(url);
          else listen(url);
        })
        .catch(() => warn('El navegador bloqueó el almacenamiento de medios.'));
    }
    return () => {
      valid = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [base, shot?.id, files.refresh]);
  function patch(delta: Partial<Studio>, event = '') {
    if (!loaded.current) return Promise.resolve();
    const next = {
      ...ref.current,
      ...delta,
      ...(event ? { log: record(ref.current, event) } : {}),
    };
    ref.current = next;
    set(next);
    status('Guardando…');
    pending.current++;
    queue.current = queue.current.then(async () => {
      try {
        if (next !== ref.current && !event) return;
        if (!event && !stop.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 220));
          if (next !== ref.current) return;
        }
        const data = await result(
          await fetch(path, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ revision: revision.current, studio: next }),
          }),
        );
        revision.current = data.revision;
        failed.current = false;
        if (pending.current === 1) status('Guardado');
      } catch (e) {
        failed.current = true;
        status('Sin guardar');
        warn((e as Error).message);
      } finally {
        pending.current--;
      }
    });
    return queue.current;
  }
  function select(i: number) {
    choose(i);
    warn('');
  }
  function step(i: number) {
    warn('');
    void patch({ step: i });
  }
  function updateShot(delta: Partial<Shot>, event = '') {
    return patch(
      {
        approved: false,
        shots: ref.current.shots.map((x, i) => (i === index ? { ...x, ...delta } : x)),
      },
      event,
    );
  }
  async function run(work: (signal: AbortSignal) => Promise<void>) {
    if (stop.current) return;
    const control = new AbortController();
    stop.current = control;
    setBusy(true);
    warn('');
    try {
      await work(control.signal);
    } catch (e) {
      warn(
        control.signal.aborted
          ? 'Proceso detenido. Los avances guardados se conservan.'
          : (e as Error).message,
      );
    } finally {
      stop.current = null;
      budget.current = null;
      meterSet('');
      setBusy(false);
      say('');
      render(false);
    }
  }
  async function call(task: Record<string, unknown>, signal: AbortSignal) {
    if (!paid) throw Error('Autoriza el consumo de la API antes de continuar.');
    signal.throwIfAborted();
    if (budget.current) {
      if (budget.current.used >= budget.current.max)
        throw Error('Se alcanzó el límite autorizado.');
      budget.current.used++;
      meterSet(budget.current.used + ' / ' + budget.current.max + ' solicitudes');
    }
    const claude = task.kind === 'concept';
    return fetch(api, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        task,
        approve: true,
        ...(claude ? { claude: keys.claude } : { openai: keys.openai }),
      }),
      signal,
    });
  }
  function generate(dual: boolean, cut = false) {
    void run(async (signal) => {
      const hash = await fingerprint(s, d.text);
      const resume = dual && s.fingerprint === hash && !!s.brief;
      if (
        s.shots.length &&
        !resume &&
        !confirm(
          'Se sustituirá la secuencia actual de esta versión. Para conservarla, crea antes otra versión. ¿Continuar?',
        )
      )
        return;
      const settings = {
        audience: s.audience,
        style: s.style,
        references: s.references,
        format: s.format,
      };
      const parts = resume ? s.shots : sequence(d.text);
      const prefix = storage + hash + ':';
      let plan: ReturnType<typeof cutPlan> | undefined;
      if (cut) {
        if (!recordingType())
          throw Error('Este navegador no puede montar el video. No se hicieron consultas.');
        const existing = new Set<string>();
        say('Comprobando qué recursos ya tienes…');
        for (const item of parts) {
          signal.throwIfAborted();
          for (const kind of ['art', 'voice']) {
            const id = item.id + kind;
            if (await media(prefix + id)) existing.add(id);
          }
        }
        plan = cutPlan(parts, resume, existing);
        if (dual) {
          if (plan.total > cap)
            throw Error(
              'Necesitas ' +
                plan.total +
                ' solicitudes y el límite es ' +
                cap +
                '. No se hizo ninguna. Puedes ajustar el límite o producir por bloques.',
            );
          if (
            !confirm(
              'Primer corte de ' +
                parts.length +
                ' escenas. Hasta ' +
                plan.total +
                ' solicitudes facturables en total (' +
                plan.text +
                ' de texto, ' +
                plan.images +
                ' imágenes y ' +
                plan.voices +
                ' locuciones). Las tarifas dependen de tus API. Se reutilizarán los archivos existentes. ¿Producir ahora?',
            )
          )
            return;
          budget.current = { used: 0, max: plan.total };
        }
      }
      select(0);
      if (!dual) {
        await patch(
          {
            script: d.text,
            shots: parts,
            step: 2,
            brief: null,
            approved: false,
            fingerprint: hash,
          },
          'Secuencia inicial sin IA · ' + parts.length + ' escenas',
        );
        if (cut && !failed.current) await finish(signal);
        return;
      }
      let brief = resume ? s.brief : null;
      if (!brief) {
        say('Claude está preparando la dirección narrativa…');
        brief = await result(await call({ kind: 'concept', settings, script: d.text }, signal));
        await patch(
          { script: d.text, brief, shots: parts, fingerprint: hash, approved: false },
          'Claude · dirección narrativa recibida',
        );
      }
      for (let start = 0; start < parts.length; start += blocksOf) {
        const block = parts.slice(start, start + blocksOf);
        if (block.every((x) => x.source === 'OpenAI')) continue;
        signal.throwIfAborted();
        if (failed.current) throw Error('No se pudo guardar. Se detuvieron las consultas.');
        say(
          'OpenAI · bloque ' + (1 + start / blocksOf) + ' de ' + Math.ceil(parts.length / blocksOf),
        );
        const design = await result(
          await call(
            {
              kind: 'shots',
              settings,
              brief,
              lines: block.map((x) => x.line),
              start,
              total: parts.length,
              past: ref.current.shots
                .slice(Math.max(0, start - 2), start)
                .map(({ heading, visual, sound, cut, purpose }) => ({
                  heading,
                  visual,
                  sound,
                  cut,
                  purpose,
                })),
            },
            signal,
          ),
        );
        await patch(
          {
            shots: ref.current.shots.map((x, i) =>
              i >= start && i < start + block.length
                ? { ...x, ...design[i - start], source: 'OpenAI', done: false }
                : x,
            ),
          },
          'OpenAI · planos ' + (start + 1) + ' a ' + (start + block.length),
        );
      }
      if (failed.current) throw Error('No se guardó el último bloque.');
      if (cut && plan) {
        let imageTimes: number[] = [];
        for (const [n, job] of plan.jobs.entries()) {
          signal.throwIfAborted();
          if (job.kind === 'art') {
            imageTimes = imageTimes.filter((t) => Date.now() - t < 61000);
            if (imageTimes.length >= 8) {
              say('Pausa para respetar el límite de imágenes por minuto…');
              await new Promise<void>((resolve, reject) => {
                const done = () => {
                  signal.removeEventListener('abort', cancel);
                  resolve();
                };
                const timer = window.setTimeout(
                  done,
                  Math.max(0, 61000 - Date.now() + imageTimes[0]!),
                );
                const cancel = () => {
                  clearTimeout(timer);
                  reject(Error('Detenido'));
                };
                signal.addEventListener('abort', cancel, { once: true });
              });
            }
            imageTimes.push(Date.now());
          }
          choose(job.at);
          say(
            'Bloque ' +
              (1 + Math.floor(job.at / blocksOf)) +
              ' · Escena ' +
              (job.at + 1) +
              ' · ' +
              (job.kind === 'art' ? 'Imagen' : 'Voz') +
              ' · ' +
              (n + 1) +
              ' de ' +
              plan.jobs.length,
          );
          await createMedia(job.at, job.kind, signal);
        }
        await finish(signal);
      } else await patch({ step: 2 });
    });
  }
  async function put(kind: string, b: Blob, at = index) {
    const target = ref.current.shots[at];
    if (!target) return;
    const name =
      storage + ref.current.fingerprint + ':' + (kind === 'music' ? '' : target.id) + kind;
    await media(name, b);
    list((f) => ({ ...f, [name]: b.type, refresh: crypto.randomUUID() }));
    await patch(
      {
        approved: false,
        shots: ref.current.shots.map((x, i) => (i === at ? { ...x, done: false } : x)),
      },
      (kind === 'art' ? 'Visual' : kind === 'music' ? 'Música' : 'Voz') + ' · escena ' + (at + 1),
    );
  }
  async function createMedia(at: number, kind: 'voice' | 'art', signal: AbortSignal) {
    const target = ref.current.shots[at]!;
    const res = await call(
      kind === 'voice'
        ? { kind, line: target.line }
        : {
            kind,
            settings: {
              style: s.style,
              format: s.format,
              audience: s.audience,
              references: s.references,
            },
            look: ref.current.brief?.look || s.style,
            visual: target.visual,
          },
      signal,
    );
    if (!res.ok) await result(res);
    await put(kind, await res.blob(), at);
    if (failed.current) throw Error('Registro sin conexión. Se detuvo el bloque.');
  }
  function batch() {
    void run(async (signal) => {
      const start = Math.floor(index / blocksOf) * blocksOf;
      const jobs: { at: number; kind: 'art' | 'voice' }[] = [];
      for (let at = start; at < Math.min(s.shots.length, start + blocksOf); at++) {
        for (const kind of ['art', 'voice'] as const) {
          if (!(await media(base + s.shots[at]!.id + kind))) jobs.push({ at, kind });
        }
      }
      if (!jobs.length) {
        warn('Este bloque ya tiene todos los recursos.');
        return;
      }
      const visuals = jobs.filter((x) => x.kind === 'art').length;
      if (
        !confirm(
          'Se facturarán hasta ' +
            jobs.length +
            ' solicitudes de OpenAI para el bloque ' +
            (start / blocksOf + 1) +
            ' (' +
            visuals +
            ' imágenes y ' +
            (jobs.length - visuals) +
            ' voces). Se conservarán los recursos existentes. ¿Continuar?',
        )
      )
        return;
      for (const [n, job] of jobs.entries()) {
        signal.throwIfAborted();
        say(
          'Escena ' +
            (job.at + 1) +
            ' · ' +
            (job.kind === 'art' ? 'Imagen' : 'Locución') +
            ' · ' +
            (n + 1) +
            ' de ' +
            jobs.length,
        );
        await createMedia(job.at, job.kind, signal);
      }
    });
  }
  function synthetic(kind: 'art' | 'voice') {
    if (
      !shot ||
      !confirm(
        'Se hará una llamada de pago a OpenAI para esta escena y se sustituirá el recurso actual. ¿Continuar?',
      )
    )
      return;
    void run(async (signal) => {
      say(kind === 'art' ? 'Creando la imagen de la escena…' : 'Creando voz sintética…');
      await createMedia(index, kind, signal);
    });
  }
  async function finish(signal: AbortSignal) {
    signal.throwIfAborted();
    if (document.hidden)
      throw Error('Los recursos están guardados. Vuelve a Montaje con la pestaña visible.');
    const project = ref.current;
    const prefix = storage + project.fingerprint + ':';
    render(true);
    say('Preparando montaje…');
    const b = await renderFilm(screen.current!, project, prefix, signal, (i) =>
      say('Montando escena ' + (i + 1) + ' de ' + project.shots.length),
    );
    signal.throwIfAborted();
    await media(prefix + 'film', b);
    play(URL.createObjectURL(b));
    await patch(
      { step: 4, approved: false, renderedTitle: project.shots[0]?.heading ?? '' },
      'Montaje web generado · ' +
        project.shots.length +
        ' escenas · ' +
        project.format +
        ' · ' +
        (b.type === 'video/mp4' ? 'MP4' : 'WebM'),
    );
  }
  function assemble() {
    void run(finish);
  }
  function chooseHook(hook: string) {
    const title =
      hook.length > 90
        ? prompt('Adapta el rótulo de apertura a 90 caracteres o menos.', hook)
        : hook;
    if (!title) return;
    if (title.length > 90) {
      warn('Usa hasta 90 caracteres para el rótulo.');
      return;
    }
    select(0);
    void patch(
      {
        approved: false,
        shots: s.shots.map((x, i) => (i === 0 ? { ...x, heading: title, done: false } : x)),
      },
      'Rótulo de apertura · ' + title,
    );
  }
  const locked = !!v.finalDraft;
  const [stale, setStale] = useState(false);
  useEffect(() => {
    let valid = true;
    void fingerprint(s, d.text).then((h) => {
      if (valid) setStale(h !== s.fingerprint);
    });
    return () => {
      valid = false;
    };
  }, [s.fingerprint, s.audience, s.format, s.style, s.references, d.text]);
  const outdated = s.shots.length > 0 && (d.text !== s.script || stale);
  const planned = s.shots.filter((x) => x.source === 'OpenAI').length;
  const total = s.shots.reduce((n, x) => n + x.seconds, 0);
  const hasKeys = available.claude && available.openai;
  const fileInput = (kind: string, label: string, accept: string) => (
    <label>
      {label}
      <input
        type="file"
        accept={accept}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) void run(() => put(kind, file));
          e.currentTarget.value = '';
        }}
      />
    </label>
  );
  const costs = (
    <details class="ws-connect">
      <summary>
        Conectar IA · Claude {available.claude ? '●' : '○'} / OpenAI {available.openai ? '●' : '○'}
      </summary>
      <p>
        Las suscripciones de chat y las API se facturan por separado. Si faltan conexiones puedes
        usar tus claves de API solo durante esta sesión del proyecto. Se envían por HTTPS al
        servidor privado para consultar al proveedor y no se guardan en el proyecto.
      </p>
      {(['claude', 'openai'] as const).map((k) => (
        <label>
          {k === 'claude' ? 'Anthropic · Claude' : 'OpenAI'}
          {server[k] ? (
            <small>Configurada en el servidor</small>
          ) : (
            <input
              type="password"
              autoComplete="off"
              placeholder="Clave de API temporal"
              value={keys[k]}
              onInput={(e) => key({ ...keys, [k]: e.currentTarget.value.trim() })}
            />
          )}
        </label>
      ))}
      <small>
        El indicador muestra si hay clave. La validez se comprueba al consultar. No incluyas
        información privada de clientes.
      </small>
    </details>
  );
  const authorization = (
    <label class="ws-check">
      <input type="checkbox" checked={paid} onChange={() => consent(!paid)} />
      Autorizo enviar este contenido y consumir saldo de las API al pulsar los botones de IA.
    </label>
  );
  let count = 0;
  try {
    count = sequence(d.text).length;
  } catch {
    /* Se valida al crear la secuencia. */
  }
  return (
    <>
      <nav class="ws-nav" aria-label="Pasos de producción">
        {stages.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-current={s.step === i ? 'step' : undefined}
            disabled={busy || !loaded.current || ((i === 2 || i === 3) && !s.shots.length)}
            onClick={() => step(i)}
          >
            <span>0{i + 1}</span>
            {name}
          </button>
        ))}
      </nav>
      <div class="ws-meta">
        <span>
          Producción v{d.n} · {sync}
        </span>
        <span>
          {s.shots.length} escenas · {timecode(total)}
        </span>
      </div>
      {busy && (
        <div class="ws-busy" role="status">
          <span>
            {activity || 'Guardando recurso…'}
            {meter && <small> · {meter}</small>}
          </span>
          <button class="eq-btn" type="button" onClick={() => stop.current?.abort()}>
            Detener
          </button>
        </div>
      )}
      {error && (
        <p role="alert" class="ws-warning">
          {error}
        </p>
      )}
      {outdated && (
        <p class="ws-warning">
          Cambió el guion o la dirección. Vuelve a Dirección para crear la secuencia actualizada.
          Los planos anteriores siguen disponibles.
        </p>
      )}
      <fieldset disabled={busy || !loaded.current} class="ws-body">
        {s.step === 0 && (
          <>
            <div class="ws-row">
              <h2>¿Qué historia vas a contar?</h2>
              <span>{count} escenas estimadas</span>
            </div>
            <label>
              Guion · v{d.n}
              {locked ? ' · Versión cerrada' : ''}
              <textarea
                rows={12}
                maxLength={20000}
                value={d.text}
                readOnly={locked}
                placeholder="Pega aquí el guion. Separa con un salto de línea cada cambio de escena."
                onInput={(e) => {
                  const text = e.currentTarget.value;
                  const drafts = v.drafts.map((x) => (x.id === d.id ? { ...x, text } : x));
                  change({ drafts, script: currentDraft({ ...v, drafts })?.text || '' });
                }}
              />
            </label>
            <div class="ws-grid">
              <label>
                Audiencia y objetivo
                <input
                  maxLength={500}
                  placeholder="A quién le hablas y qué quieres que haga"
                  value={s.audience}
                  onInput={(e) => void patch({ audience: e.currentTarget.value })}
                />
              </label>
              <label>
                Formato
                <select
                  value={s.format}
                  onChange={(e) =>
                    void patch({
                      format: e.currentTarget.value as Studio['format'],
                      approved: false,
                    })
                  }
                >
                  <option value="9:16">Vertical · Reels, Shorts y TikTok</option>
                  <option value="16:9">Horizontal · YouTube</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              class="eq-btn is-primary"
              disabled={!d.text.trim()}
              onClick={() => step(1)}
            >
              Continuar a dirección →
            </button>
          </>
        )}
        {s.step === 1 && (
          <>
            <h2>Dirección creativa</h2>
            <div class="ws-grid">
              <label>
                Estilo propio
                <textarea
                  rows={5}
                  maxLength={1600}
                  placeholder="Ritmo, color, cámara, tono y recursos que quieres evitar"
                  value={s.style}
                  onInput={(e) => void patch({ style: e.currentTarget.value })}
                />
              </label>
              <label>
                Referencias y momentos concretos
                <textarea
                  rows={5}
                  maxLength={4000}
                  placeholder="Enlace + minuto + qué te interesa. Los modelos reciben tus notas, no ven el enlace."
                  value={s.references}
                  onInput={(e) => void patch({ references: e.currentTarget.value })}
                />
              </label>
            </div>
            {costs}
            <div class="ws-grid">
              <article>
                <h3>Claude · narrativa</h3>
                <p>Apertura, tensión, promesa, estilo y cierre del video completo.</p>
              </article>
              <article>
                <h3>OpenAI · planos</h3>
                <p>
                  Recibe la dirección de Claude y prepara cámara, sonido y cortes por bloques de
                  seis escenas.
                </p>
              </article>
            </div>
            <small>
              Hasta {1 + Math.ceil(count / blocksOf)} consultas de texto por ejecución. El primer
              corte también incluye imágenes y locución.
            </small>
            {authorization}
            <article>
              <h3>Primer corte automático</h3>
              <p>
                Claude dirige la historia. OpenAI prepara los planos, genera las imágenes fijas y
                narra el guion. El estudio monta el video y abre la entrega para tu revisión.
              </p>
              <small>
                {count} escenas · hasta {1 + Math.ceil(count / blocksOf) + 2 * count} solicitudes si
                empiezas de cero. Verás el total pendiente antes de confirmar. Mantén la pestaña
                visible.
              </small>
              <label>
                Límite de solicitudes para este corte
                <input
                  type="number"
                  min="0"
                  max="435"
                  step="1"
                  value={cap}
                  onInput={(e) =>
                    limit(
                      Math.min(435, Math.max(0, Math.trunc(Number(e.currentTarget.value) || 0))),
                    )
                  }
                />
              </label>
              <div class="ws-row">
                <button
                  type="button"
                  class="eq-btn is-primary"
                  disabled={!saved || !count || !paid || !hasKeys || sync !== 'Guardado'}
                  onClick={() => generate(true, true)}
                >
                  Producir primer corte con IA
                </button>
                {!s.shots.length && (
                  <button
                    type="button"
                    class="eq-btn"
                    disabled={!saved || !count || sync !== 'Guardado'}
                    onClick={() => generate(false, true)}
                  >
                    Probar montaje sin IA
                  </button>
                )}
              </div>
              <small>
                La prueba sin IA usa texto y gráficos sin narración. El límite cuenta solicitudes,
                no dinero. Detener el proceso conserva el trabajo hecho y no anula los cargos ya
                enviados.
              </small>
            </article>
            <h3>Trabajar paso a paso</h3>
            <div class="ws-row">
              <button
                type="button"
                class="eq-btn is-primary"
                disabled={!saved || !d.text.trim() || !paid || !hasKeys || sync !== 'Guardado'}
                onClick={() => generate(true)}
              >
                {s.brief && planned < s.shots.length
                  ? 'Continuar con OpenAI'
                  : 'Crear secuencia con Claude + OpenAI'}
              </button>
              <button
                type="button"
                class="eq-btn"
                disabled={!d.text.trim()}
                onClick={() => generate(false)}
              >
                Dividir guion sin IA
              </button>
            </div>
            {!hasKeys && (
              <small>
                Faltan claves de API. Puedes editar, montar y reproducir tu video sin conectarlas.
              </small>
            )}
            {s.brief && (
              <p>
                Dirección recibida · {planned} de {s.shots.length} planos de OpenAI.
              </p>
            )}
          </>
        )}
        {s.step === 2 && shot && (
          <>
            <div class="ws-row">
              <h2>Guion técnico</h2>
              <span>
                {s.brief
                  ? 'Claude · ' + planned + ' planos de OpenAI'
                  : 'Secuencia editable sin IA'}
              </span>
            </div>
            {s.brief && (
              <details open>
                <summary>Propuesta narrativa de Claude</summary>
                <ol>
                  {s.brief.hooks.map((h) => (
                    <li>
                      {h}{' '}
                      <button class="eq-btn" type="button" onClick={() => chooseHook(h)}>
                        {s.shots[0]?.heading === h ? 'Rótulo elegido' : 'Usar como rótulo inicial'}
                      </button>
                    </li>
                  ))}
                </ol>
                <small>
                  Solo cambia el texto en pantalla. Para modificar la narración, crea otra versión
                  de guion.
                </small>
                <p>{s.brief.promise}</p>
                <p>{s.brief.arc}</p>
                <p>{s.brief.look}</p>
                <p>{s.brief.ending}</p>
              </details>
            )}
            <div class="ws-timeline">
              {s.shots.map((x, i) => (
                <button
                  type="button"
                  aria-pressed={index === i}
                  onClick={() => select(i)}
                  key={x.id}
                >
                  <small>
                    {timecode(s.shots.slice(0, i).reduce((t, a) => t + a.seconds, 0))} · {x.seconds}
                    s
                  </small>
                  <b>
                    {x.done ? '✓ ' : ''}
                    {i + 1}. {x.heading}
                  </b>
                </button>
              ))}
            </div>
            <div class="ws-row">
              <strong>
                Escena {index + 1} / {s.shots.length} ·{' '}
                {shot.source === 'editor' ? 'Base editable' : shot.source}
              </strong>
              <span>Bloque {Math.floor(index / blocksOf) + 1}</span>
            </div>
            <p class="ws-quote">{shot.line}</p>
            <div class="ws-grid">
              <label>
                Texto en pantalla
                <input
                  maxLength={90}
                  value={shot.heading}
                  onInput={(e) => void updateShot({ heading: e.currentTarget.value, done: false })}
                />
              </label>
              <label>
                Duración mínima en segundos
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={shot.seconds}
                  onChange={(e) =>
                    void updateShot({
                      seconds: Math.min(180, Math.max(1, Number(e.currentTarget.value) || 1)),
                      done: false,
                    })
                  }
                />
              </label>
              {(
                [
                  ['purpose', 'Objetivo de la escena', 240],
                  ['visual', 'Plano, movimiento y luz', 600],
                  ['sound', 'Dirección de sonido', 240],
                  ['cut', 'Transición', 220],
                ] as const
              ).map(([k, label, n]) => (
                <label>
                  {label}
                  <textarea
                    rows={3}
                    value={shot[k]}
                    maxLength={n}
                    onInput={(e) => void updateShot({ [k]: e.currentTarget.value, done: false })}
                  />
                </label>
              ))}
            </div>
            <div class="ws-row">
              <button
                class="eq-btn"
                type="button"
                onClick={() => {
                  void updateShot(
                    { done: !shot.done },
                    'Escena ' + (index + 1) + (shot.done ? ' reabierta' : ' revisada'),
                  );
                  if (!shot.done && index + 1 < s.shots.length) select(index + 1);
                }}
              >
                {shot.done ? 'Reabrir escena' : 'Revisar y avanzar ✓'}
              </button>
              <span>{s.shots.filter((x) => x.done).length} revisadas</span>
              <button class="eq-btn is-primary" type="button" onClick={() => step(3)}>
                Preparar montaje →
              </button>
            </div>
          </>
        )}
        {s.step === 3 && shot && (
          <>
            <h2>Montaje en el navegador</h2>
            <label>
              Elegir escena
              <select value={index} onChange={(e) => select(Number(e.currentTarget.value))}>
                {s.shots.map((x, i) => (
                  <option value={i}>
                    {i + 1} · {x.heading}
                  </option>
                ))}
              </select>
            </label>
            <p class="ws-quote">{shot.line}</p>
            <p>{shot.visual}</p>
            <div class="ws-grid">
              <article>
                {fileInput(
                  'art',
                  'Plano propio · imagen o video',
                  'image/png,image/jpeg,image/webp,video/mp4,video/webm',
                )}
                {art &&
                  (files[base + shot.id + 'art']?.startsWith('video/') ? (
                    <video controls src={art} />
                  ) : (
                    <img src={art} alt="Plano de la escena" />
                  ))}
                <button
                  class="eq-btn"
                  type="button"
                  disabled={outdated || !paid || !available.openai}
                  onClick={() => synthetic('art')}
                >
                  Generar imagen con IA
                </button>
              </article>
              <article>
                {fileInput('voice', 'Locución de esta escena', 'audio/*')}
                {voice && <audio controls src={voice} />}
                <button
                  class="eq-btn"
                  type="button"
                  disabled={outdated || !paid || !available.openai}
                  onClick={() => synthetic('voice')}
                >
                  Generar voz sintética
                </button>
                {fileInput('music', 'Música para todo el video', 'audio/*')}
                {files[base + 'music'] && <small>Música cargada</small>}
              </article>
            </div>
            {costs}
            {authorization}
            <button
              class="eq-btn"
              type="button"
              disabled={!paid || !available.openai || outdated}
              onClick={batch}
            >
              Completar bloque {Math.floor(index / blocksOf) + 1} con imágenes y voz de IA
            </button>
            <small>
              Solo se solicitan los recursos que faltan en el bloque actual. Podrás revisar el
              número de llamadas antes de confirmar.
            </small>
            <p>
              Los planos sin archivo usan gráficos y texto. Para escuchar narración, añade voz a
              cada escena. Los clips se usan sin su audio original. Música, medios y video se
              conservan solo en este navegador. Mantén la pestaña visible mientras se monta.
            </p>
            <button class="eq-btn is-primary" type="button" disabled={outdated} onClick={assemble}>
              Generar video · {s.format}
            </button>
          </>
        )}
        <canvas hidden={!rendering} ref={screen} />
        {s.step === 4 && (
          <>
            <h2>Entregas e historial</h2>
            {film ? (
              <>
                <video controls src={film} playsInline />
                <a
                  class="eq-btn"
                  href={film}
                  download={
                    'Xapiensys-v' +
                    d.n +
                    '.' +
                    (recordingType()?.startsWith('video/mp4') ? 'mp4' : 'webm')
                  }
                >
                  Guardar una copia del video
                </a>
                <small>
                  Último montaje de este navegador. Si cambiaste escenas, vuelve a generar el video.
                </small>
              </>
            ) : (
              <p>Todavía no hay un video de esta secuencia en este navegador.</p>
            )}
            <label>
              Enlace privado de entrega, si lo tienes
              <input
                type="url"
                value={s.delivery}
                maxLength={500}
                onInput={(e) => void patch({ delivery: e.currentTarget.value })}
              />
            </label>
            <label>
              Revisión y resultados del proyecto
              <textarea
                rows={4}
                maxLength={4000}
                value={s.notes}
                onInput={(e) => void patch({ notes: e.currentTarget.value })}
              />
            </label>
            {film && (
              <button
                type="button"
                class="eq-btn"
                onClick={() =>
                  void patch(
                    { approved: !s.approved },
                    s.approved ? 'Se reabrió la revisión' : 'Montaje aprobado manualmente',
                  )
                }
              >
                {s.approved ? 'Reabrir revisión' : 'Aprobar este montaje'}
              </button>
            )}
            <Results
              title={s.renderedTitle ?? s.shots[0]?.heading ?? ''}
              entries={s.outcomes ?? []}
              save={(entry) =>
                void patch(
                  { outcomes: [entry, ...(s.outcomes ?? [])] },
                  'Medición manual · ' +
                    entry.platform +
                    ' · ' +
                    entry.hours +
                    ' h · ' +
                    entry.views +
                    ' vistas',
                )
              }
            />
            <h3>Registro de producción</h3>
            {s.log.length ? (
              s.log.map((x) => (
                <div class="ws-entry">
                  <small>{new Date(x.at).toLocaleString('es-PE')}</small>
                  {x.event}
                </div>
              ))
            ) : (
              <p>Las decisiones y entregas de esta versión aparecerán aquí.</p>
            )}
          </>
        )}
      </fieldset>
    </>
  );
}

function Results({
  title,
  entries,
  save,
}: {
  title: string;
  entries: Outcome[];
  save: (entry: Outcome) => void;
}) {
  const [platform, setPlatform] = useState<Outcome['platform']>('TikTok');
  const [hours, setHours] = useState('24');
  const [heading, setHeading] = useState(title);
  const [views, setViews] = useState('');
  const [hold, setHold] = useState('');
  const [complete, setComplete] = useState('');
  const [shares, setShares] = useState('');
  const [message, note] = useState('');
  const optional = (n: string) => (n === '' ? null : Number(n));
  function capture() {
    const data = outcomeSchema.safeParse({
      at: new Date().toISOString(),
      platform,
      hours: Number(hours),
      heading,
      views: Number(views),
      hold: optional(hold),
      completion: optional(complete),
      shares: optional(shares),
    });
    if (!data.success) {
      note('Indica vistas y horas enteras positivas. Los porcentajes van de 0 a 100.');
      return;
    }
    save(data.data);
    setViews('');
    setHold('');
    setComplete('');
    setShares('');
    note('Medición añadida al registro.');
  }
  return (
    <details class="ws-results">
      <summary>Resultados por apertura · {entries.length} mediciones</summary>
      <p>
        Transcribe tus métricas después de publicar. Para comparar aperturas usa la misma plataforma
        y el mismo número de horas. Deja vacíos los datos que no tengas.
      </p>
      <label>
        Rótulo del video publicado
        <input value={heading} maxLength={90} onInput={(e) => setHeading(e.currentTarget.value)} />
      </label>
      <div class="ws-grid">
        <label>
          Plataforma
          <select
            value={platform}
            onChange={(e) => setPlatform(e.currentTarget.value as Outcome['platform'])}
          >
            {outcomeSchema.shape.platform.options.map((name) => (
              <option value={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Horas desde la publicación
          <input
            type="number"
            min={1}
            value={hours}
            onInput={(e) => setHours(e.currentTarget.value)}
          />
        </label>
        <label>
          Vistas
          <input
            type="number"
            min={1}
            value={views}
            onInput={(e) => setViews(e.currentTarget.value)}
          />
        </label>
        <label>
          Retención a los 3 s (%)
          <input
            type="number"
            min={0}
            max={100}
            step="any"
            value={hold}
            onInput={(e) => setHold(e.currentTarget.value)}
          />
        </label>
        <label>
          Vieron el video completo (%)
          <input
            type="number"
            min={0}
            max={100}
            step="any"
            value={complete}
            onInput={(e) => setComplete(e.currentTarget.value)}
          />
        </label>
        <label>
          Veces compartido
          <input
            type="number"
            min={0}
            value={shares}
            onInput={(e) => setShares(e.currentTarget.value)}
          />
        </label>
      </div>
      <button class="eq-btn" type="button" disabled={entries.length >= 100} onClick={capture}>
        Registrar medición
      </button>
      {message && <p role="status">{message}</p>}
      {entries.map((x) => (
        <article key={x.at}>
          <small>
            {x.platform} · {x.hours} h · {new Date(x.at).toLocaleDateString('es-PE')}
          </small>
          <strong>{x.heading || 'Sin rótulo'}</strong>
          <p>
            {x.views.toLocaleString('es-PE')} vistas{' '}
            {x.hold !== null && ' · ' + x.hold + '% a los 3 s'}
            {x.completion !== null && ' · ' + x.completion + '% completado'}
            {x.shares !== null &&
              ' · ' + ((x.shares * 1000) / x.views).toFixed(1) + ' compartidos por mil vistas'}
          </p>
        </article>
      ))}
    </details>
  );
}
