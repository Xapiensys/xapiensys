import type { Proposal, Scene } from '@/lib/content-engine/content-engine.schema';
import { fields, weights, stages } from '@/lib/content-engine/vocabulary';
import { Field, Form, Rows, type Panel, type Values, uid, now, today } from './common';

function pick<T extends string>(v: Values, labels: Record<T, string>) {
  return Object.fromEntries(Object.keys(labels).map((k) => [k, v[k]])) as Record<T, string>;
}
function inputs<T extends string>(
  labels: Record<T, string>,
  data?: Partial<Record<NoInfer<T>, string>>,
  type: 'text' | 'area' = 'text',
) {
  return (Object.keys(labels) as T[]).map((k) => (
    <Field key={k} name={k} label={labels[k]} type={type} value={data?.[k] ?? ''} />
  ));
}
const research = {
  topic: 'Tema',
  audience: 'Público',
  evidence: 'Evidencia de interés o límite',
  competition: 'Competencia',
  originality: 'Originalidad',
  feasibility: 'Viabilidad',
  resources: 'Recursos',
  story: 'Potencial narrativo',
  business: 'Potencial comercial',
};
export function Research({ p, edit, go }: Panel) {
  const r = p.research;
  return (
    <>
      <h2>Radar de oportunidades</h2>
      <p>Registro manual · contrasta la evidencia antes de seleccionar un tema.</p>
      <Form
        button="Guardar investigación"
        save={(v) =>
          edit('Investigación guardada', (d) => {
            d.research = {
              ...pick(v, research),
              date: v.date!,
              hours: Number(v.hours),
              sources: [
                { id: r?.sources[0]?.id ?? uid(), reference: v.ref!, finding: v.finding! },
                ...(r?.sources.slice(1) ?? []),
              ],
              trends: r?.trends ?? [],
            };
            if (['Idea', 'Investigación'].includes(d.stage)) d.stage = 'Validación';
          })
        }
      >
        {inputs(research, r ?? { topic: p.idea })}
        <Field name="date" type="date" label="Fecha" value={r?.date ?? today()} />
        <Field name="hours" type="number" label="Horas estimadas" min={0.1} value={r?.hours} />
        <Field label="Fuente principal" name="ref" value={r?.sources[0]?.reference} />
        <Field name="finding" label="Hallazgo" value={r?.sources[0]?.finding} />
      </Form>
      {r && (
        <>
          <h2>Fuentes</h2>
          {r.sources.map((s) => (
            <p>
              <strong>{s.reference}</strong>
              <br />
              {s.finding}
            </p>
          ))}
          {r.trends.map((t) => (
            <p>
              {t.signal} · {r.sources.find((s) => s.id === t.sourceId)?.reference}
            </p>
          ))}
          <details>
            <summary>＋ Añadir fuente o tendencia</summary>
            <Form
              button="Añadir evidencia"
              save={(v) =>
                edit('Evidencia añadida', (d) => {
                  const id = uid();
                  d.research!.sources.push({ id, reference: v.ref!, finding: v.fact! });
                  if (v.signal)
                    d.research!.trends.push({ id: uid(), sourceId: id, signal: v.signal });
                })
              }
            >
              <Field label="Referencia" name="ref" />
              <Field label="Dato verificable" name="fact" />
              <Field name="signal" label="Tendencia observada (opcional)" optional />
            </Form>
          </details>
          <button onClick={() => go(2)}>Ir a la arena →</button>
        </>
      )}
    </>
  );
}
const pack = {
  promise: 'Promesa',
  hook: 'Gancho',
  difference: 'Diferencia',
  click: 'Motivo de clic',
  stay: 'Permanencia',
  share: 'Por qué compartir',
};
const pitch = {
  title: 'Título',
  thumbnail: 'Miniatura',
  hook: 'Gancho',
  structure: 'Estructura',
  surprise: 'Sorpresa',
  demo: 'Demostración',
  resolution: 'Resolución',
  cta: 'Llamada a la acción',
  segments: 'Segmentos',
};
const audit = { strength: 'Fortaleza', weakness: 'Debilidad', risk: 'Riesgo', fix: 'Mejora' };
export function Arena({ p, edit, go }: Panel) {
  const b = p.packaging,
    locked = Boolean(p.script?.approvedAt);
  if (!p.research) return <button onClick={() => go(1)}>Investigar primero →</button>;
  return (
    <>
      <h2>Títulos y miniaturas</h2>
      {b && (
        <>
          <ol>
            {b.titles.map((t) => (
              <li>{t}</li>
            ))}
          </ol>
          {b.thumbnails.map((t) => (
            <p>▧　{t}</p>
          ))}
          <Rows
            data={{
              Público: p.research.audience,
              Promesa: b.promise,
              Gancho: b.hook,
              Diferencia: b.difference,
              Clic: b.click,
              Permanencia: b.stay,
              Envío: b.share,
            }}
          />
        </>
      )}
      {!locked && (
        <details open={!b}>
          <summary>Editar presentación</summary>
          <Form
            button="Guardar presentación"
            save={(v) =>
              edit('Presentación revisada', (d) => {
                d.packaging = {
                  ...pick(v, pack),
                  titles: v.titles!.split('\n'),
                  thumbnails: v.thumbnails!.split('\n'),
                };
                delete d.selection;
                if (d.proposals.length === 2) d.stage = 'Arena';
              })
            }
          >
            <Field
              type="area"
              label="Mínimo tres títulos distintos, uno por línea"
              name="titles"
              value={b?.titles.join('\n')}
            />
            <Field
              type="area"
              label="Dos miniaturas, una por línea"
              name="thumbnails"
              value={b?.thumbnails.join('\n')}
            />
            {inputs(pack, b)}
          </Form>
        </details>
      )}
      <h2>Contrincantes</h2>
      <p>Evaluación editorial sobre 100. El puntaje no predice visualizaciones.</p>
      <div class="duel">
        {(['A', 'B'] as const).map((id) => {
          const a = p.proposals.find((x) => x.id === id);
          return (
            <section>
              <small>
                {id}　/　{id === 'A' ? 'Narrativo' : 'Experimental'}
              </small>
              {a && (
                <>
                  <h3>{a.title}</h3>
                  <p>«{a.hook}»</p>
                  <Rows
                    data={{
                      Miniatura: a.thumbnail,
                      Arco: a.structure,
                      Giro: a.surprise,
                      Prueba: a.demo,
                      Cierre: a.resolution,
                      CTA: a.cta,
                      Cortes: a.segments,
                    }}
                  />
                  <h3>{a.audit.score.reduce((n, x) => n + x, 0)} / 100</h3>
                  {fields.map((k, i) => (
                    <div class="meter">
                      {k}
                      <meter value={a.audit.score[i]} max={weights[i]} />
                      {a.audit.score[i]}/{weights[i]}
                    </div>
                  ))}
                  <Rows
                    data={{
                      Fortaleza: a.audit.strength,
                      Debilidad: a.audit.weakness,
                      Riesgo: a.audit.risk,
                      Mejora: a.audit.fix,
                    }}
                  />
                  {p.selection?.proposal === id ? (
                    <button class="primary" onClick={() => go(3)}>
                      Revisar guion {id} →
                    </button>
                  ) : (
                    !locked &&
                    p.stage === 'Arena' && (
                      <button
                        onClick={() =>
                          edit('Propuesta ' + id + ' seleccionada', (d) => {
                            d.selection = { proposal: id, at: now() };
                          })
                        }
                      >
                        Seleccionar {id}
                      </button>
                    )
                  )}
                </>
              )}
              {!locked && (
                <details>
                  <summary>
                    {a ? 'Editar' : 'Crear'} propuesta {id}
                  </summary>
                  <Form
                    button="Guardar propuesta"
                    save={(v) =>
                      edit('Propuesta ' + id + ' revisada', (d) => {
                        const item: Proposal = {
                          id,
                          ...pick(v, pitch),
                          audit: {
                            ...pick(v, audit),
                            score: fields.map((_, i) => Number(v['s' + i])),
                          },
                        };
                        d.proposals = [...d.proposals.filter((x) => x.id !== id), item];
                        delete d.selection;
                        if (d.packaging && d.proposals.length === 2) d.stage = 'Arena';
                      })
                    }
                  >
                    {inputs(pitch, a)}
                    {fields.map((f, i) => (
                      <Field
                        name={'s' + i}
                        type="number"
                        value={a?.audit.score[i]}
                        label={f + ' / ' + weights[i]}
                        min={0}
                        max={weights[i]}
                      />
                    ))}
                    {inputs(audit, a?.audit)}
                  </Form>
                </details>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
const technical = {
  goal: 'Objetivo',
  visual: 'Visual principal',
  extras: 'Apoyos',
  capture: 'Captura o demo',
  camera: 'Cámara',
  motion: 'Animación',
  screen: 'Texto en pantalla',
  music: 'Música',
  sfx: 'Efectos',
  transition: 'Transición',
};
export function Script({ p, edit, go }: Panel) {
  const script = p.script,
    scenes = script?.scenes ?? [],
    locked = Boolean(script?.approvedAt);
  const id = p.selection?.proposal ?? script?.proposal;
  if (!id) return <button onClick={() => go(2)}>Seleccionar propuesta →</button>;
  const mismatch = script && id !== script.proposal;
  function editor(s?: Scene) {
    return (
      <details>
        <summary>{s ? 'Editar escena' : '＋ Añadir escena'}</summary>
        <Form
          button="Guardar escena"
          save={(v) =>
            edit('Escena guardada', (d) => {
              const row: Scene = {
                ...pick(v, technical),
                id: s?.id ?? uid(),
                seconds: Number(v.seconds),
                voice: v.voice!,
                subtitles: v.subtitles || v.voice!,
                state: s?.state ?? 'Pendiente',
                marker: v.marker || undefined,
              };
              d.script ??= { proposal: id!, scenes: [] };
              if (s) d.script.scenes[scenes.indexOf(s)] = row;
              else d.script.scenes.push(row);
            })
          }
        >
          <Field name="voice" label="Narración" type="area" value={s?.voice} />
          <Field
            name="subtitles"
            label="Subtítulos (vacío para usar la voz)"
            type="area"
            optional
            value={s?.subtitles === s?.voice ? '' : s?.subtitles}
          />
          <Field name="seconds" type="number" label="Segundos previstos" value={s?.seconds} />
          <Field name="marker" label="Marcas de reel" value={s?.marker} optional />
          {inputs(technical, s)}
        </Form>
      </details>
    );
  }
  let time = 0;
  return (
    <>
      <h2>
        {locked ? 'Guion oficial' : 'Borrador'} {script?.proposal ?? id}
      </h2>
      <p>
        {scenes.length} escenas · {scenes.reduce((n, s) => n + s.seconds, 0)} segundos estimados ·
        verifica tiempos con la voz final.
      </p>
      {mismatch && (
        <p>
          Seleccionaste {id}. El borrador pertenece a {script.proposal}. Para adaptar el texto,
          exporta una copia y revisa cada escena.
        </p>
      )}
      {scenes.map((s, i) => {
        const start = time;
        time += s.seconds;
        return (
          <section class="scene">
            <small>
              {String(i + 1).padStart(2, '0')}　/　{start}–{time} s　·　{s.state}
            </small>
            <h3>{s.goal}</h3>
            <p>{s.voice}</p>
            {s.marker && <em>{s.marker}</em>}
            <details>
              <summary>Dirección técnica</summary>
              <Rows
                data={{
                  Visual: s.visual,
                  Apoyos: s.extras,
                  Captura: s.capture,
                  Cámara: s.camera,
                  Movimiento: s.motion,
                  Pantalla: s.screen,
                  Subtítulos: s.subtitles,
                  Música: s.music,
                  Efectos: s.sfx,
                  Transición: s.transition,
                }}
              />
            </details>
            {!locked && editor(s)}
          </section>
        );
      })}
      {!locked && editor()}
      {locked ? (
        <button class="primary" onClick={() => go(4)}>
          Ir a producción →
        </button>
      ) : !p.selection ? (
        <button onClick={() => go(2)}>Elegir en la arena →</button>
      ) : mismatch ? (
        <button
          onClick={() => {
            if (confirm('¿Asignar las escenas revisadas al nuevo enfoque?'))
              edit('Borrador adaptado', (d) => {
                d.script!.proposal = id;
              });
          }}
        >
          Asignar borrador revisado a {id}
        </button>
      ) : (
        script && (
          <button
            class="primary"
            onClick={() => {
              if (confirm('¿Aprobar el guion y fijar estas escenas como versión oficial?'))
                edit('Guion aprobado', (d) => {
                  d.script!.approvedAt = now();
                  d.stage = stages[4];
                  d.blocker = '';
                });
            }}
          >
            Aprobar guion {id}
          </button>
        )
      )}
    </>
  );
}
