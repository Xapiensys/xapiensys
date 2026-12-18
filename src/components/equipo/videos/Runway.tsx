import { useState } from 'preact/hooks';
import { scoreScript } from '@/lib/content/scriptScore';
import { narration } from '@/lib/content/narration';
import { timecode, blocksOf } from '@/lib/content/webStudio';

export function ScriptPlan({
  text,
  wide,
  minutes,
  scenes,
}: {
  text: string;
  wide: boolean;
  minutes?: number | undefined;
  scenes: number;
}) {
  const speech = narration(text),
    count = speech ? speech.split(/\s+/).length : 0;
  const grade = scoreScript(text, '', wide, wide ? minutes : undefined);
  const tip = grade.criteria
    .filter((c) => c.tip)
    .sort((a, b) => b.max - b.pts - (a.max - a.pts))[0];
  const target = wide && minutes ? minutes * 150 : 0;
  return (
    <div class="ws-plan">
      <div>
        <small>Voz estimada</small>
        <b>{timecode(Math.ceil(count / 2.5))}</b>
      </div>
      <div>
        <small>Palabras</small>
        <b>
          {count}
          {target ? ' / ' + target : ''}
        </b>
      </div>
      <div>
        <small>Escenas</small>
        <b>{scenes}</b>
      </div>
      <div>
        <small>Guion</small>
        <b>{count ? grade.total + ' / 100' : '—'}</b>
      </div>
      <p>
        {!count
          ? 'Pega tu narración para estimar el ritmo y el trabajo de producción.'
          : !scenes
            ? 'Revisa los párrafos y enlaces. El límite es de 200 tomas.'
            : tip?.tip ||
              'Antes de producir, comprueba que los primeros 30 segundos cumplen la promesa del título.'}
      </p>
    </div>
  );
}

export function Estimate({ count }: { count: number }) {
  const [rates, set] = useState(['', '', '']);
  const amounts = [1 + Math.ceil(count / blocksOf), count, count];
  const valid = rates.every((r) => r !== '' && Number.isFinite(Number(r)) && Number(r) >= 0);
  const cost = amounts.reduce((a, n, i) => a + n * Number(rates[i]), 0);
  return (
    <details>
      <summary>Estimar mi presupuesto en soles</summary>
      <p>
        Usa tus costos medios por solicitud. El cálculo cubre el primer corte desde cero.
        Movimiento, reintentos e impuestos adicionales se calculan aparte.
      </p>
      <div class="ws-grid">
        {['Texto', 'Imagen', 'Voz'].map((label, i) => (
          <label key={label}>
            {label} · {amounts[i]} solicitudes
            <input
              type="number"
              min="0"
              step="any"
              placeholder="S/ por solicitud"
              value={rates[i]}
              onInput={(e) => set(rates.map((r, j) => (i === j ? e.currentTarget.value : r)))}
            />
          </label>
        ))}
      </div>
      <strong aria-live="polite">
        {valid
          ? 'Estimado · S/ ' + cost.toFixed(2)
          : 'Ingresa tus tres tarifas para calcular el total.'}
      </strong>
      <small> Esta estimación es local. Configura los topes de gasto con cada proveedor.</small>
    </details>
  );
}
