import { channels, checks, stages, windows } from '@/lib/content-engine/vocabulary';
import type { Project } from '@/lib/content-engine/content-engine.schema';
import { Field, Form, Rows, type Panel, advance, uid, today, download, money } from './common';

const dateField = <Field name="date" label="Fecha" type="date" value={today()} />;
const refField = <Field name="path" label="Archivo relativo" hint="renders/pilar.mp4" />;
const platformField = <Field name="platform" label="Plataforma" options={channels} />;
export function Production({ p, edit, go }: Panel) {
  const step = stages.indexOf(p.stage),
    scenes = p.script?.scenes ?? [];
  return (
    <>
      <h2>Recursos locales</h2>
      <p>
        Rutas relativas a media-workspace. Disponibilidad declarada por el equipo. Exporta el banco
        para renderizar en tu computadora.
      </p>
      {p.assets.map((a, i) => (
        <div class="asset">
          <div>
            {a.path}
            <small>
              {a.kind} · {a.license}
            </small>
          </div>
          <select
            aria-label={'Disponibilidad de ' + a.path}
            value={a.availability}
            onChange={(e) => {
              const value = e.currentTarget.value as typeof a.availability;
              edit('Disponibilidad actualizada', (d) => {
                d.assets[i]!.availability = value;
              });
            }}
          >
            {['No disponible', 'Local', 'Sincronizado'].map((v) => (
              <option>{v}</option>
            ))}
          </select>
        </div>
      ))}
      <details>
        <summary>＋ Registrar recurso</summary>
        <Form
          button="Añadir referencia"
          save={(v) =>
            edit('Recurso añadido', (d) =>
              d.assets.push({
                id: uid(),
                kind: v.kind!,
                path: v.path!,
                license: v.license!,
                sceneId: v.scene || undefined,
                availability: 'No disponible',
              }),
            )
          }
        >
          {refField}
          <Field name="kind" label="Tipo" />
          <Field name="license" label="Licencia o pendiente" />
          <Field name="scene" label="Escena" optional options={scenes.map((s) => [s.id, s.goal])} />
        </Form>
      </details>
      <h2>Producción y renders</h2>
      {step < 4 ? (
        <button onClick={() => go(3)}>Revisar borrador →</button>
      ) : (
        <>
          {step === 4 && (
            <button
              class="primary"
              onClick={() =>
                edit('Producción iniciada', (d) => {
                  advance(d);
                  if (!d.compositions.length)
                    d.compositions.push({
                      id: 'Pilar',
                      format: '16:9',
                      fps: 30,
                      scenes: scenes.map((s) => s.id),
                    });
                })
              }
            >
              Iniciar producción
            </button>
          )}
          {step >= 5 && (
            <>
              <details>
                <summary>
                  Avance por escena · {scenes.filter((s) => s.state === 'Lista').length}/
                  {scenes.length}
                </summary>
                {scenes.map((s, i) => (
                  <div class="asset">
                    {s.goal}
                    <select
                      aria-label={s.goal}
                      value={s.state}
                      disabled={step > 5}
                      onChange={(e) => {
                        const state = e.currentTarget.value as typeof s.state;
                        edit('Escena actualizada', (d) => {
                          d.script!.scenes[i]!.state = state;
                        });
                      }}
                    >
                      {['Pendiente', 'En curso', 'Lista'].map((v) => (
                        <option>{v}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </details>
              {step === 5 &&
                (scenes.every((s) => s.state === 'Lista') ? (
                  <button onClick={() => edit('Escenas listas', advance)}>Pasar a render</button>
                ) : (
                  <p>Marca las escenas listas antes de pasar al render.</p>
                ))}
              {p.renders.map((r) => (
                <p>
                  {r.kind} · {r.compositionId} · {r.seconds} s · {r.path}
                </p>
              ))}
              {step <= 6 && (
                <Form
                  button="Registrar render local"
                  save={(v) =>
                    edit('Render registrado', (d) => {
                      d.renders.push({
                        id: uid(),
                        kind: v.kind as 'Prueba' | 'Máster',
                        compositionId: v.comp!,
                        path: v.path!,
                        seconds: Number(v.seconds),
                      });
                      if (v.kind === 'Máster') advance(d);
                    })
                  }
                >
                  {refField}
                  <Field
                    name="kind"
                    label="Salida"
                    options={
                      step === 6 && p.renders.some((r) => r.kind === 'Prueba')
                        ? ['Prueba', 'Máster']
                        : ['Prueba']
                    }
                  />
                  <Field
                    name="comp"
                    label="Composición"
                    options={p.compositions.map((c) => [c.id, c.id + ' · ' + c.format])}
                  />
                  <Field label="Duración real (s)" name="seconds" type="number" min={0.01} />
                </Form>
              )}
              {step === 6 && !p.renders.length && <p>Registra una prueba antes del máster.</p>}
              {step >= 7 && (
                <>
                  <h2>Control de calidad</h2>
                  {Object.entries(checks).map(([key, label]) => (
                    <label class="check">
                      <input
                        type="checkbox"
                        checked={p.qa.includes(key)}
                        disabled={step > 7}
                        onChange={() =>
                          edit('Control actualizado', (d) => {
                            d.qa = d.qa.includes(key)
                              ? d.qa.filter((x) => x !== key)
                              : [...d.qa, key];
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                  {step === 7 ? (
                    <button
                      disabled={p.qa.length !== Object.keys(checks).length}
                      onClick={() => edit('Auditoría completada', advance)}
                    >
                      Pasar a extracción
                    </button>
                  ) : (
                    <button onClick={() => go(5)}>Distribuir →</button>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

type Post = Project['publications'][number];
export function Distribution({ p, edit, go }: Panel) {
  const step = stages.indexOf(p.stage);
  function post(a?: Post) {
    return (
      <details>
        <summary>
          {a ? a.platform + ' · ' + a.status + ' · ' + a.title : '＋ Nueva publicación'}
        </summary>
        <Form
          button="Guardar paquete"
          save={(v) =>
            edit('Paquete guardado', (d) => {
              const data: Post = {
                id: a?.id ?? uid(),
                platform: v.platform as Post['platform'],
                title: v.title!,
                description: v.description!,
                cta: v.cta!,
                date: v.date || undefined,
                status: v.status as Post['status'],
                url: v.url || undefined,
                link: v.link || undefined,
                path: v.path!,
                thumbnail: v.thumb || undefined,
                clipId: v.clip || undefined,
              };
              if (a) d.publications[p.publications.indexOf(a)] = data;
              else d.publications.push(data);
            })
          }
        >
          <Field label="Plataforma" name="platform" options={channels} value={a?.platform} />
          <Field
            name="clip"
            label="Clip (vacío para pilar)"
            options={p.clips.map((c) => [c.id, c.title])}
            optional
            value={a?.clipId}
          />
          <Field label="Título" name="title" value={a?.title} />
          <Field label="Archivo" name="path" value={a?.path} />
          <Field type="area" label="Descripción" name="description" value={a?.description} />
          <Field label="CTA" name="cta" value={a?.cta} />
          <Field label="Enlace comercial" name="link" type="url" optional value={a?.link} />
          <Field name="thumb" label="Miniatura" optional value={a?.thumbnail} />
          <Field label="Fecha en Lima" type="date" name="date" optional value={a?.date} />
          <Field
            name="status"
            label="Estado declarado"
            options={
              step < 8
                ? ['Borrador']
                : step === 8
                  ? ['Borrador', 'Programada']
                  : ['Borrador', 'Programada', 'Publicada']
            }
            value={a?.status}
          />
          <Field name="url" type="url" label="URL publicada" optional value={a?.url} />
        </Form>
        {a && <button onClick={() => download(a.id, a)}>Exportar paquete guardado</button>}
      </details>
    );
  }
  return (
    <>
      <h2>Cortes verticales</h2>
      <p>Contrasta inicio y fin con el máster y revisa la adaptación antes de marcar un corte.</p>
      {p.clips.map((c, i) => (
        <details>
          <summary>
            {c.title} · {c.verified ? 'Verificado' : 'Sin verificar'}
          </summary>
          <Rows
            data={{
              Gancho: c.hook,
              Contexto: c.context,
              Desarrollo: c.development,
              Recompensa: c.reward,
              Subtítulos: c.subtitles,
              Encuadre: c.framing,
              Archivo: c.path,
            }}
          />
          {step >= 8 && (
            <Form
              button="Confirmar tiempos y archivo"
              save={(v) =>
                edit('Corte verificado', (d) => {
                  const clip = d.clips[i]!;
                  clip.start = Number(v.start);
                  clip.end = Number(v.end);
                  clip.verified = true;
                })
              }
            >
              <Field name="start" label="Inicio (s)" type="number" min={0} value={c.start} />
              <Field
                name="end"
                label="Fin (s)"
                type="number"
                max={p.renders.find((r) => r.kind === 'Máster')?.seconds}
                value={c.end}
              />
            </Form>
          )}
        </details>
      ))}
      {p.script && (
        <details>
          <summary>＋ Proponer corte</summary>
          <Form
            button="Guardar corte"
            save={(v) =>
              edit('Corte propuesto', (d) =>
                d.clips.push({
                  id: uid(),
                  sceneId: v.scene!,
                  hook: v.hook!,
                  context: v.context!,
                  development: v.development!,
                  reward: v.reward!,
                  subtitles: v.subtitles!,
                  framing: v.frame!,
                  title: v.title!,
                  description: v.desc!,
                  path: v.path!,
                  verified: false,
                }),
              )
            }
          >
            <Field
              label="Escena"
              name="scene"
              options={p.script.scenes.map((s) => [s.id, s.goal])}
            />
            {Object.entries({
              title: 'Título',
              desc: 'Descripción',
              hook: 'Gancho',
              context: 'Contexto',
              development: 'Desarrollo',
              reward: 'Resolución',
              frame: 'Encuadre',
              subtitles: 'Subtítulos',
            }).map(([name, label]) => (
              <Field name={name} label={label} />
            ))}
            {refField}
          </Form>
        </details>
      )}
      <h2>Paquetes de publicación</h2>
      <p>
        La programación es un registro manual. Sube el archivo en la plataforma y guarda su URL
        aquí.
      </p>
      {p.publications.map((a) => post(a))}
      {post()}
      {step < 8 ? (
        <button onClick={() => go(4)}>Revisar producción →</button>
      ) : step === 8 ? (
        <button onClick={() => edit('Distribución iniciada', advance)}>
          Habilitar registro de publicaciones
        </button>
      ) : step === 9 && p.publications.some((a) => a.status === 'Publicada') ? (
        <button onClick={() => edit('Análisis iniciado', advance)}>Pasar a análisis</button>
      ) : null}
    </>
  );
}

const measurements = {
  views: 'Vistas',
  impressions: 'Impresiones',
  ctr: 'CTR %',
  unique: 'Espectadores únicos',
  seconds: 'Media (s)',
  retention: 'Retención %',
  completion: 'Finalización %',
  subscribers: 'Suscriptores',
  followers: 'Seguidores',
  comments: 'Comentarios',
  shares: 'Compartidos',
  saves: 'Guardados',
  clicks: 'Clics',
  leads: 'Leads',
  conversions: 'Conversiones',
};
const published = (p: Project): [string, string][] =>
  p.publications
    .filter((a) => a.status === 'Publicada')
    .map((a) => [a.id, a.platform + ' · ' + a.title]);
export function Growth({ p, edit }: Panel) {
  const posts = published(p);
  return (
    <>
      <h2>Resultados por ventana</h2>
      <p>Deja en blanco lo que la plataforma no mida. Repetir una ventana actualiza su registro.</p>
      {!posts.length ? (
        <p>Registra primero la URL de una publicación.</p>
      ) : (
        <details>
          <summary>＋ Registrar medición</summary>
          <Form
            button="Guardar medición"
            save={(v) =>
              edit('Medición guardada', (d) => {
                const item = d.metrics.find(
                  (m) => m.publicationId === v.post && m.window === v.window,
                );
                const data = {
                  ...item,
                  id: item?.id ?? uid(),
                  date: v.date!,
                  publicationId: v.post!,
                  window: v.window as (typeof windows)[number],
                  notes: v.notes || undefined,
                  ...Object.fromEntries(
                    Object.keys(measurements)
                      .filter((k) => v[k])
                      .map((k) => [k, Number(v[k])]),
                  ),
                };
                if (!item) d.metrics.push(data);
                else Object.assign(item, data);
              })
            }
          >
            <Field name="post" label="Publicación" options={posts} />
            <Field name="window" label="Ventana" options={windows} />
            {dateField}
            {Object.entries(measurements).map(([name, label]) => (
              <Field name={name} label={label} type="number" optional />
            ))}
            <Field name="notes" label="Momentos fuertes, caídas y preguntas" type="area" optional />
          </Form>
        </details>
      )}
      {p.metrics.map((m) => {
        const a = p.publications.find((x) => x.id === m.publicationId)!;
        const values = p.metrics
          .filter(
            (x) =>
              x.window === m.window &&
              x.publicationId !== a.id &&
              p.publications.some((y) => y.id === x.publicationId && y.platform === a.platform),
          )
          .flatMap((x) => x.views ?? []);
        return (
          <details>
            <summary>
              {a.platform} · {m.window} · {a.title} · {m.views ?? '—'} vistas
            </summary>
            <Rows
              data={Object.fromEntries(
                Object.entries(measurements).map(([k, label]) => [
                  label,
                  m[k as keyof typeof measurements],
                ]),
              )}
            />
            <p>{m.notes}</p>
            {values.length > 0 && (
              <p>
                Media de otras publicaciones de este proyecto en la misma plataforma y ventana ·{' '}
                {(values.reduce((n, x) => n + x, 0) / values.length).toFixed(1)} vistas (n ={' '}
                {values.length}).
              </p>
            )}
          </details>
        );
      })}
      <h2>Experimentos</h2>
      <p>Registra las limitaciones antes de atribuir un cambio a una causa.</p>
      {[...p.experiments, undefined].map((x, i) => (
        <details>
          <summary>{x ? x.hypothesis : '＋ Nueva hipótesis'}</summary>
          <Form
            button="Guardar experimento"
            save={(v) =>
              edit('Experimento guardado', (d) => {
                d.experiments[i] = {
                  id: x?.id ?? uid(),
                  hypothesis: v.hypothesis!,
                  format: v.format!,
                  variable: v.variable!,
                  result: v.result || undefined,
                  evidence: v.evidence || undefined,
                  limitations: v.limitations || undefined,
                  conclusion: v.conclusion || undefined,
                  next: v.next!,
                };
              })
            }
          >
            {(
              [
                'hypothesis',
                'format',
                'variable',
                'result',
                'evidence',
                'limitations',
                'conclusion',
                'next',
              ] as const
            ).map((k, j) => (
              <Field
                name={k}
                label={
                  [
                    'Hipótesis',
                    'Formato',
                    'Variable',
                    'Resultado',
                    'Evidencia',
                    'Límites',
                    'Conclusión',
                    'Próxima acción',
                  ][j]!
                }
                value={x?.[k]}
                optional={j > 2 && j < 7}
              />
            ))}
          </Form>
        </details>
      ))}
      {p.stage === 'Análisis' && p.metrics.length > 0 && (
        <button onClick={() => edit('Aprendizajes revisados', advance)}>
          Pasar a optimización
        </button>
      )}
    </>
  );
}
export function Finance({ p, edit }: Panel) {
  const posts = published(p);
  const sum = (kind: string) =>
    p.finances.filter((f) => f.kind === kind).reduce((n, f) => n + f.cents, 0);
  return (
    <>
      <h2>Balance del proyecto</h2>
      {p.finances.length ? (
        <Rows
          data={{
            Bruto: money(sum('Ingreso')),
            Costos: money(sum('Costo')),
            'Beneficio estimado': money(sum('Ingreso') - sum('Costo')),
            Proyecciones: money(sum('Proyección')),
            Minutos: p.finances.reduce((t, f) => t + f.minutes, 0),
            Conversiones: p.conversions.length,
          }}
        />
      ) : (
        <p>Sin movimientos registrados en soles.</p>
      )}
      {p.finances.map((f) => (
        <p>
          {f.date} · {f.kind} · {f.source} · {money(f.cents)}
        </p>
      ))}
      <details>
        <summary>＋ Registrar movimiento</summary>
        <Form
          button="Guardar movimiento"
          save={(v) =>
            edit('Movimiento registrado', (d) =>
              d.finances.push({
                id: uid(),
                source: v.source!,
                kind: v.kind as Project['finances'][number]['kind'],
                cents: Math.round(Number(v.amount) * 100),
                minutes: Number(v.minutes),
                date: v.date!,
                publicationId: v.post || undefined,
                conversionId: v.conv || undefined,
              }),
            )
          }
        >
          <Field name="kind" label="Tipo" options={['Ingreso', 'Costo', 'Proyección']} />
          <Field name="source" label="Concepto o fuente" />
          <Field name="amount" label="Importe (S/)" type="number" min={0} />
          <Field name="minutes" type="number" min={0} label="Minutos invertidos" value={0} />
          {dateField}
          <Field name="post" label="Publicación" optional options={posts} />
          <Field
            label="Conversión"
            name="conv"
            optional
            options={p.conversions.map((c) => [
              c.id,
              p.leads.find((l) => l.id === c.leadId)!.alias + ' · ' + c.date,
            ])}
          />
        </Form>
      </details>
      <h2>Oportunidades comerciales</h2>
      {p.leads.map((l) => (
        <p>
          {l.alias} · {l.service} · {l.state}　
          {l.state !== 'Convertido' && (
            <button
              onClick={() =>
                edit('Conversión registrada', (d) => {
                  d.leads.find((x) => x.id === l.id)!.state = 'Convertido';
                  d.conversions.push({ id: uid(), leadId: l.id, date: today() });
                })
              }
            >
              Registrar conversión
            </button>
          )}
        </p>
      ))}
      {posts.length ? (
        <details>
          <summary>＋ Lead por publicación</summary>
          <Form
            button="Guardar lead"
            save={(v) =>
              edit('Lead registrado', (d) =>
                d.leads.push({
                  id: uid(),
                  alias: v.alias!,
                  service: v.service!,
                  state: 'Nuevo',
                  publicationId: v.post!,
                }),
              )
            }
          >
            <Field name="post" label="Publicación" options={posts} />
            <Field name="service" label="Servicio" />
            <Field name="alias" label="Código interno, sin datos de contacto" />
          </Form>
        </details>
      ) : (
        <p>Publica y registra la URL para atribuir leads.</p>
      )}
      {p.eligibility.map((e) => (
        <p>
          {e.platform} · {e.state} · {e.requirements} · {e.progress} · {e.limits} · {e.source} (
          {e.verified})
        </p>
      ))}
      <details>
        <summary>＋ Verificar elegibilidad</summary>
        <Form
          button="Guardar verificación"
          save={(v) =>
            edit('Requisitos documentados', (d) =>
              d.eligibility.push({
                id: uid(),
                platform: v.platform as Post['platform'],
                verified: v.date!,
                source: v.source!,
                state: v.state!,
                requirements: v.req!,
                progress: v.progress!,
                limits: v.limits!,
              }),
            )
          }
        >
          {platformField}
          {dateField}
          <Field name="source" label="URL oficial" type="url" />
          <Field label="Estado" name="state" />
          <Field label="Requisitos" name="req" />
          <Field label="Progreso" name="progress" />
          <Field label="Limitaciones" name="limits" />
        </Form>
      </details>
      {p.opportunities.map((o) => (
        <p>
          {o.kind} · {o.company} · {o.product} · {o.proposal} · {o.state} · {o.terms} ·{' '}
          {o.disclosure}
        </p>
      ))}
      <details>
        <summary>＋ Afiliación, patrocinio o producto</summary>
        <Form
          button="Registrar oportunidad"
          save={(v) =>
            edit('Oportunidad registrada', (d) =>
              d.opportunities.push({
                id: uid(),
                kind: v.kind as Project['opportunities'][number]['kind'],
                company: v.company!,
                product: v.product!,
                proposal: v.proposal!,
                terms: v.terms!,
                state: v.state!,
                disclosure: v.disclosure!,
              }),
            )
          }
        >
          <Field
            label="Vía"
            name="kind"
            options={['Afiliación', 'Patrocinio', 'Producto propio']}
          />
          <Field label="Empresa" name="company" />
          <Field label="Producto" name="product" />
          <Field label="Propuesta o necesidad" name="proposal" />
          <Field label="Estado" name="state" />
          <Field label="Condiciones" name="terms" />
          <Field label="Divulgación comercial" name="disclosure" />
        </Form>
      </details>
    </>
  );
}
