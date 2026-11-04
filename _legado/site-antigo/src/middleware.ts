// Tipografia aplicada a todo HTML gerado (no build estático o middleware roda em cada página):
// número e unidade de prazo ("21 dias", "24 horas") e "CEP 38.405-026" não se separam na quebra
// de linha. Só texto: tags, atributos, <script>, <style>, <pre>, <code> e <textarea> ficam intactos.
import { defineMiddleware } from 'astro:middleware';

const NBSP = ' ';
const UNIDADE = /(\d)[ \t]+(dias úteis|dias|dia|horas|hora|meses|mês|anos|ano)(?!\p{L})/gu;
const CEP = /\bCEP[ \t]+(?=\d)/g;

export function semQuebra(html: string): string {
  let bruto = false;
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_: string, tag?: string, texto?: string) => {
    if (tag) {
      const m = tag.match(/^<(\/?)(script|style|pre|code|textarea)[\s>]/i);
      if (m) bruto = !m[1];
      return tag;
    }
    return bruto ? (texto ?? '') : (texto ?? '').replace(UNIDADE, `$1${NBSP}$2`).replace(CEP, `CEP${NBSP}`);
  });
}

export const onRequest = defineMiddleware(async (_contexto, next) => {
  const resposta = await next();
  if (!resposta.headers.get('content-type')?.includes('text/html')) return resposta;
  return new Response(semQuebra(await resposta.text()), { status: resposta.status, headers: resposta.headers });
});
