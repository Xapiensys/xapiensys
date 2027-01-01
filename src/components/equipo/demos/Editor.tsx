/**
 * Preparador de demos: a la izquierda los datos, a la derecha la web del negocio tal como la verá
 * su dueño. Todo se guarda solo. Se usa únicamente con sesión del equipo.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  DEMO_LINK_DAYS,
  demoSiteSchema,
  MAX_ITEMS,
  MAX_PHOTOS,
  moduleIds,
  moduleLabels,
  paletteIds,
  paletteLabels,
  rubroIds,
  rubroLabels,
  templateHints,
  templateIds,
  templateLabels,
  type DemoItem,
  type DemoSiteData,
} from '@/lib/pitch/contract';
import { moduleOf, templateOf } from '@/lib/pitch/demoView';
import { mentions, parseItems, type BrandRead } from '@/lib/equipo/marca';
import { pitchLink } from '@/lib/equipo/pitchLink';
import { colorsOf, reason, remoteImage, upload } from './image';
import './editor.css';

export interface EditorProps {
  id: number;
  prospectId: number;
  initial: DemoSiteData;
  rev: number;
  token: string;
  status: string;
  expiresAt: number | null;
  views: number;
  wantedAt: number | null;
  publishedAt: number | null;
  domain: string | null;
  repo: string | null;
  caseOk: boolean;
  caseSummary: string | null;
  /** Dígitos de WhatsApp cuando el teléfono es celular. */
  waTo: string | null;
}

const tabs = {
  negocio: 'Negocio',
  fotos: 'Fotos',
  diseno: 'Diseño',
  productos: 'Productos',
  textos: 'Textos',
  entregar: 'Entregar',
} as const;
type Tab = keyof typeof tabs;

/** Nombre humano del campo que no pasó la validación. */
const fieldNames: [RegExp, string][] = [
  [/^business\.name/, 'el nombre del negocio (2 a 80 letras)'],
  [/^business\.(website|mapsUrl|socials)/, 'un enlace: debe empezar con https://'],
  [/^business\.hours/, 'el horario (hasta 7 líneas de 60 letras)'],
  [/^business\.rating/, 'la calificación (0 a 5)'],
  [/^business/, 'un dato del negocio: es demasiado largo'],
  [/^items/, 'un producto: necesita nombre y un precio válido'],
  [/^brand/, 'las iniciales o el color de la marca'],
  [/^copy/, 'un texto: está vacío o es demasiado largo'],
];

const post = async (body: unknown) => {
  const res = await fetch('/api/equipo/demo', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, json };
};

function Field(props: { label: string; hint?: string; children: ComponentChildren }) {
  return (
    <label class="eq-field">
      {props.label}
      {props.children}
      {props.hint && <small>{props.hint}</small>}
    </label>
  );
}

/** Quita los opcionales vacíos: en el contrato, «sin dato» es ausente, no cadena vacía. */
function tidy(d: DemoSiteData): DemoSiteData {
  const b = { ...d.business } as Record<string, unknown>;
  for (const k of ['category', 'district', 'address', 'phone', 'mapsUrl', 'website'])
    if (typeof b[k] === 'string' && !(b[k] as string).trim()) delete b[k];
  for (const k of ['hours', 'socials']) {
    const list = ((b[k] as string[] | undefined) ?? []).map((v) => v.trim()).filter(Boolean);
    if (list.length) b[k] = list;
    else delete b[k];
  }
  const items = (d.items ?? []).filter((i) => i.name.trim());
  return { ...d, business: b as DemoSiteData['business'], items };
}

