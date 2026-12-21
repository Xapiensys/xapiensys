import ReleasePanel from './Release';
import { ScriptPlan, Estimate } from './Runway';
import { useState, useEffect, useRef } from 'preact/hooks';
import { currentDraft, newDraft, MAX_DRAFTS, type Video, type Draft } from '@/lib/content/videos';
import {
  type Studio,
  type Outcome,
  outcomeSchema,
  type Shot,
  sequence,
  cutPlan,
  performers,
  productionRows,
  reviewCount,
  record,
  blocksOf,
  timecode,
  fingerprint,
  initialStudio,
} from '@/lib/content/webStudio';
import { inventory, media, renderFilm, recordingType } from './webRender';
import { clipRequest, waitForClip } from './clip';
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
  const [keys, key] = useState({ claude: '', openai: '', fal: '' }),
    [server, configured] = useState({ claude: false, openai: false, fal: false });
  const [cap, limit] = useState(16);
  const budget = useRef<{ used: number; max: number } | null>(null);
  const [meter, meterSet] = useState('');
  const [paid, consent] = useState(false);
  const [index, choose] = useState(0);
  const [files, list] = useState<Record<string, string>>({});
  const [sample, preview] = useState('');
  useEffect(() => {
    preview('');
  }, [
    index,
    files.refresh,
    s.fingerprint,
    s.shots[index]?.seconds,
    s.shots[index]?.heading,
    s.shots[index]?.framing,
    s.shots[index]?.captions,
    s.shots[index]?.showTitle,
    s.shots[index]?.review?.motion,
  ]);
  useEffect(
    () => () => {
      if (sample) URL.revokeObjectURL(sample);
    },
    [sample],
  );
  const [film, play] = useState('');
  const [movie, setMovie] = useState<Blob>();
  const [player, setPlayer] = useState<HTMLVideoElement | null>(null);
  const [rendering, render] = useState(false);
  const goToCut = useRef(false);
  useEffect(() => {
    if (player && !rendering && goToCut.current) {
      goToCut.current = false;
      player.scrollIntoView({ block: 'center' });
    }
  }, [player, film, rendering]);
  const [art, show] = useState(''),
    [voice, listen] = useState('');
  const screen = useRef<HTMLCanvasElement>(null);
  const stop = useRef<AbortController | null>(null);
  const shot = s.shots[index];
  const base = storage + s.fingerprint + ':';
  const available = {
    fal: server.fal || keys.fal.length > 12,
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
    play('');
    setMovie(undefined);
    void inventory(base)
      .then((entries) => {
        if (valid) list((f) => ({ ...entries, ...f }));
      })
      .catch(() => warn('No se pudo consultar el inventario local.'));
    void media(base + 'film')
      .then((b) => {
        if (valid) {
          setMovie(b);
          play(b ? URL.createObjectURL(b) : '');
        }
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
      ...(delta.shots ? { remount: true, approved: false } : {}),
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
        ...(delta.mediaApproved !== undefined ? { remount: ref.current.remount } : {}),
        shots: ref.current.shots.map((x, i) =>
          i === index
            ? {
                ...x,
                ...(delta.seconds !== undefined ||
                delta.visual !== undefined ||
                delta.cut !== undefined ||
                delta.sound !== undefined ||
                delta.purpose !== undefined
                  ? { review: undefined, mediaApproved: false }
                  : {}),
                ...delta,
              }
            : x,
        ),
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
      if (!failed.current)
        await patch(
          {},
          control.signal.aborted
            ? 'Proceso detenido por el editor'
            : 'Proceso interrumpido · revisa la última etapa guardada',
        );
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
    const claude = task.kind === 'concept' || task.kind === 'review';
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
  function generate(dual: boolean, cut = false, cinema = false) {
    void run(async (signal) => {
      if (s.shots.some((x) => x.pendingClip))
        throw Error('Recupera o desvincula los clips pendientes antes de cambiar la secuencia.');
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
      const parts = resume ? s.shots : sequence(d.text, cinema);
      const prefix = storage + hash + ':';
      if (cinema) {
        const max = reviewCount(parts, resume);
        if (
          max &&
          !confirm(
            'Hasta ' +
              max +
              ' consultas de texto de pago. Claude dirige, OpenAI planifica y Claude revisa cada bloque. No se crearán voces ni clips todavía. ¿Continuar?',
          )
        )
          return;
        budget.current = { used: 0, max };
      }
      let plan: ReturnType<typeof cutPlan> | undefined;
      if (cut) {
        if (!recordingType() && !('VideoEncoder' in window && 'AudioEncoder' in window))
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
          'Secuencia inicial sin IA · ' +
            parts.length +
            (parts.length === 1 ? ' escena' : ' escenas'),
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
        if (!block.every((x) => x.source === 'OpenAI')) {
          signal.throwIfAborted();
          if (failed.current) throw Error('No se pudo guardar. Se detuvieron las consultas.');
          say(
            'OpenAI · bloque ' +
              (1 + start / blocksOf) +
              ' de ' +
              Math.ceil(parts.length / blocksOf),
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
        const current = ref.current.shots;
        const group = current.slice(start, start + block.length);
        if (cinema && group.some((x) => !x.review)) {
          if (failed.current) throw Error('Guarda el bloque antes de revisar.');
          say('Claude · revisión de ritmo y continuidad · bloque ' + (1 + start / blocksOf));
          const reviews = await result(
            await call(
              {
                kind: 'review',
                brief,
                settings,
                start,
                total: parts.length,
                previous: current[start - 1]?.review?.motion || current[start - 1]?.visual || '',
                next: current[start + group.length]?.line || '',
                plans: group.map(({ heading, line, seconds, visual, sound, cut, purpose }) => ({
                  heading,
                  line,
                  seconds,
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
              shots: current.map((x, i) =>
                i >= start && i < start + group.length && !x.review
                  ? { ...x, review: reviews[i - start], mediaApproved: false }
                  : x,
              ),
            },
            'Claude · continuidad y actuación · escenas ' +
              (start + 1) +
              ' a ' +
              (start + group.length),
          );
        }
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
  async function put(kind: string, b: Blob, at = index, provider = '') {
    const target = ref.current.shots[at];
    if (!target) return;
    const name =
      storage + ref.current.fingerprint + ':' + (kind === 'music' ? '' : target.id) + kind;
    await media(name, b);
    list((f) => ({ ...f, [name]: b.type, refresh: crypto.randomUUID() }));
    await patch(
      {
        approved: false,
        remount: true,
        shots: ref.current.shots.map((x, i) =>
          i === at
            ? {
                ...x,
                done: false,
                mediaApproved: false,
                ...(kind === 'voice'
                  ? { performer: provider === 'OpenAI' ? s.performer || 'marin' : undefined }
                  : {}),
                ...(provider === 'fal' ? { pendingClip: undefined } : {}),
              }
            : x,
        ),
      },
      (provider ? provider + ' · ' : '') +
        (kind === 'art' ? 'Visual' : kind === 'music' ? 'Música' : 'Voz') +
        ' · escena ' +
        (at + 1),
    );
  }
  async function createMedia(at: number, kind: 'voice' | 'art', signal: AbortSignal) {
    const target = ref.current.shots[at]!;
    const res = await call(
      kind === 'voice'
        ? {
            kind,
            line: target.line,
            performer: s.performer || 'marin',
            tone: s.tone,
            delivery: target.review?.delivery || target.sound,
          }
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
    await put(kind, await res.blob(), at, 'OpenAI');
    if (failed.current) throw Error('Registro sin conexión. Se detuvo el bloque.');
  }
  function scenePreview() {
    if (!shot) return;
    void run(async (signal) => {
      render(true);
      say('Montando muestra · escena ' + (index + 1));
      const clip = await renderFilm(
        screen.current!,
        { ...s, shots: [shot] },
        base,
        signal,
        () => {},
        index,
      );
      preview(URL.createObjectURL(clip));
    });
  }
  function motion(batch = false, replace = false) {
    void run(async (signal) => {
      const start = batch ? Math.floor(index / blocksOf) * blocksOf : index;
      const group = s.shots.slice(start, start + (batch ? blocksOf : 1));
      const jobs = [];
      for (const [offset, x] of group.entries()) {
        const at = start + offset;
        if (!x.review && !x.pendingClip)
          throw Error('Completa la revisión en Dirección antes de pedir movimiento.');
        const visual = await media(base + x.id + 'art');
        const needsVideo = !!x.pendingClip || replace || !visual?.type.startsWith('video/');
        const needsVoice = !x.pendingClip && !replace && !(await media(base + x.id + 'voice'));
        if (needsVideo && !x.pendingClip && x.seconds > 10)
          throw Error(
            'La escena ' +
              (at + 1) +
              ' dura más de 10 s. Divide el texto en frases más cortas en una versión nueva o carga un clip propio.',
          );
        if (needsVideo || needsVoice)
          jobs.push({ at, x, needsVoice, needsVideo, duration: x.seconds <= 5 ? 5 : 10 });
      }
      if (!jobs.length) throw Error('Ya tienes ambas pistas. Reproduce la muestra.');
      const newClips = jobs.filter((j) => j.needsVideo && !j.x.pendingClip);
      const voices = jobs.filter((j) => j.needsVoice).length;
      if (voices && !available.openai) throw Error('Conecta OpenAI para crear las voces.');
      if (jobs.some((j) => j.needsVideo) && !available.fal)
        throw Error('Conecta fal para generar o recuperar el video.');
      if (newClips.length || voices) {
        if (
          !paid ||
          !confirm(
            'Voces de OpenAI pendientes · ' +
              voices +
              '. Clips Kling 2.6 Pro en fal · ' +
              newClips.length +
              ' (' +
              newClips.reduce((a, j) => a + j.duration, 0) +
              ' segundos facturables). Se enviarán el texto de voz y las instrucciones de plano a sus proveedores. Los clips sustituirán los visuales de esas escenas. Detener no cancela encargos enviados. ¿Autorizar el gasto?',
          )
        )
          return;
      }
      for (const { at, x, needsVoice, needsVideo, duration } of jobs) {
        if (failed.current) throw Error('Guardado pendiente. Se detuvieron las consultas.');
        signal.throwIfAborted();
        choose(at);
        if (needsVoice) {
          say('OpenAI · voz · escena ' + (at + 1));
          await createMedia(at, 'voice', signal);
        }
        if (!needsVideo) continue;
        signal.throwIfAborted();
        let id = x.pendingClip;
        if (!id) {
          say('Enviando plano ' + (at + 1) + ' a fal…');
          const submitted = await clipRequest(keys.fal, {
            approve: true,
            prompt: x.review!.motion,
            format: s.format,
            seconds: duration,
          });
          id = String(submitted.id);
          await patch(
            {
              shots: ref.current.shots.map((y, i) =>
                i === at ? { ...y, pendingClip: id, mediaApproved: false } : y,
              ),
            },
            'fal · escena ' + (at + 1) + ' · ' + duration + ' s · ' + id,
          );
          if (failed.current) throw Error('Guarda este identificador de fal antes de salir. ' + id);
        }
        const clip = await waitForClip(id, keys.fal, signal, (msg) =>
          say('Escena ' + (at + 1) + ' · ' + msg),
        );
        await put('art', clip, at, 'fal');
        if (failed.current) throw Error('Clip local guardado. No se sincronizó el registro.');
      }
    });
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

    const project = ref.current;
    const prefix = storage + project.fingerprint + ':';
    render(true);
    say('Preparando montaje…');
    const renderTimes: number[] = [];
    const b = await renderFilm(
      screen.current!,
      project,
      prefix,
      signal,
      (i, cached) =>
        say(
          (cached ? 'Recuperando escena ' : 'Montando escena ') +
            (i + 1) +
            ' de ' +
            project.shots.length,
        ),
      0,
      renderTimes,
    );
    signal.throwIfAborted();
    await media(prefix + 'film', b);
    goToCut.current = true;
    setMovie(b);
    play(URL.createObjectURL(b));
    await patch(
      {
        step: 4,
        renderTimes,
        remount: false,
        approved: false,
        renderedTitle: project.shots[0]?.heading ?? '',
      },
      'Montaje web generado · ' +
        project.shots.length +
        (project.shots.length === 1 ? ' escena · ' : ' escenas · ') +
        project.format +
        ' · ' +
        (b.type === 'video/mp4' ? 'MP4' : 'WebM'),
    );
  }
  function assemble() {
    if (s.shots.some((x) => x.pendingClip)) {
      warn('Recupera o desvincula los clips pendientes antes de montar.');
      return;
    }
    if (
      reviewed &&
      firstPending &&
      !confirm('Hay escenas sin voz, movimiento o aprobación. ¿Montar un borrador para revisar?')
    )
      return;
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
  const fromChat = d.id.startsWith('chat-') && !s.brief && s.shots.length > 0;
  const planned = s.shots.filter((x) => x.source === 'OpenAI').length;
  const total =
    !s.remount && s.renderTimes?.length === s.shots.length
      ? s.renderTimes.reduce((n, x) => n + x, 0)
      : s.shots.reduce((n, x) => n + x.seconds, 0);
  const rows = productionRows(s.shots, files, base);
  const firstPending = rows.find((x) => !x.approved);
  const reviewed = s.shots.filter((x) => x.review).length;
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
        Conectar IA · fal {available.fal ? '●' : '○'} / Claude {available.claude ? '●' : '○'} /
        OpenAI {available.openai ? '●' : '○'}
      </summary>
      <p>
        Las suscripciones de chat y las API se facturan por separado. Si faltan conexiones puedes
        usar tus claves de API solo durante esta sesión del proyecto. Se envían por HTTPS al
        servidor privado para consultar al proveedor y no se guardan en el proyecto.
      </p>
      {(['claude', 'openai', 'fal'] as const).map((k) => (
        <label>
          {k === 'claude' ? 'Anthropic · Claude' : k === 'fal' ? 'fal · Kling 2.6 Pro' : 'OpenAI'}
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
  const casting = (
    <div class="ws-grid">
      <label>
        Voz de OpenAI
        <select
          value={s.performer || 'marin'}
          onChange={(e) =>
            void patch(
              { performer: e.currentTarget.value as Studio['performer'] },
              'Voz elegida · ' + e.currentTarget.value,
            )
          }
        >
          {performers.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Interpretación para nuevas tomas
        <input
          maxLength={300}
          value={s.tone || ''}
          placeholder="Perú, tono íntimo, duda al inicio y alivio al final"
          onInput={(e) => void patch({ tone: e.currentTarget.value })}
        />
      </label>
    </div>
  );
  let count = 0,
    cinemaCount = 0;
  try {
    count = sequence(d.text).length;
    cinemaCount = sequence(d.text, true).length;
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
          {s.shots.length} {s.shots.length === 1 ? 'escena' : 'escenas'} · {timecode(total)}
        </span>
      </div>
      {!!s.shots.length && (
        <section class="ws-production">
          <div class="ws-row">
            <h3>Producción · v{d.n}</h3>
            <span>
              {s.approved && !outdated
                ? 'Montaje aprobado'
                : s.remount
                  ? 'Montaje pendiente'
                  : film
                    ? 'Corte para revisar'
                    : 'En preparación'}
            </span>
          </div>
          <div class="ws-counts">
            {[
              ...(fromChat
                ? [
                    ['Desde el chat', 1, 1],
                    ['Planos', s.shots.filter((x) => x.visual.trim()).length, s.shots.length],
                    ['Revisadas', s.shots.filter((x) => x.done).length, s.shots.length],
                  ]
                : [
                    ['Claude · dirección', Number(!!s.brief), 1],
                    ['OpenAI · planos', planned, s.shots.length],
                    ['Claude · revisión', reviewed, s.shots.length],
                  ]),
              ['Voces', rows.filter((r) => r.voice).length, s.shots.length],
              ['Clips', rows.filter((r) => r.video).length, s.shots.length],
              ['Aprobadas', rows.filter((r) => r.approved).length, s.shots.length],
            ].map(([label, n, total]) => (
              <div key={String(label)}>
                <small>{label}</small>
                <b>
                  {n} / {total}
                </b>
                <progress aria-label={String(label)} value={Number(n)} max={Number(total)} />
              </div>
            ))}
          </div>
          <details>
            <summary>Seguir las {rows.length} escenas · medios de este navegador</summary>
            <div class="ws-scenes">
              {rows.map((r) => (
                <button
                  key={r.i}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    select(r.i);
                    step(3);
                  }}
                >
                  <span>
                    {r.i + 1} · {s.shots[r.i]!.heading}
                  </span>
                  <b>{r.stage}</b>
                </button>
              ))}
            </div>
          </details>
          {s.log[0] && <small>Último registro · {s.log[0].event}</small>}
        </section>
      )}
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
            <div class="ws-formats">
              <button
                type="button"
                aria-pressed={s.format === '16:9'}
                onClick={() => void patch({ format: '16:9', approved: false })}
              >
                ▰　YouTube · 16:9
              </button>
              <button
                type="button"
                aria-pressed={s.format === '9:16'}
                onClick={() => void patch({ format: '9:16', approved: false })}
              >
                ▯　Shorts y Reels · 9:16
              </button>
              {s.format === '16:9' && (
                <label>
                  Objetivo
                  <select
                    value={s.targetMinutes ?? 0}
                    onChange={(e) =>
                      void patch({ targetMinutes: Number(e.currentTarget.value) || undefined })
                    }
                  >
                    <option value="0">Duración libre</option>
                    {[5, 8, 9, 10, 12, 15, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} minutos
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <ScriptPlan
              text={d.text}
              wide={s.format === '16:9'}
              minutes={s.targetMinutes}
              scenes={count}
            />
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
                Estilo visual
                <input
                  maxLength={1600}
                  value={s.style}
                  placeholder="Ej. documental nocturno, cámara al hombro"
                  onInput={(e) => void patch({ style: e.currentTarget.value })}
                />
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
            <button
              class="eq-btn"
              type="button"
              disabled={!count || !saved || sync !== 'Guardado'}
              onClick={() => generate(false)}
            >
              Ir directo a edición sin IA →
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
            <Estimate count={count} />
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

            {authorization}
            <article class="ws-cinema">
              <h3>Producción por escenas · recomendada</h3>
              <p>
                Claude define la historia. OpenAI diseña cada toma. Claude revisa la continuidad y
                escribe la dirección de movimiento y voz. Revisa el resultado en Secuencia y prueba
                una escena en Montaje antes de encargar el bloque.
              </p>
              <small>
                {cinemaCount
                  ? cinemaCount +
                    ' escenas estimadas · hasta ' +
                    (1 + 2 * Math.ceil(cinemaCount / blocksOf)) +
                    ' consultas de texto desde cero.'
                  : 'Divide el guion en capítulos de hasta 200 escenas.'}{' '}
                Las voces y los clips se autorizan por separado. Mantén abierta esta pestaña
                mientras avanza.
              </small>
              <button
                class="eq-btn is-primary"
                type="button"
                disabled={!saved || !cinemaCount || !paid || !hasKeys || sync !== 'Guardado'}
                onClick={() => generate(true, false, true)}
              >
                {reviewed === s.shots.length && reviewed > 0 && !outdated
                  ? 'Abrir secuencia revisada'
                  : 'Dirigir y revisar con Claude + OpenAI'}
              </button>
            </article>
            {casting}
            <article>
              <h3>Borrador automático con imágenes fijas</h3>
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
            <h3>Solo guion técnico</h3>
            <small>
              Hasta {1 + Math.ceil(count / blocksOf)} consultas de texto. Sin segunda revisión de
              Claude.
            </small>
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
                  : fromChat
                    ? 'Desde el chat · secuencia editable'
                    : 'Secuencia editable sin IA'}
              </span>
            </div>
            {!outdated && (
              <details class="vb-chat-export">
                <summary>Retomar en el chat</summary>
                <p>
                  La ficha incluye los textos y planos de esta versión. Los archivos y las claves se
                  quedan en el estudio.
                </p>
                <label>
                  Secuencia para el chat
                  <textarea
                    readOnly
                    rows={5}
                    onFocus={(event) => event.currentTarget.select()}
                    value={JSON.stringify(
                      {
                        titulo: s.release?.title || v.title,
                        gancho: v.hook,
                        publico: s.audience,
                        referencias: s.references,
                        estilo: s.style,
                        notas: s.notes,
                        minutos: s.targetMinutes,
                        fecha: v.date || undefined,
                        portada: s.release?.cover,
                        descripcion: s.release?.description,
                        capitulos: s.release?.chapters,
                        escenas: s.shots.map((x) => ({
                          voz: x.line,
                          plano: x.visual,
                          rotulo: x.heading,
                          segundos: x.seconds,
                          sonido: x.sound,
                          corte: x.cut,
                          objetivo: x.purpose,
                        })),
                      },
                      null,
                      2,
                    )}
                  />
                </label>
              </details>
            )}
            {s.brief && (
              <details open={!reviewed}>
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
                {fromChat
                  ? 'Desde el chat'
                  : shot.source === 'editor'
                    ? 'Base editable'
                    : shot.source}
              </strong>
              <span>Bloque {Math.floor(index / blocksOf) + 1}</span>
            </div>
            <p class="ws-quote">{shot.line}</p>
            {shot.review && (
              <article class="ws-cinema">
                <h3>Claude · revisión del plano de OpenAI</h3>
                <p>{shot.review.note}</p>
                <p>{shot.review.delivery}</p>
                <small>
                  Si editas la duración, plano, sonido, transición u objetivo, repite la revisión en
                  Dirección.
                </small>
                <button type="button" class="eq-btn" onClick={() => step(3)}>
                  Probar esta escena →
                </button>
              </article>
            )}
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
            <article>
              <h3>Encuadre y subtítulos</h3>
              <div class="ws-grid">
                <label>
                  Ajuste del plano
                  <select
                    value={shot.framing ?? 'fit'}
                    onChange={(e) =>
                      void updateShot({
                        framing: e.currentTarget.value as 'fit' | 'fill',
                        mediaApproved: false,
                      })
                    }
                  >
                    <option value="fit">Mostrar completo</option>
                    <option value="fill">Rellenar y recortar</option>
                  </select>
                </label>
                <label>
                  Rótulo
                  <select
                    value={shot.showTitle === undefined ? 'auto' : shot.showTitle ? 'on' : 'off'}
                    onChange={(e) =>
                      void updateShot({
                        showTitle:
                          e.currentTarget.value === 'auto'
                            ? undefined
                            : e.currentTarget.value === 'on',
                        mediaApproved: false,
                      })
                    }
                  >
                    <option value="auto">Solo en gráficos</option>
                    <option value="on">Mostrar</option>
                    <option value="off">Ocultar</option>
                  </select>
                </label>
              </div>
              <label class="ws-check">
                <input
                  type="checkbox"
                  checked={shot.captions !== false}
                  onChange={(e) =>
                    void updateShot({ captions: e.currentTarget.checked, mediaApproved: false })
                  }
                />{' '}
                Integrar subtítulos en la imagen
              </label>
              <button type="button" class="eq-btn" disabled={outdated} onClick={scenePreview}>
                Previsualizar esta escena
              </button>
              {sample && <video controls playsInline src={sample} />}
            </article>
            {costs}
            {authorization}
            {casting}
            {shot.performer && (
              <small>
                Voz guardada · {shot.performer}. Cambiar la selección afecta solo a las nuevas
                tomas.
              </small>
            )}
            {shot.review || shot.pendingClip ? (
              <article class="ws-cinema">
                <h3>
                  Escena {index + 1} · {rows[index]?.stage}
                </h3>
                {shot.review && (
                  <>
                    <p>{shot.review.note}</p>
                    <p>Locución · {shot.review.delivery}</p>
                    <label>
                      Movimiento · fal / Kling 2.6 Pro
                      <textarea
                        rows={4}
                        disabled={!!shot.pendingClip}
                        value={shot.review.motion}
                        maxLength={900}
                        onChange={(e) => {
                          const motion = e.currentTarget.value.trim();
                          if (motion)
                            void updateShot(
                              { review: { ...shot.review!, motion }, mediaApproved: false },
                              'Movimiento editado · escena ' + (index + 1),
                            );
                          else e.currentTarget.value = shot.review!.motion;
                        }}
                      />
                    </label>
                  </>
                )}
                <small>
                  Prueba la voz por separado o pide la escena completa. fal genera clips de 5 o 10
                  segundos sin audio. El montaje usa la locución y tu música. Para tomas largas
                  divide el guion o carga un video propio.
                </small>
                {shot.pendingClip && <small>Encargo de fal · {shot.pendingClip}</small>}
                <div class="ws-row">
                  {!shot.pendingClip && (
                    <button
                      class="eq-btn"
                      type="button"
                      disabled={!available.openai || !paid || outdated}
                      onClick={() => synthetic('voice')}
                    >
                      Probar voz · {s.performer || 'marin'}
                    </button>
                  )}
                  <button
                    class="eq-btn is-primary"
                    type="button"
                    disabled={sync !== 'Guardado' || (!shot.pendingClip && (outdated || !paid))}
                    onClick={() =>
                      motion(
                        false,
                        !!rows[index]?.video && !!rows[index]?.voice && !shot.pendingClip,
                      )
                    }
                  >
                    {shot.pendingClip
                      ? 'Recuperar clip'
                      : rows[index]?.video
                        ? rows[index]?.voice
                          ? 'Rehacer clip'
                          : 'Completar voz'
                        : 'Producir escena'}
                  </button>
                  {shot.pendingClip && (
                    <button
                      class="eq-btn"
                      type="button"
                      onClick={() => {
                        if (
                          confirm(
                            'Se quitará el vínculo local. Esto no cancela el encargo en fal ni sus cargos. ¿Continuar?',
                          )
                        )
                          void updateShot(
                            { pendingClip: undefined },
                            'Encargo desvinculado · ' + shot.pendingClip,
                          );
                      }}
                    >
                      Desvincular
                    </button>
                  )}
                </div>
                {rows[index]?.video && rows[index]?.voice && !shot.pendingClip && (
                  <>
                    {(sample || rows[index]?.approved) && (
                      <button
                        class="eq-btn"
                        type="button"
                        disabled={outdated}
                        onClick={() =>
                          void updateShot(
                            { mediaApproved: !rows[index]?.approved },
                            'Muestra ' +
                              (index + 1) +
                              (rows[index]?.approved ? ' reabierta' : ' aprobada'),
                          )
                        }
                      >
                        {rows[index]?.approved ? 'Reabrir muestra' : 'Aprobar voz y movimiento'}
                      </button>
                    )}
                  </>
                )}
                {rows[0]?.approved ? (
                  <button
                    type="button"
                    class="eq-btn"
                    disabled={!paid || outdated || sync !== 'Guardado'}
                    onClick={() => motion(true)}
                  >
                    Completar bloque {1 + Math.floor(index / blocksOf)} · clips y voces pendientes
                  </button>
                ) : (
                  <small>
                    Aprueba la muestra de la escena 1 para habilitar la producción por bloques.
                  </small>
                )}
                {firstPending && firstPending.i !== index && (
                  <button class="eq-btn" type="button" onClick={() => select(firstPending.i)}>
                    Ir a la escena pendiente {firstPending.i + 1}
                  </button>
                )}
              </article>
            ) : (
              <small>Para generar movimiento con fal, usa «Dirigir y revisar» en Dirección.</small>
            )}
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
              conservan solo en este navegador. Guarda una copia al terminar.{' '}
              {'VideoEncoder' in window && 'AudioEncoder' in window
                ? 'El motor por fotogramas reutiliza escenas terminadas si el códec es compatible.'
                : 'Mantén la pestaña visible para la grabación en tiempo real.'}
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
                <video
                  ref={setPlayer}
                  style={{ aspectRatio: s.format === '16:9' ? '16/9' : '9/16' }}
                  controls
                  src={film}
                  playsInline
                />
                <a
                  class="eq-btn"
                  href={film}
                  download={
                    'Xapiensys-v' +
                    d.n +
                    '.' +
                    (movie?.type.startsWith('video/mp4') ? 'mp4' : 'webm')
                  }
                >
                  Guardar una copia del video
                </a>
                <small>
                  {s.remount || outdated
                    ? 'Corte anterior. Vuelve a montar para aprobar los cambios.'
                    : 'Último montaje de este navegador.'}
                </small>
                {movie && !s.remount && !outdated && (
                  <ReleasePanel
                    name={v.title}
                    movie={movie}
                    video={player}
                    studio={s}
                    save={(release) => void patch({ release })}
                  />
                )}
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
            {film && reviewed > 0 && firstPending && (
              <small>Aprueba las muestras pendientes en Montaje antes de aprobar la entrega.</small>
            )}
            {film && !s.remount && !outdated && (!reviewed || !firstPending) && (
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
              wide={s.format === '16:9'}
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
  wide,
  title,
  entries,
  save,
}: {
  wide: boolean;
  title: string;
  entries: Outcome[];
  save: (entry: Outcome) => void;
}) {
  const [platform, setPlatform] = useState<Outcome['platform']>(wide ? 'YouTube' : 'TikTok');
  const [hours, setHours] = useState('24');
  const [heading, setHeading] = useState(title);
  const [views, setViews] = useState('');
  const [hold, setHold] = useState('');
  const [stats, statsSet] = useState({ ctr: '', hold30: '', avgSeconds: '', revenue: '' });
  const fields = {
    ctr: 'Clics por impresión (%)',
    hold30: 'Retención a 30 s (%)',
    avgSeconds: 'Duración media en segundos',
    revenue: 'Ingresos estimados en S/',
  };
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
      ...(platform === 'YouTube'
        ? Object.fromEntries(Object.entries(stats).map(([k, r]) => [k, optional(r)]))
        : {}),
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
    statsSet({ ctr: '', hold30: '', avgSeconds: '', revenue: '' });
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
        {platform === 'YouTube' &&
          (Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
            <label key={k}>
              {fields[k]}
              <input
                type="number"
                min={0}
                step="any"
                value={stats[k]}
                onInput={(e) => statsSet({ ...stats, [k]: e.currentTarget.value })}
              />
            </label>
          ))}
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
            {x.hold30 != null && ' · ' + x.hold30 + '% a los 30 s'}
            {x.ctr != null && ' · CTR ' + x.ctr + '%'}
            {x.avgSeconds != null && ' · ' + timecode(x.avgSeconds) + ' de media'}
            {x.revenue != null && ' · S/ ' + x.revenue.toFixed(2)}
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
