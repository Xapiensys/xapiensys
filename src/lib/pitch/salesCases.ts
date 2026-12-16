/**
 * PITCH · casos de X-Sales AI. A partir de la demo (contrato) arma cuatro conversaciones que
 * muestran cómo actúa el asistente según lo que pide el cliente. Solo usa datos de la demo: los
 * precios son los de la cotización de ejemplo (y se marcan así), y si falta un dato (horario,
 * dirección) el asistente no lo inventa: lo deriva al dueño.
 */
import type { DemoSiteData, RubroId } from './contract';

export type CaseId = 'noche' | 'precio' | 'ubicacion' | 'humano';

/** Lo que hace el asistente en cada respuesta: se ve en el panel «Así decide». */
export interface Brain {
  intent: string;
  source: string;
  action: string;
}

export interface SalesMessage {
  from: 'cliente' | 'bot';
  text: string;
  /** Etiqueta bajo la burbuja (p. ej. «precio de ejemplo»). */
  tag?: string;
  brain?: Brain;
}

export interface SalesCase {
  id: CaseId;
  label: string;
  /** Titular de la escena para este caso. */
  title: string;
  time: string;
  customer: string;
  messages: SalesMessage[];
  result: { kind: 'lead' | 'cotizacion' | 'visita' | 'alerta'; title: string; text: string };
}

