/**
 * Guion de campo del vendedor por escena (tecla N en el reproductor; el cliente no las ve).
 * `sceneNotes` vale para todos; `rubroNotes` agrega preguntas propias del rubro y `objections`
 * se muestra en el cierre. Cambiar el guion no exige tocar el reproductor.
 */
import type { RubroId, SceneId } from './contract';

export const sceneNotes: Record<SceneId, string[]> = {
  apertura: [
    'Saluda por el nombre del negocio, no por el tuyo.',
    '«Te preparé algo con tu negocio, son 90 segundos.»',
    'Gira la laptop hacia él antes de hablar del precio de nada.',
  ],
  hoy: [
    'Solo hechos: calificación, reseñas, si tiene web.',
    'Pregunta y escucha: «¿Cuántos clientes te escriben cuando ya cerraste?»',
  ],
  web: [
    'Deja que mire su nombre en la pantalla. No hables 5 segundos.',
    'Señala la dirección y el horario: son suyos.',
    'Si algo está mal, anótalo: «eso se corrige el mismo día».',
  ],
  'x-sales': [
    'Remarca la hora: el local está cerrado y el cliente igual queda atendido.',
    'El contacto cae en una lista: nadie se pierde.',
  ],
  'x-quote': [
    '«¿Cuánto te demoras hoy en pasar un precio?»',
    'Los precios son de ejemplo: con X-Quote van los suyos.',
  ],
  'x-studio': ['Contenido con sus colores para redes, listo para publicar.'],
  sistema: [
    'Todo conectado: la web trae, el asistente atiende, la cotización cierra.',
    'Pregunta: «¿Qué parte te sirve más hoy?» y vende eso primero.',
  ],
  cierre: [
    'Di el precio una vez y calla.',
    'Ofrece dejarle el enlace por 5 días: «para que lo veas con calma».',
    'Si dice «lo pienso»: agenda el día exacto de la segunda visita.',
    'Registra la visita en la ficha antes de salir del local.',
  ],
};

/** Preguntas y detalles por rubro: se agregan a las notas comunes de esa escena. */
export const rubroNotes: Partial<Record<RubroId, Partial<Record<SceneId, string[]>>>> = {
  construccion: {
    hoy: ['«¿Cuántas listas de materiales te mandan por WhatsApp a la semana?»'],
    'x-quote': ['Muestra que la proforma sale con su logo y el total, lista para reenviar.'],
  },
  automotriz: {
    hoy: ['«¿Cómo le avisas al cliente que su carro ya está listo?»'],
    web: ['Los pasos del taller dan confianza: diagnóstico antes de cobrar.'],
  },
  salud: {
    hoy: ['«¿Quién contesta para separar citas cuando están en consulta?»'],
    web: ['Nada de diagnósticos en la web ni en el chat: solo horarios, ubicación y citas.'],
  },
  belleza: {
    hoy: ['«¿Cuántas citas se te cruzan o se olvidan en la semana?»'],
  },
  comercio: {
    hoy: ['«¿Te preguntan mucho si tienes stock de algo antes de venir?»'],
    web: ['Señala «Separa y recoge»: el cliente llega con el pedido listo.'],
  },
  gastronomia: {
    hoy: ['«¿Por dónde te llegan los pedidos para llevar?»'],
    web: ['La carta del día se cambia desde el celular, sin diseñador.'],
  },
  profesional: {
    hoy: ['«¿Cómo te llegan los clientes nuevos hoy: recomendación o redes?»'],
  },
  educacion: {
    hoy: ['«¿Cuándo abren el próximo ciclo y cómo lo anuncian?»'],
    'x-sales': ['El asistente responde horarios, costos y fechas de inicio a padres y alumnos.'],
  },
};

/** Objeciones frecuentes y una respuesta corta, honesta y sin presionar. */
export const objections: [string, string][] = [
  ['«Está caro»', '¿Comparado con qué? Pregunta cuántos clientes le bastan para recuperarlo.'],
  ['«Ya tengo Facebook»', 'Bien: la web no lo reemplaza, lo junta con Google y WhatsApp.'],
  ['«No tengo tiempo»', 'Nosotros lo armamos; tú solo revisas y apruebas.'],
  ['«Lo pienso»', 'Perfecto. ¿El jueves o el sábado paso a resolver tus dudas?'],
];

export function notesFor(rubro: RubroId, scene: SceneId): string[] {
  return [...sceneNotes[scene], ...(rubroNotes[rubro]?.[scene] ?? [])];
}
