/**
 * Notas del vendedor por escena (tecla N en el reproductor; el cliente no las ve).
 * Versión inicial de Claude: Codex la reemplaza con el guion de campo (docs/PLAYBOOK_CAMPO.md,
 * src/content/pitch-scenes/) sin tocar el reproductor.
 */
import type { SceneId } from './contract';

export const sceneNotes: Record<SceneId, string[]> = {
  apertura: [
    'Saluda por el nombre del negocio, no por el tuyo.',
    '«Te preparé algo, son 90 segundos.»',
  ],
  hoy: [
    'Solo hechos: calificación, reseñas, si tiene web.',
    'Pregunta: «¿Cuántos clientes te escriben cuando ya cerraste?»',
  ],
  web: ['Deja que mire su nombre en la pantalla.', 'Señala la dirección y el horario: son suyos.'],
  'x-sales': [
    'Remarca la hora: el local está cerrado y el cliente igual queda atendido.',
    'El contacto cae en una lista: nadie se pierde.',
  ],
  'x-quote': [
    '«¿Cuánto te demoras hoy en pasar un precio?»',
    'Los precios son de ejemplo: con X-Quote van los suyos.',
  ],
  'x-studio': ['Contenido con sus colores para redes, listo para publicar.'],
  sistema: ['Todo conectado: la web trae, el asistente atiende, la cotización cierra.'],
  cierre: [
    'Di el precio una vez y calla.',
    'Ofrece dejarle el enlace por 5 días: «para que lo veas con calma».',
    'Si dice «lo pienso»: agenda el día exacto de la segunda visita.',
  ],
};
