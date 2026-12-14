import type { ComponentChildren } from 'preact';
import type { Project } from '@/lib/content-engine/content-engine.schema';
import { stages } from '@/lib/content-engine/vocabulary';
export type Panel = {
  p: Project;
  edit: (label: string, fn: (draft: Project) => void) => void;
  go: (tab: number) => void;
};
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
export const money = (cents: number) =>
  new Intl.NumberFormat('es-PE', { currency: 'PEN', style: 'currency' }).format(cents / 100);
export const tabs = [
  'Resumen',
  'Investigación',
  'Arena',
  'Guion',
  'Producción',
  'Distribución',
  'Crecimiento',
  'Ingresos',
];
export function next(p: Project): [string, number] {
  if (p.stage === 'Arena' && p.selection) return ['Revisar guion ' + p.selection.proposal, 3];
  const i = stages.indexOf(p.stage);
  return [
    [
      'Investigar la idea',
      'Completar investigación',
      'Preparar propuestas',
      'Comparar propuestas',
      'Preparar producción',
      'Revisar recursos',
      'Registrar máster',
      'Auditar máster',
      'Verificar cortes',
      'Registrar publicación',
      'Medir resultados',
      'Revisar experimentos',
    ][i]!,
    [1, 1, 2, 2, 4, 4, 4, 4, 5, 5, 6, 6][i]!,
  ];
}
export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export type Values = Record<string, string>;
export function Form({
  save,
  button,
  children,
}: {
  save: (v: Values) => void;
  button: string;
  children: ComponentChildren;
}) {
  return (
    <form
      class="entry"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        save(Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()])));
      }}
    >
      {children}
      <div class="wide">
        <button class="primary">{button}</button>
      </div>
    </form>
  );
}
export function Field({
  name,
  label,
  value = '',
  type = 'text',
  options,
  optional = false,
  hint,
  min,
  max,
}: {
  name: string;
  label: string;
  value?: string | number | undefined;
  type?: 'text' | 'area' | 'url' | 'number' | 'date';
  options?: readonly (string | [string, string])[];
  optional?: boolean;
  hint?: string;
  min?: number;
  max?: number | undefined;
}) {
  const props = { name, defaultValue: value, required: !optional };
  return (
    <label class={type === 'area' ? 'wide' : ''}>
      {label}
      {options ? (
        <select name={name} required={!optional}>
          {optional && <option value="">Sin asignar</option>}
          {options.map((o) =>
            Array.isArray(o) ? (
              <option value={o[0]} selected={o[0] === value}>
                {o[1]}
              </option>
            ) : (
              <option selected={o === value}>{o}</option>
            ),
          )}
        </select>
      ) : type === 'area' ? (
        <textarea {...props} rows={3} maxLength={4000} placeholder={hint} />
      ) : type === 'number' ? (
        <input {...props} type="number" min={min} max={max} step="any" />
      ) : type === 'date' ? (
        <input {...props} type="date" />
      ) : type === 'url' ? (
        <input {...props} type="url" placeholder={hint} />
      ) : (
        <input {...props} type="text" placeholder={hint} maxLength={500} />
      )}
    </label>
  );
}
export function Rows({ data }: { data: Record<string, string | number | undefined> }) {
  return (
    <dl>
      {Object.entries(data).map(
        ([k, v]) =>
          v !== undefined && (
            <div>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
export function advance(p: Project) {
  p.stage = stages[stages.indexOf(p.stage) + 1] ?? p.stage;
}
