import type { Engine, Project } from '@/lib/content-engine/content-engine.schema';
import { stages } from '@/lib/content-engine/vocabulary';
import { type Panel, Form, Field, now, uid, next, money } from './common';

function Artwork() {
  return (
    <svg class="art" viewBox="0 0 400 250" fill="none" aria-hidden="true">
      <defs>
        <pattern
          id="grid"
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
          patternTransform="matrix(1 .5 -1 .5 0 0)"
        >
          <path d="M32 0H0V32" stroke="var(--color-cyan-a12)" stroke-width="1.5" />
        </pattern>
        <linearGradient id="glass" x1="0" y1="0" x2=".9" y2="1">
          <stop stop-color="var(--color-cyan)" />
          <stop offset="1" stop-color="var(--color-surface-strong)" />
        </linearGradient>
        <path
          id="frame"
          d="M88 82 Q79 77 89 72 L207 13 Q217 8 227 13 L339 69 Q349 74 339 79 L218 139 Q209 143 200 139Z"
        />
      </defs>
      <path fill="url(#grid)" d="M0 0H400V250H0Z" />
      {[82, 55, 28].map((y, i) => (
        <g transform={'translate(0 ' + y + ')'}>
          <use
            href="#frame"
            stroke={i === 0 ? 'var(--color-violet-soft)' : 'var(--color-cyan)'}
            fill="var(--color-surface-raised)"
          />
          {Array.from({ length: 8 }, (_, n) => (
            <path
              d={'M' + (100 + 13 * n) + ' ' + (81 + 6.5 * n) + 'l7 3.5 8-4-7-3.5Z'}
              fill="var(--color-cyan-a42)"
            />
          ))}
        </g>
      ))}
      <use href="#frame" stroke="var(--color-cyan-bright)" stroke-width="2" fill="url(#glass)" />
      <path d="M173 66L257 57L238 99Z" fill="var(--color-on-cyan)" />
      <path d="M173 61L257 52L238 94Z" fill="var(--color-text)" />
      <path
        d="M48 151h16m-8-8v16m273-132h16m-8-8v16M302 193h32m-16-16v32"
        stroke="var(--color-cyan)"
        stroke-width="1.5"
      />
    </svg>
  );
}
export function Overview({
  p,
  edit,
  go,
  doc,
  choose,
  create,
}: Panel & { doc: Engine; choose: (id: string) => void; create: (p: Project) => void }) {
  const [label, tab] = next(p);
  const projects = doc.projects,
    posts = projects.flatMap((x) => x.publications);
  const calendar = projects
    .flatMap((x) => [
      { date: x.target, title: x.idea, kind: 'Objetivo' },
      ...x.publications.map((y) => ({
        date: y.date,
        title: y.title,
        kind: y.platform + ' · ' + y.status,
      })),
    ])
    .filter((a) => a.date)
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const results = projects
    .flatMap((x) =>
      x.metrics.map((m) => ({ ...m, post: x.publications.find((a) => a.id === m.publicationId)! })),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const income = projects.flatMap((x) => x.finances).filter((f) => f.kind === 'Ingreso');
  return (
    <>
      <section class="hero">
        <Artwork />
        <div>
          <small>PROYECTO ACTIVO　 /　 {p.stage}</small>
          <h2>{p.idea}</h2>
          <p>
            {p.blocker ||
              (p.stage === 'Optimización'
                ? 'Usa los resultados para preparar la siguiente idea.'
                : 'Siguiente etapa · ' + stages[stages.indexOf(p.stage) + 1])}
          </p>
          <button class="primary" onClick={() => go(tab)}>
            {label}　→
          </button>
        </div>
      </section>
      <div class="stats">
        {[
          [
            'Pilares pendientes',
            projects.filter(
              (x) => !x.publications.some((a) => !a.clipId && a.status === 'Publicada'),
            ).length,
          ],
          [
            'Clips pendientes',
            projects.reduce(
              (n, x) =>
                n +
                x.clips.filter(
                  (c) => !x.publications.some((a) => a.clipId === c.id && a.status === 'Publicada'),
                ).length,
              0,
            ),
          ],
          ['Programadas', posts.filter((a) => a.status === 'Programada').length],
          ['Ingresos', income.length ? money(income.reduce((n, f) => n + f.cents, 0)) : '—'],
        ].map(([k, v]) => (
          <div>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div class="split">
        <section>
          <h2>Banco editorial</h2>
          {projects.map((x, i) => (
            <button class="project" onClick={() => choose(x.id)}>
              <small>{String(i + 1).padStart(2, '0')}</small>
              <div>
                <strong>{x.idea}</strong>
                <span>
                  {x.line} · {x.stage}
                </span>
              </div>
              <b>↗</b>
            </button>
          ))}
          <details>
            <summary>＋ Nueva idea</summary>
            <Form
              button="Crear proyecto"
              save={(v) => {
                const at = now();
                create({
                  id: uid(),
                  idea: v.idea!,
                  line: v.line as Project['line'],
                  createdAt: at,
                  updatedAt: at,
                  version: 1,
                  stage: 'Idea',
                  blocker: '',
                  history: [],
                  proposals: [],
                  assets: [],
                  narrations: [],
                  compositions: [],
                  renders: [],
                  qa: [],
                  clips: [],
                  publications: [],
                  metrics: [],
                  experiments: [],
                  leads: [],
                  conversions: [],
                  finances: [],
                  eligibility: [],
                  opportunities: [],
                });
              }}
            >
              <Field name="idea" label="Tema" />
              <Field name="line" label="Línea" options={['Alcance', 'Autoridad', 'Conversión']} />
            </Form>
          </details>
        </section>
        <section>
          <h2>
            Calendario <small>Lima</small>
          </h2>
          {!calendar.length && <p>Sin fechas previstas.</p>}
          {calendar.map((x) => (
            <div class="event">
              <time dateTime={x.date}>
                {new Date(x.date + 'T12:00Z').toLocaleDateString('es-PE', {
                  day: '2-digit',
                  month: 'short',
                })}
              </time>
              <div>
                <small>{x.kind}</small>
                {x.title}
              </div>
            </div>
          ))}
        </section>
      </div>
      <details>
        <summary>Plan, bloqueos e historial del proyecto</summary>
        <Form
          button="Actualizar plan"
          save={(v) =>
            edit('Plan actualizado', (d) => {
              d.target = v.target || undefined;
              d.blocker = v.blocker!;
            })
          }
        >
          <Field label="Fecha objetivo" name="target" type="date" optional value={p.target} />
          <Field name="blocker" label="Bloqueos o tareas" value={p.blocker} optional />
        </Form>
        {p.history.map((x) => (
          <p>
            {x.at.slice(0, 10)} · {x.action}
          </p>
        ))}
      </details>
      <h2>Seguimiento</h2>
      <p>
        {p.assets.filter((a) => a.availability === 'No disponible').length} recursos pendientes en
        este proyecto · {projects.flatMap((x) => x.experiments).filter((e) => !e.conclusion).length}{' '}
        experimentos abiertos en el banco
      </p>
      {results.length ? (
        results.slice(0, 4).map((r) => (
          <p>
            {r.post.platform} · {r.post.title} · {r.window} · vistas {r.views ?? '—'} · seguidores{' '}
            {r.followers ?? '—'} · suscriptores {r.subscribers ?? '—'}
          </p>
        ))
      ) : (
        <p>Aún no hay resultados de audiencia registrados.</p>
      )}
    </>
  );
}