export default function Editor(props: EditorProps) {
  const [data, setData] = useState(props.initial);
  const [tab, setTab] = useState<Tab>('negocio');
  const [showView, setShowView] = useState(false);
  const [device, setDevice] = useState<'celular' | 'laptop'>('celular');
  const [save, setSave] = useState<'listo' | 'guardando' | 'pendiente' | 'conflicto' | 'error'>(
    'listo',
  );
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState('');
  const [found, setFound] = useState<BrandRead | null>(null);
  const [swatches, setSwatches] = useState<string[]>([]);
  const [state, setState] = useState({ status: props.status, expiresAt: props.expiresAt });
  const [shared, setShared] = useState(false);

  const rev = useRef(props.rev);
  const latest = useRef(data);
  const dirty = useRef(false);
  const saving = useRef<Promise<boolean> | null>(null);
  const timer = useRef(0);
  const trash = useRef<string[]>([]);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const scroll = useRef(0);

  const b = data.business;
  const photos = data.photos ?? [];
  const items = data.items ?? [];

  const reload = () => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    scroll.current = win.scrollY;
    win.location.reload();
  };

  async function flush(): Promise<boolean> {
    clearTimeout(timer.current);
    if (saving.current) await saving.current;
    if (!dirty.current) return true;
    const parsed = demoSiteSchema.safeParse(tidy(latest.current));
    if (!parsed.success) {
      const path = parsed.error.issues[0]?.path.join('.') ?? '';
      setProblem(`Revisa ${fieldNames.find(([re]) => re.test(path))?.[1] ?? 'los datos'}.`);
      setSave('error');
      return false;
    }
    dirty.current = false;
    setProblem('');
    setSave('guardando');
    const job = (async () => {
      try {
        const r = await post({
          accion: 'guardar',
          id: props.id,
          rev: rev.current,
          data: parsed.data,
        });
        if (r.ok) {
          rev.current = r.json.rev as number;
          setSave(dirty.current ? 'pendiente' : 'listo');
          reload();
          for (const src of trash.current.splice(0))
            void fetch(
              `/api/equipo/media?prospecto=${props.prospectId}&src=${encodeURIComponent(src)}`,
              { method: 'DELETE' },
            );
          return true;
        }
        dirty.current = true;
        if (r.status === 409) setSave('conflicto');
        else {
          setSave('error');
          setProblem(
            r.status === 401
              ? 'Tu sesión venció. Ingresa en otra pestaña y vuelve: aquí no se pierde nada.'
              : 'No se pudo guardar. Reintento en unos segundos.',
          );
          timer.current = window.setTimeout(() => void flush(), 8000);
        }
        return false;
      } catch {
        dirty.current = true;
        setSave('error');
        setProblem('Sin conexión. Sigue editando: se guarda cuando vuelva.');
        timer.current = window.setTimeout(() => void flush(), 8000);
        return false;
      }
    })();
    saving.current = job;
    const ok = await job;
    saving.current = null;
    return ok;
  }

  function change(fn: (d: DemoSiteData) => DemoSiteData) {
    latest.current = fn(latest.current);
    setData(latest.current);
    dirty.current = true;
    setSave((s) => (s === 'conflicto' ? s : 'pendiente'));
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 700);
  }
  const setB = (patch: Partial<DemoSiteData['business']>) =>
    change((d) => ({ ...d, business: { ...d.business, ...patch } }));
  const setBrand = (patch: Partial<DemoSiteData['brand']>) =>
    change((d) => ({ ...d, brand: { ...d.brand, ...patch } }));
  const setCopy = (patch: Partial<DemoSiteData['copy']>) =>
    change((d) => ({ ...d, copy: { ...d.copy, ...patch } }));
  const setItem = (i: number, patch: Partial<DemoItem>) =>
    change((d) => ({
      ...d,
      items: (d.items ?? []).map((it, k) => (k === i ? { ...it, ...patch } : it)),
    }));

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setNote(null);
    try {
      await fn();
    } catch (error) {
      setNote({ text: error instanceof Error ? reasonOr(error.message) : reason(''), bad: true });
    } finally {
      setBusy('');
    }
  };
  const reasonOr = (m: string) => (/\s/.test(m) ? m : reason(m));

  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, []);

  // Colores sugeridos: del logo si hay; si no, de la portada.
  const colorSource = data.brand.logo?.src ?? photos[0]?.src;
  useEffect(() => {
    let live = true;
    if (!colorSource) setSwatches([]);
    else
      colorsOf(colorSource)
        .then((c) => live && setSwatches(c))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [colorSource]);

  // La vista de laptop se dibuja a 1280 px y se reduce: se ve la web real, no una versión angosta.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = device === 'laptop' ? 1280 : 390;
      const k = Math.min(1, el.clientWidth / w);
      const f = frame.current!;
      f.style.width = `${w}px`;
      f.style.height = `${el.clientHeight / k}px`;
      f.style.transform = `translateX(-50%) scale(${k})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [device]);

  async function addPhotos(sources: (Blob | string)[]) {
    await run('fotos', async () => {
      const room = MAX_PHOTOS - (latest.current.photos?.length ?? 0);
      if (room <= 0) throw new Error('lleno');
      let last: unknown = null;
      for (const s of sources.slice(0, room)) {
        try {
          const blob = typeof s === 'string' ? await remoteImage(s) : s;
          const photo = await upload(props.prospectId, blob, {
            origin: typeof s === 'string' ? 'web' : 'subida',
          });
          change((d) => ({ ...d, photos: [...(d.photos ?? []), photo] }));
          if (typeof s === 'string')
            setFound((f) => f && { ...f, images: f.images.filter((u) => u !== s) });
        } catch (error) {
          last = error;
        }
      }
      if (last) throw last;
    });
  }

  async function setLogo(source: Blob | string) {
    await run('logo', async () => {
      const blob = typeof source === 'string' ? await remoteImage(source) : source;
      const logo = await upload(props.prospectId, blob, {
        side: 512,
        alpha: true,
        origin: typeof source === 'string' ? 'web' : 'subida',
      });
      const old = latest.current.brand.logo?.src;
      if (old) trash.current.push(old);
      setBrand({ logo });
    });
  }

  function dropPhoto(src: string) {
    trash.current.push(src);
    change((d) => ({
      ...d,
      photos: (d.photos ?? []).filter((p) => p.src !== src),
      items: d.items?.map((i) => {
        if (i.photo !== src) return i;
        const rest = { ...i };
        delete rest.photo;
        return rest;
      }),
    }));
  }
  const move = (i: number, to: number) =>
    change((d) => {
      const list = [...(d.photos ?? [])];
      list.splice(to, 0, ...list.splice(i, 1));
      return { ...d, photos: list };
    });

  /** Arrastrar o pegar: archivos, o una imagen desde otra pestaña (llega como enlace). */
  const fromTransfer = (t: DataTransfer | null): (Blob | string)[] => {
    if (!t) return [];
    const files = [...t.files].filter((f) => f.type.startsWith('image/'));
    if (files.length) return files;
    const src = t.getData('text/html').match(/<img[^>]+src="(https?:[^"]+)"/i)?.[1];
    const uri = src?.replace(/&amp;/g, '&') ?? t.getData('text/uri-list').split('\n')[0]?.trim();
    return uri && /^https?:/.test(uri) ? [uri] : [];
  };
  useEffect(() => {
    if (tab !== 'fotos') return;
    const paste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea')) return;
      const list = fromTransfer(e.clipboardData);
      if (list.length) void addPhotos(list);
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [tab]);

  const doubt = useRef('');
  async function readSite(form: HTMLFormElement) {
    const url = String(new FormData(form).get('enlace') ?? '').trim();
    if (!url) return;
    await run('traer', async () => {
      const res = await fetch('/api/equipo/traer', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        brand?: BrandRead;
        url?: string;
        error?: string;
      };
      if (!json.brand) throw new Error(json.error ?? 'sin_respuesta');
      const r = json.brand;
      // Hay dominios vencidos que hoy son de otro: nada se copia sin que alguien lo confirme.
      if (!mentions(r, latest.current.business.name) && doubt.current !== url) {
        doubt.current = url;
        setNote({
          bad: true,
          text: `Esa página no nombra a ${latest.current.business.name}${r.title ? ` (se llama «${r.title}»)` : ''}. Ábrela y revisa que sea suya. Si lo es, toca «Traer» otra vez.`,
        });
        return;
      }
      setFound(r);
      // Completa lo que falta; lo que el equipo ya escribió no se toca.
      const cur = latest.current;
      const got: string[] = [];
      const patch: Partial<DemoSiteData['business']> = {};
      if (!cur.business.phone && r.phones[0]) {
        patch.phone = r.phones[0].slice(0, 32);
        got.push('teléfono');
      }
      if (!cur.business.address && r.address) {
        patch.address = r.address.slice(0, 160);
        got.push('dirección');
      }
      if (!cur.business.socials?.length && r.socials.length) {
        patch.socials = r.socials.slice(0, 4);
        got.push('redes');
      }
      if (!cur.business.website && json.url && json.url.length <= 300) patch.website = json.url;
      setB(patch);
      if (!cur.brand.accent && r.color && /^#[0-9a-f]{6}$/i.test(r.color)) {
        setBrand({ accent: r.color });
        got.push('color');
      }
      if (!cur.brand.logo && r.logos[0]) {
        try {
          const logo = await upload(props.prospectId, await remoteImage(r.logos[0]), {
            side: 512,
            alpha: true,
            origin: 'web',
          });
          setBrand({ logo });
          got.push('logo');
        } catch {
          // Sin logo legible se queda el monograma.
        }
      }
      setNote({
        text:
          (got.length ? `Completé: ${got.join(', ')}. ` : 'No encontré datos nuevos. ') +
          (r.images.length
            ? `Hay ${r.images.length} fotos para elegir en la pestaña Fotos.`
            : 'No encontré fotos.'),
      });
    });
  }

  async function writeCopy() {
    await run('textos', async () => {
      if (!(await flush())) throw new Error('Primero corrige el dato marcado en rojo.');
      const r = await post({ accion: 'redactar', id: props.id, contexto: found?.text ?? '' });
      if (!r.ok)
        throw new Error(
          r.json.error === 'sin_ia'
            ? 'La IA no respondió o no está configurada. Los textos quedaron como estaban.'
            : String(r.json.error),
        );
      change((d) => ({ ...d, copy: r.json.copy as DemoSiteData['copy'], source: 'ia' }));
      setNote({ text: 'Textos nuevos. Léelos antes de enviar la demo.' });
    });
  }

  async function setStatus(estado: 'aprobar' | 'compartir') {
    if (!(await flush())) return false;
    const r = await post({ accion: 'estado', id: props.id, estado });
    if (!r.ok) {
      setNote({ text: reason(r.json.error), bad: true });
      return false;
    }
    if (typeof r.json.rev === 'number') rev.current = r.json.rev;
    setState({
      status: String(r.json.status),
      expiresAt: (r.json.expiresAt as number | null) ?? null,
    });
    return true;
  }

  // Al dueño le llega el pitch; su página se abre desde ahí.
  const url = `${location.origin}/p/${props.token}/pitch`;
  const active = Boolean(state.expiresAt && state.expiresAt > Date.now());
  const msg = `Hola, te escribe el equipo de Xapiensys. Preparamos esta presentación de 42 segundos para ${b.name}: ${url} . Al final puedes abrir y probar tu página web desde tu celular. Queda disponible ${DEMO_LINK_DAYS} días.`;
  const missing = useMemo(
    () =>
      [
        !photos.length &&
          templateOf(data) !== 'clasica' && ['fotos', 'Sube al menos una foto del negocio.'],
        data.itemsExample && ['productos', 'Cambia los productos y precios de ejemplo.'],
        !b.phone && ['negocio', 'Agrega el WhatsApp del negocio.'],
      ].filter(Boolean) as [Tab, string][],
    [data],
  );

  const saveText = {
    listo: 'Guardado',
    guardando: 'Guardando…',
    pendiente: 'Sin guardar',
    conflicto: 'Otra persona guardó cambios',
    error: 'No guardado',
  }[save];

  return (
    <div class="pd" data-view={showView}>
      <header class="pd-top">
        <a class="pd-back" href="/equipo/pitch/demos">
          ← Demos
        </a>
        <h1>{b.name || 'Sin nombre'}</h1>
        <span class="pd-save" data-s={save} role="status">
          {saveText}
        </span>
        <div class="pd-acts">
          <a
            class="eq-btn"
            href={pitchLink(b, {
              data,
              token: props.token,
              origin: location.origin,
            })}
            onClick={async (e) => {
              const { href } = e.currentTarget;
              e.preventDefault();
              if (await flush()) location.href = href;
            }}
          >
            Ver pitch
          </a>
          <button
            class="eq-btn"
            type="button"
            onClick={async () => {
              if (state.status !== 'aprobada' && !(await setStatus('aprobar'))) return;
              if (await flush()) location.href = `/equipo/pitch/${props.id}`;
            }}
          >
            Pitch sin señal
          </button>
          <button
            class="eq-btn is-primary"
            type="button"
            onClick={async () => {
              if (!active && !(await setStatus('compartir'))) return;
              if (await flush()) setShared(true);
            }}
          >
            Enviar pitch
          </button>
        </div>
      </header>

      {save === 'conflicto' && (
        <p class="eq-notice is-error pd-msg" role="alert">
          Alguien del equipo guardó esta demo mientras la editabas.{' '}
          <button
            type="button"
            class="pd-link"
            onClick={async () => {
              const r = await fetch(`/api/equipo/demo?id=${props.id}`).then((x) => x.json());
              if (!r.ok) return;
              rev.current = r.rev;
              latest.current = r.data;
              dirty.current = false;
              setData(r.data);
              setSave('listo');
              reload();
            }}
          >
            Traer su versión
          </button>{' '}
          o{' '}
          <button
            type="button"
            class="pd-link"
            onClick={async () => {
              const r = await fetch(`/api/equipo/demo?id=${props.id}`).then((x) => x.json());
              if (!r.ok) return;
              rev.current = r.rev;
              dirty.current = true;
              void flush();
            }}
          >
            quedarte con la tuya
          </button>
        </p>
      )}
      {problem && save === 'error' && (
        <p class="eq-notice is-error pd-msg" role="alert">
          {problem}
        </p>
      )}
      {shared && (
        <div class="eq-notice pd-msg pd-share" role="status">
          <input
            readOnly
            value={url}
            aria-label="Enlace del pitch"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            class="eq-btn"
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(url)
                .then(() => setNote({ text: 'Enlace copiado.' }))
                .catch(() => {})
            }
          >
            Copiar
          </button>
          <a
            class="eq-btn is-wa"
            target="_blank"
            rel="noopener"
            href={`https://wa.me/${props.waTo ?? ''}?text=${encodeURIComponent(msg)}`}
          >
            WhatsApp
          </a>
          <button class="pd-link" type="button" onClick={() => void setStatus('compartir')}>
            Renovar {DEMO_LINK_DAYS} días
          </button>
          <span class="eq-muted">
            Vence el{' '}
            {new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long' }).format(
              state.expiresAt ?? 0,
            )}{' '}
            · {props.views} visitas
          </span>
        </div>
      )}
      {note && (
        <p
          class={`eq-notice pd-msg ${note.bad ? 'is-error' : ''}`}
          role={note.bad ? 'alert' : 'status'}
        >
          {note.text}
        </p>
      )}

      <div class="pd-body">
        <div class="pd-panel">
          <div
            class="pd-tabs"
            role="tablist"
            aria-label="Secciones de la demo"
            onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (!step) return;
              const all = Object.keys(tabs) as Tab[];
              const next = all[(all.indexOf(tab) + step + all.length) % all.length]!;
              setTab(next);
              setShowView(false);
              document.getElementById(`t-${next}`)?.focus();
            }}
          >
            {(Object.keys(tabs) as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                id={`t-${t}`}
                aria-selected={tab === t && !showView}
                aria-controls="pd-form"
                onClick={() => {
                  setTab(t);
                  setShowView(false);
                }}
              >
                {tabs[t]}
              </button>
            ))}
            <button
              type="button"
              class="pd-see"
              aria-pressed={showView}
              onClick={() => setShowView(!showView)}
            >
              Ver
            </button>
          </div>

          <div class="pd-form" id="pd-form" role="tabpanel" aria-labelledby={`t-${tab}`}>
            {tab === 'negocio' && (
              <>
                <form
                  class="pd-fetch"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void readSite(e.currentTarget);
                  }}
                >
                  <Field
                    label="¿Tiene página o enlace? Trae sus datos, logo y fotos"
                    hint="Funciona con su web o Linktree. Facebook e Instagram piden sesión: de ahí, arrastra las fotos."
                  >
                    <input
                      name="enlace"
                      inputMode="url"
                      autocomplete="off"
                      placeholder="negocio.pe"
                      defaultValue={b.website ?? ''}
                    />
                  </Field>
                  <button class="eq-btn" type="submit" disabled={!!busy}>
                    {busy === 'traer' ? 'Leyendo…' : 'Traer'}
                  </button>
                </form>
                <Field label="Nombre">
                  <input
                    value={b.name}
                    maxLength={80}
                    onInput={(e) => setB({ name: e.currentTarget.value })}
                  />
                </Field>
                <div class="pd-two">
                  <Field label="Rubro">
                    <select
                      value={b.rubro}
                      onChange={(e) =>
                        setB({ rubro: e.currentTarget.value as DemoSiteData['business']['rubro'] })
                      }
                    >
                      {rubroIds.map((r) => (
                        <option key={r} value={r}>
                          {rubroLabels[r]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Qué es">
                    <input
                      value={b.category ?? ''}
                      maxLength={80}
                      placeholder="Cevichería"
                      onInput={(e) => setB({ category: e.currentTarget.value })}
                    />
                  </Field>
                  <Field label="WhatsApp o teléfono">
                    <input
                      value={b.phone ?? ''}
                      maxLength={32}
                      inputMode="tel"
                      onInput={(e) => setB({ phone: e.currentTarget.value })}
                    />
                  </Field>
                  <Field label="Distrito">
                    <input
                      value={b.district ?? ''}
                      maxLength={60}
                      onInput={(e) => setB({ district: e.currentTarget.value })}
                    />
                  </Field>
                </div>
                <Field label="Dirección">
                  <input
                    value={b.address ?? ''}
                    maxLength={160}
                    onInput={(e) => setB({ address: e.currentTarget.value })}
                  />
                </Field>
                <Field label="Horario, una línea por turno" hint="Ejemplo: Lun–Sáb 9 a. m.–7 p. m.">
                  <textarea
                    rows={3}
                    value={(b.hours ?? []).join('\n')}
                    onInput={(e) => setB({ hours: e.currentTarget.value.split('\n').slice(0, 7) })}
                  />
                </Field>
                <Field label="Redes, un enlace por línea">
                  <textarea
                    rows={2}
                    value={(b.socials ?? []).join('\n')}
                    onInput={(e) =>
                      setB({ socials: e.currentTarget.value.split('\n').slice(0, 4) })
                    }
                  />
                </Field>
                <Field label="Enlace de Google Maps">
                  <input
                    value={b.mapsUrl ?? ''}
                    inputMode="url"
                    onInput={(e) => setB({ mapsUrl: e.currentTarget.value })}
                  />
                </Field>
              </>
            )}

            {tab === 'fotos' && (
              <>
                <label
                  class="pd-drop"
                  data-busy={busy === 'fotos'}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.dataset.over = '';
                  }}
                  onDragLeave={(e) => delete e.currentTarget.dataset.over}
                  onDrop={(e) => {
                    e.preventDefault();
                    delete e.currentTarget.dataset.over;
                    const list = fromTransfer(e.dataTransfer);
                    if (list.length) void addPhotos(list);
                  }}
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      void addPhotos([...(e.currentTarget.files ?? [])]);
                      e.currentTarget.value = '';
                    }}
                  />
                  <b>{busy === 'fotos' ? 'Preparando fotos…' : 'Arrastra, pega o elige fotos'}</b>
                  <span>
                    Desde tu equipo, la cámara o directo de otra pestaña. Se reducen solas.
                  </span>
                </label>
                {photos.length > 0 && (
                  <ul class="pd-photos">
                    {photos.map((p, i) => (
                      <li key={p.src}>
                        <img src={p.src} alt={i ? `Foto ${i + 1}` : 'Portada'} />
                        {i === 0 && <span class="eq-pill">Portada</span>}
                        <div>
                          {i > 0 && (
                            <button type="button" onClick={() => move(i, 0)}>
                              Portada
                            </button>
                          )}
                          {i > 1 && (
                            <button
                              type="button"
                              aria-label={`Mover antes la foto ${i + 1}`}
                              onClick={() => move(i, i - 1)}
                            >
                              ←
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Quitar la foto ${i + 1}`}
                            onClick={() => dropPhoto(p.src)}
                          >
                            Quitar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {photos.length > 0 && photos[0]!.w < 1000 && (
                  <p class="eq-muted">
                    La portada mide {photos[0]!.w} px de ancho: en laptop puede verse borrosa. Elige
                    otra más grande si la tienes.
                  </p>
                )}
                {found && found.images.length > 0 && (
                  <section>
                    <h2>De su página</h2>
                    <ul class="pd-photos pd-found">
                      {found.images.slice(0, 18).map((u) => (
                        <li key={u}>
                          <button
                            type="button"
                            disabled={busy === 'fotos'}
                            onClick={() => void addPhotos([u])}
                          >
                            <img
                              src={`/api/equipo/traer?u=${encodeURIComponent(u)}`}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.closest('li')!.hidden = true;
                              }}
                            />
                            Agregar
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <section>
                  <h2>Logo</h2>
                  <div class="pd-logo">
                    {data.brand.logo ? (
                      <img src={data.brand.logo.src} alt="Logo del negocio" />
                    ) : (
                      <input
                        aria-label="Iniciales, si no hay logo"
                        maxLength={3}
                        value={data.brand.monogram}
                        onInput={(e) => setBrand({ monogram: e.currentTarget.value.toUpperCase() })}
                      />
                    )}
                    <label class="eq-btn pd-file">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.currentTarget.files?.[0];
                          e.currentTarget.value = '';
                          if (f) void setLogo(f);
                        }}
                      />
                      {busy === 'logo' ? 'Subiendo…' : data.brand.logo ? 'Cambiar' : 'Subir logo'}
                    </label>
                    {data.brand.logo && (
                      <button
                        type="button"
                        class="pd-link"
                        onClick={() => {
                          trash.current.push(data.brand.logo!.src);
                          setBrand({ logo: undefined });
                        }}
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  {found && found.logos.length > 1 && (
                    <div class="pd-logos">
                      {found.logos.slice(0, 5).map((u) => (
                        <button key={u} type="button" onClick={() => void setLogo(u)}>
                          <img
                            src={`/api/equipo/traer?u=${encodeURIComponent(u)}`}
                            alt="Usar este logo"
                            onError={(e) => {
                              e.currentTarget.parentElement!.hidden = true;
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </section>
                <p class="eq-muted">
                  Las fotos de Google y de su web son del negocio o de sus autores: úsalas para esta
                  propuesta y pide permiso antes de publicar.
                </p>
              </>
            )}

            {tab === 'diseno' && (
              <>
                <fieldset class="pd-opts">
                  <legend>Plantilla</legend>
                  {templateIds.map((t) => (
                    <label key={t}>
                      <input
                        type="radio"
                        name="tpl"
                        checked={templateOf(data) === t}
                        onChange={() => change((d) => ({ ...d, template: t }))}
                      />
                      <span>
                        <b>{templateLabels[t]}</b>
                        {templateHints[t]}
                      </span>
                    </label>
                  ))}
                </fieldset>
                <fieldset class="pd-colors">
                  <legend>Color de la marca</legend>
                  {swatches.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Usar ${c}`}
                      aria-pressed={data.brand.accent === c}
                      style={{ background: c }}
                      onClick={() => setBrand({ accent: c })}
                    />
                  ))}
                  <label>
                    <input
                      type="color"
                      value={data.brand.accent ?? '#1f6f5c'}
                      onInput={(e) => setBrand({ accent: e.currentTarget.value })}
                    />
                    Otro color
                  </label>
                  {data.brand.accent && (
                    <button
                      type="button"
                      class="pd-link"
                      onClick={() => setBrand({ accent: undefined })}
                    >
                      El de la paleta
                    </button>
                  )}
                </fieldset>
                <Field label="Paleta de fondo">
                  <select
                    value={data.brand.palette}
                    onChange={(e) =>
                      setBrand({
                        palette: e.currentTarget.value as DemoSiteData['brand']['palette'],
                      })
                    }
                  >
                    {paletteIds.map((p) => (
                      <option key={p} value={p}>
                        {paletteLabels[p]}
                      </option>
                    ))}
                  </select>
                </Field>
                <fieldset class="pd-opts">
                  <legend>Qué puede hacer su cliente en la página</legend>
                  {moduleIds.map((m) => (
                    <label key={m}>
                      <input
                        type="radio"
                        name="mod"
                        checked={moduleOf(data) === m}
                        onChange={() => change((d) => ({ ...d, module: m }))}
                      />
                      <span>
                        <b>{moduleLabels[m]}</b>
                      </span>
                    </label>
                  ))}
                </fieldset>
              </>
            )}

            {tab === 'productos' && (
              <>
                {data.itemsExample && (
                  <div class="eq-notice">
                    Son de ejemplo y la página lo dice. Pega los reales o corrígelos y confirma.{' '}
                    <button
                      type="button"
                      class="pd-link"
                      onClick={() => change((d) => ({ ...d, itemsExample: false }))}
                    >
                      Ya son los reales
                    </button>
                  </div>
                )}
                <form
                  class="pd-paste"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const area = e.currentTarget.elements.namedItem('lista') as HTMLTextAreaElement;
                    const list = parseItems(area.value).slice(0, MAX_ITEMS);
                    if (!list.length) return;
                    change((d) => ({
                      ...d,
                      items: [...(d.itemsExample ? [] : (d.items ?? [])), ...list].slice(
                        0,
                        MAX_ITEMS,
                      ),
                      itemsExample: false,
                    }));
                    area.value = '';
                  }}
                >
                  <Field label="Pega su carta o lista de precios">
                    <textarea
                      name="lista"
                      rows={4}
                      placeholder={'Ceviche clásico 35\nArroz con mariscos S/ 38\nChicha morada 12'}
                    />
                  </Field>
                  <button class="eq-btn" type="submit">
                    Agregar lista
                  </button>
                </form>
                <ul class="pd-items">
                  {items.map((it, i) => (
                    <li key={i}>
                      <input
                        aria-label="Nombre"
                        value={it.name}
                        maxLength={60}
                        onInput={(e) => setItem(i, { name: e.currentTarget.value })}
                      />
                      <input
                        aria-label="Precio en soles"
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="S/"
                        value={it.price ?? ''}
                        onInput={(e) => {
                          const v = e.currentTarget.value;
                          setItem(i, { price: v === '' ? undefined : Number(v) });
                        }}
                      />
                      <input
                        class="wide"
                        aria-label="Descripción"
                        placeholder="Descripción (opcional)"
                        value={it.desc ?? ''}
                        maxLength={120}
                        onInput={(e) => setItem(i, { desc: e.currentTarget.value || undefined })}
                      />
                      {photos.length > 0 && (
                        <div class="pd-pick" role="group" aria-label={`Foto de ${it.name}`}>
                          {photos.map((p, k) => (
                            <button
                              key={p.src}
                              type="button"
                              aria-label={`Foto ${k + 1}`}
                              aria-pressed={it.photo === p.src}
                              onClick={() =>
                                setItem(i, { photo: it.photo === p.src ? undefined : p.src })
                              }
                            >
                              <img src={p.src} alt="" loading="lazy" />
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        class="pd-link"
                        onClick={() =>
                          change((d) => ({ ...d, items: d.items?.filter((_, k) => k !== i) }))
                        }
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
                {items.length < MAX_ITEMS && (
                  <button
                    type="button"
                    class="eq-btn"
                    onClick={() =>
                      change((d) => ({ ...d, items: [...(d.items ?? []), { name: 'Nuevo' }] }))
                    }
                  >
                    Agregar uno
                  </button>
                )}
              </>
            )}

            {tab === 'textos' && (
              <>
                <button
                  type="button"
                  class="eq-btn"
                  disabled={!!busy}
                  onClick={() => void writeCopy()}
                >
                  {busy === 'textos' ? 'Escribiendo…' : 'Redactar con IA'}
                </button>
                <Field label="Titular">
                  <textarea
                    rows={2}
                    maxLength={80}
                    value={data.copy.heroTitle}
                    onInput={(e) => setCopy({ heroTitle: e.currentTarget.value })}
                  />
                </Field>
                <Field label="Bajada">
                  <textarea
                    rows={3}
                    maxLength={170}
                    value={data.copy.heroSubtitle}
                    onInput={(e) => setCopy({ heroSubtitle: e.currentTarget.value })}
                  />
                </Field>
                <Field label="Botón principal">
                  <input
                    maxLength={28}
                    value={data.copy.ctaLabel}
                    onInput={(e) => setCopy({ ctaLabel: e.currentTarget.value })}
                  />
                </Field>
                <Field label="Sobre el negocio">
                  <textarea
                    rows={4}
                    maxLength={260}
                    value={data.copy.about}
                    onInput={(e) => setCopy({ about: e.currentTarget.value })}
                  />
                </Field>
                <Field label="Frase de cierre">
                  <input
                    maxLength={100}
                    value={data.copy.ctaBand}
                    onInput={(e) => setCopy({ ctaBand: e.currentTarget.value })}
                  />
                </Field>
                {data.copy.services.map((s, i) => (
                  <fieldset class="pd-pair" key={i}>
                    <legend>Servicio {i + 1}</legend>
                    <input
                      aria-label={`Servicio ${i + 1}`}
                      maxLength={40}
                      value={s.title}
                      onInput={(e) => {
                        const title = e.currentTarget.value;
                        setCopy({
                          services: data.copy.services.map((x, k) =>
                            k === i ? { ...x, title } : x,
                          ),
                        });
                      }}
                    />
                    <textarea
                      aria-label={`Descripción del servicio ${i + 1}`}
                      rows={2}
                      maxLength={130}
                      value={s.text}
                      onInput={(e) => {
                        const text = e.currentTarget.value;
                        setCopy({
                          services: data.copy.services.map((x, k) =>
                            k === i ? { ...x, text } : x,
                          ),
                        });
                      }}
                    />
                  </fieldset>
                ))}
                {data.copy.faq.map((f, i) => (
                  <fieldset class="pd-pair" key={`f${i}`}>
                    <legend>Pregunta {i + 1}</legend>
                    <input
                      aria-label={`Pregunta ${i + 1}`}
                      maxLength={90}
                      value={f.q}
                      onInput={(e) => {
                        const q = e.currentTarget.value;
                        setCopy({ faq: data.copy.faq.map((x, k) => (k === i ? { ...x, q } : x)) });
                      }}
                    />
                    <textarea
                      aria-label={`Respuesta ${i + 1}`}
                      rows={2}
                      maxLength={220}
                      value={f.a}
                      onInput={(e) => {
                        const a = e.currentTarget.value;
                        setCopy({ faq: data.copy.faq.map((x, k) => (k === i ? { ...x, a } : x)) });
                      }}
                    />
                  </fieldset>
                ))}
              </>
            )}

            {tab === 'entregar' && (
              <Deliver
                {...props}
                data={data}
                missing={missing}
                go={setTab}
                flush={flush}
                setNote={setNote}
              />
            )}
          </div>
        </div>

        <div class="pd-stage">
          <div class="pd-dev" role="group" aria-label="Tamaño de la vista">
            {(['celular', 'laptop'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
              >
                {d === 'celular' ? 'Celular' : 'Laptop'}
              </button>
            ))}
          </div>
          <div class="pd-frame" ref={box} data-d={device}>
            <iframe
              ref={frame}
              src={`/equipo/demos/vista/${props.id}`}
              title={`Vista previa de la web de ${b.name}`}
              onLoad={() => {
                const win = frame.current?.contentWindow;
                if (!win) return;
                // Un celular no muestra barra; en la web publicada sí queda la normal.
                win.document.documentElement.style.scrollbarWidth = 'none';
                win.scrollTo({ top: scroll.current, behavior: 'instant' });
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Deliver(
  p: EditorProps & {
    data: DemoSiteData;
    missing: [Tab, string][];
    go: (t: Tab) => void;
    flush: () => Promise<boolean>;
    setNote: (n: { text: string; bad?: boolean } | null) => void;
  },
) {
  const [domain, setDomain] = useState(p.domain ?? '');
  const [repo, setRepo] = useState(p.repo ?? '');
  const [ok, setOk] = useState(p.caseOk);
  const [summary, setSummary] = useState(p.caseSummary ?? '');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(Boolean(p.publishedAt));
  const clean = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');
  const valid = /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(clean);

  if (p.missing.length)
    return (
      <>
        <p>Antes de entregar esta web falta:</p>
        <ul class="pd-todo">
          {p.missing.map(([t, text]) => (
            <li key={t}>
              <button type="button" onClick={() => p.go(t)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
        <p class="eq-muted">
          La demo sí se puede presentar y enviar así: lo de muestra va rotulado.
        </p>
      </>
    );
  return (
    <>
      <Field label="Dominio del cliente" hint="Cómpralo a su nombre: es suyo, no de Xapiensys.">
        <input
          value={domain}
          inputMode="url"
          placeholder="elmuelle.pe"
          onInput={(e) => setDomain(e.currentTarget.value)}
        />
      </Field>
      <button
        type="button"
        class="eq-btn is-primary"
        disabled={!valid || busy}
        onClick={async () => {
          setBusy(true);
          p.setNote(null);
          try {
            if (!(await p.flush())) return;
            const { exportSite } = await import('./exportSite');
            await exportSite(p.id, p.data, clean);
            p.setNote({
              text: 'Descargado. Trae la página, sus fotos y los pasos en LEEME.md.',
            });
          } catch (error) {
            p.setNote({ text: error instanceof Error ? error.message : reason(''), bad: true });
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Empaquetando…' : 'Descargar su sitio (.zip)'}
      </button>
      <ol class="pd-steps">
        <li>
          Súbelo en{' '}
          <a href="https://vercel.com/drop" target="_blank" rel="noopener">
            Vercel Drop
          </a>{' '}
          o crea su repositorio privado con los comandos de LEEME.md.
        </li>
        <li>Conecta el dominio en Settings, Domains, y copia los DNS.</li>
        <li>Abre el dominio, haz un pedido de prueba y márcala como publicada.</li>
      </ol>
      <Field label="Repositorio privado (opcional)">
        <input
          value={repo}
          maxLength={200}
          placeholder="Xapiensys/el-muelle"
          onInput={(e) => setRepo(e.currentTarget.value)}
        />
      </Field>
      <label class="pd-check">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.currentTarget.checked)} />
        <span>
          El dueño autorizó mostrar su web, su nombre y sus fotos como caso en xapiensys.com.
        </span>
      </label>
      {ok && (
        <Field
          label="Qué resolvimos, en una frase"
          hint="Solo lo que se hizo. Sin cifras que no hayamos medido."
        >
          <textarea
            rows={3}
            maxLength={240}
            value={summary}
            onInput={(e) => setSummary(e.currentTarget.value)}
          />
        </Field>
      )}
      <button
        type="button"
        class="eq-btn"
        disabled={!valid || busy}
        onClick={async () => {
          setBusy(true);
          p.setNote(null);
          const r = (await p.flush())
            ? await post({
                accion: 'publicar',
                id: p.id,
                dominio: clean,
                repo,
                caso: ok,
                resumen: summary,
              })
            : null;
          setBusy(false);
          if (r?.ok) {
            setDone(true);
            p.setNote({
              text: ok
                ? `${clean} quedó publicada y ya aparece como caso en /proyectos.`
                : `${clean} quedó publicada. No se muestra como caso.`,
            });
          } else if (r)
            p.setNote({
              text:
                r.json.error === 'falta'
                  ? (r.json.missing as string[]).join(' ')
                  : reason(r.json.error),
              bad: true,
            });
        }}
      >
        {done ? 'Actualizar entrega' : 'Marcar como publicada'}
      </button>
    </>
  );
}