const money = (n: number) =>
  `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Qué pide un cliente en cada rubro, para el caso «quiere hablar con alguien». */
const ask: Record<RubroId, { noun: string; problem: string; code: string }> = {
  construccion: { noun: 'pedido', problem: 'me llegó incompleto mi pedido', code: '0457' },
  automotriz: {
    noun: 'servicio',
    problem: 'el carro sigue haciendo el mismo ruido',
    code: 'placa ABC-123',
  },
  salud: {
    noun: 'cita',
    problem: 'necesito cambiar mi cita de mañana',
    code: 'a nombre de Ana Torres',
  },
  comercio: { noun: 'pedido', problem: 'me faltó un producto en el pedido', code: '0457' },
  gastronomia: { noun: 'pedido', problem: 'mi pedido llegó frío', code: '0457' },
  belleza: { noun: 'cita', problem: 'necesito mover mi cita del sábado', code: 'a nombre de Rosa' },
  profesional: {
    noun: 'consulta',
    problem: 'tengo una urgencia con mi trámite',
    code: 'expediente 2214',
  },
  educacion: {
    noun: 'matrícula',
    problem: 'no me llegó la constancia de matrícula',
    code: 'código 5521',
  },
  otro: { noun: 'pedido', problem: 'tengo un problema con mi pedido', code: '0457' },
};

export function salesCases(data: DemoSiteData): SalesCase[] {
  const b = data.business;
  const s = data.apps.sales;
  const q = data.apps.quote;
  const first = q.lines[0]!;
  const second = q.lines[1];
  const where = b.address ?? b.district;
  const hours = b.hours?.length ? b.hours.slice(0, 2).join(' · ') : null;
  const r = ask[b.rubro];

  // 1. El guion de FORJA: fuera de horario. El cerebro se infiere por posición del mensaje.
  const noche: SalesCase = {
    id: 'noche',
    label: 'Escribe de noche',
    title: 'Tu local está cerrado. Tu WhatsApp, no.',
    time: s.time,
    customer: s.customer,
    messages: s.messages.map((m, i, all) => {
      if (m.from !== 'bot') return m;
      const lastBot = all.findLastIndex((x) => x.from === 'bot') === i;
      return {
        ...m,
        brain: lastBot
          ? { intent: 'Cierre', source: 'Agenda del negocio', action: 'Deja el pedido anotado' }
          : i <= 1
            ? {
                intent: 'Consulta fuera de horario',
                source: 'Catálogo y horario',
                action: 'Responde al instante',
              }
            : { intent: 'Detalle del pedido', source: 'Catálogo', action: 'Pide lo que falta' },
      };
    }),
    result: {
      kind: 'lead',
      title: 'Prospecto registrado',
      text: `${s.customer} · ${s.leadSummary}`,
    },
  };

  // 2. Pregunta un precio: responde con la lista (de ejemplo) y arma la cotización.
  const total = q.lines.reduce((n, l) => n + l.qty * l.unitPrice, 0);
  const precio: SalesCase = {
    id: 'precio',
    label: 'Pregunta un precio',
    title: 'Pregunta el precio. Recibe la cotización.',
    time: '10:15',
    customer: q.client.split('·')[0]!.trim().slice(0, 30) || 'Cliente',
    messages: [
      { from: 'cliente', text: `Hola, ¿a cuánto tienen ${first.item.toLowerCase()}?` },
      {
        from: 'bot',
        text: `Hola 👋 ${first.item} está a ${money(first.unitPrice)}. ¿Cuántos necesitas? Te armo la cotización al toque.`,
        tag: 'precio de ejemplo',
        brain: {
          intent: 'Pregunta de precio',
          source: 'Lista de precios',
          action: 'Responde con el precio vigente',
        },
      },
      {
        from: 'cliente',
        text: second
          ? `${first.qty}, y también ${second.qty} de ${second.item.toLowerCase()}.`
          : `Necesito ${first.qty}.`,
      },
      {
        from: 'bot',
        text: `Listo. Te envío la cotización ${'COT-0001'} con todo: total ${money(total)}. Vale por 7 días.`,
        tag: 'PDF con tu marca · X-Quote',
        brain: { intent: 'Pide cotización', source: 'X-Quote', action: 'Genera y envía el PDF' },
      },
    ],
    result: { kind: 'cotizacion', title: 'Cotización enviada', text: `COT-0001 · ${money(total)}` },
  };

  // 3. ¿Dónde están? Solo con datos reales; si falta alguno, lo dice y avisa al dueño.
  const ubicacion: SalesCase = {
    id: 'ubicacion',
    label: 'Pregunta dónde están',
    title: 'Te encuentran sin llamarte.',
    time: '18:42',
    customer: 'Cliente nuevo',
    messages: [
      { from: 'cliente', text: '¿Dónde están ubicados? ¿Hasta qué hora atienden hoy?' },
      {
        from: 'bot',
        text: where
          ? `Estamos en ${where}.${hours ? ` Atendemos ${hours}.` : ' El horario de hoy te lo confirma el equipo en un momento.'} Te paso la ubicación 📍`
          : 'Te paso la ubicación en un momento: el equipo te la confirma por aquí.',
        ...(b.mapsUrl ? { tag: 'ubicación de Google Maps' } : {}),
        brain: {
          intent: 'Ubicación y horario',
          source: hours ? 'Ficha del negocio' : 'Ficha (horario pendiente)',
          action: 'Envía el mapa',
        },
      },
      { from: 'cliente', text: 'Perfecto, paso en la tarde.' },
      {
        from: 'bot',
        text: `¡Te esperamos! Si quieres, te separo lo que necesitas para que no esperes.`,
        brain: {
          intent: 'Intención de visita',
          source: 'Historial del chat',
          action: 'Anota la visita',
        },
      },
    ],
    result: {
      kind: 'visita',
      title: 'Visita anotada',
      text: 'Cliente nuevo · pasa hoy en la tarde',
    },
  };

  // 4. Quiere hablar con alguien: el asistente no improvisa, le avisa al dueño.
  const humano: SalesCase = {
    id: 'humano',
    label: 'Quiere hablar contigo',
    title: 'Sabe cuándo pasarte la posta.',
    time: '08:05',
    customer: 'Cliente',
    messages: [
      { from: 'cliente', text: `Buenos días, quiero hablar con el encargado, ${r.problem}.` },
      {
        from: 'bot',
        text: `Lo siento por eso. Ya le aviso al encargado para que te atienda personalmente. ¿Me dejas el dato de tu ${r.noun}?`,
        brain: {
          intent: 'Reclamo · pide una persona',
          source: 'Reglas del negocio',
          action: 'No improvisa: deriva',
        },
      },
      { from: 'cliente', text: `Es ${r.code}.` },
      {
        from: 'bot',
        text: 'Listo, quedó registrado. El encargado te escribe por aquí en unos minutos.',
        brain: {
          intent: 'Datos completos',
          source: 'Historial de pedidos',
          action: 'Pasa el chat al dueño',
        },
      },
    ],
    result: { kind: 'alerta', title: 'Aviso al dueño', text: `Atender ya · ${r.noun} ${r.code}` },
  };

  return [noche, precio, ubicacion, humano];
}
