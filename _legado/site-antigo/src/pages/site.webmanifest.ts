import type { APIRoute } from 'astro';
import { icones } from '../lib/media';

// Só lista ícones que existem no build (a frente MÍDIA entrega em /media/brand/).
export const GET: APIRoute = () => {
  const ic = icones();
  const lista = [
    ic.i192 && { src: ic.i192, sizes: '192x192', type: 'image/png' },
    ic.i512 && { src: ic.i512, sizes: '512x512', type: 'image/png' },
  ].filter(Boolean);
  const manifesto = {
    name: 'ROV',
    short_name: 'ROV',
    lang: 'pt-BR',
    start_url: '/',
    display: 'browser',
    background_color: '#17140F',
    theme_color: '#17140F',
    icons: lista,
  };
  return new Response(JSON.stringify(manifesto), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
