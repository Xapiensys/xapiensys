import type { APIRoute } from 'astro';

export const prerender = false;

/** La lista vive dentro de PITCH; aquí solo quedan el editor y la vista previa de cada web. */
export const GET: APIRoute = ({ redirect }) => redirect('/equipo/pitch/demos', 302);
