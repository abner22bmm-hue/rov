// Páginas jurídicas: content/legal/<slug>.md (escritas pela frente JURÍDICO).
// Frontmatter: title, description, updated (AAAA-MM-DD), order.
// Tokens {{chave}} (chaves de primeiro nível de rov.config.json) são trocados
// no corpo e no frontmatter antes de renderizar.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { config } from './site';

const PASTA = join(process.cwd(), 'content', 'legal');

export const SLUGS_LEGAIS = [
  'politica-de-privacidade',
  'termos-de-uso',
  'politica-de-cookies',
  'exclusao-de-dados',
  'uso-aceitavel',
] as const;

export interface Secao {
  id: string;
  titulo: string;
}

export interface PaginaLegal {
  slug: string;
  title: string;
  description: string;
  updated: string; // AAAA-MM-DD
  updatedExtenso: string;
  order: number;
  html: string;
  secoes: Secao[];
}

const valores = config as unknown as Record<string, unknown>;

// Valor de token inserido no markdown: tudo que é estrutura de HTML ou de markdown vira
// referência numérica. O marked não interpreta referências como sintaxe (CommonMark), e o
// navegador as decodifica no texto e nos atributos (href). Assim, um valor com "<img ...>",
// "[x](javascript:...)" ou parênteses aparece como texto e nunca vira HTML ou link.
const ESTRUTURA = /[&<>"'`\\[\]()*_~|!#{}]/g;
export function escaparValor(valor: string): string {
  return valor.replace(ESTRUTURA, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Troca {{chave}} pelo valor de rov.config.json. `escapar` = true no corpo markdown;
 * no frontmatter o valor entra cru, porque o Astro escapa ao imprimir {title}/{description}.
 */
function trocarTokens(texto: string, origem: string, escapar: boolean): string {
  return texto.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (_, chave: string) => {
    if (!(chave in valores)) {
      throw new Error(`[legal] Token desconhecido {{${chave}}} em ${origem}. Use uma chave de rov.config.json.`);
    }
    const valor = String(valores[chave]);
    return escapar ? escaparValor(valor) : valor;
  });
}

// Comentários HTML do markdown (notas internas, de revisão ou do advogado) nunca chegam ao HTML
// público. A única marca emitida é a do layout: <!-- RASCUNHO, revisar com advogado -->.
const COMENTARIO = /<!--[\s\S]*?(?:-->|$)/g;
export function semComentarios(texto: string): string {
  return texto.replace(COMENTARIO, '');
}

// N5, defesa em profundidade (além da validação de rov.config.json em site.ts):
// 1. HTML cru do markdown não vira HTML: o renderizador `html` do marked o escapa e ele aparece
//    como texto (nenhuma política usa HTML cru; os comentários já saíram antes). Ver `renderizar`.
// 2. Em cada tag do HTML gerado, todo atributo que leva URL (href, src, action, formaction,
//    xlink:href, poster, data), com ou sem aspas, depois de decodificado como o navegador faria,
//    precisa ser relativo, âncora, http(s), mailto ou tel. Outro esquema (javascript:, data:,
//    vbscript:...) derruba o build. Só se olha dentro de tags, para texto corrido não dar alarme falso.
const ESQUEMAS_PERMITIDOS = new Set(['http', 'https', 'mailto', 'tel']);
const NOMEADAS: Record<string, string> = { colon: ':', tab: '\t', newline: '\n', amp: '&', sol: '/', period: '.' };
function decodificarAtributo(valor: string): string {
  return valor
    .replace(/&#x([0-9a-f]+);?/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);?/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (ref: string, nome: string) => NOMEADAS[nome.toLowerCase()] ?? ref);
}
const ATRIBUTO_URL = /\s(?:href|src|action|formaction|xlink:href|poster|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
export function conferirEsquemas(html: string, origem: string): string {
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) for (const m of tag.matchAll(ATRIBUTO_URL)) {
    const bruto = m[1] ?? m[2] ?? m[3] ?? '';
    const limpo = decodificarAtributo(bruto).replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
    const esquema = limpo.match(/^([a-z][a-z0-9+.-]*):/)?.[1];
    if (esquema && !ESQUEMAS_PERMITIDOS.has(esquema)) {
      throw new Error(`[legal] Link com esquema "${esquema}:" bloqueado em ${origem}: ${bruto}`);
    }
  }
  return html;
}

// HTML cru no markdown (bloco ou inline) sai como texto escapado, nunca como tag.
const escaparHtmlCru = (texto: string) => texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Título do sumário sai do HTML do marked e é impresso pelo Astro (que escapa de novo).
const decodificarTexto = (t: string) =>
  t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// Tipografia do texto corrido (nunca dentro de <...>, ou seja, atributos e hrefs ficam intactos):
// aspas retas viram curvas. Número e unidade ("30 dias") ficam juntos em src/middleware.ts.
const ABRE_ASPAS = /^$|[\s([{—–/-]/;
function tipografiaTexto(texto: string, anterior = ''): string {
  return texto.replace(/&quot;|"/g, (_aspas: string, pos: number, todo: string) => {
    const antes = pos > 0 ? todo[pos - 1] : anterior;
    return ABRE_ASPAS.test(antes) ? '“' : '”';
  });
}

// As aspas no HTML gerado, segmento de texto por segmento de texto (o caractere anterior atravessa
// as tags inline, para a aspa depois de </strong> fechar). "e-mail" não quebra no hífen.
export function tipografia(html: string): string {
  let anterior = '';
  let codigo = false;
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_: string, tag: string | undefined, texto: string | undefined) => {
    if (tag) {
      if (/^<(code|pre)[\s>]/i.test(tag)) codigo = true;
      else if (/^<\/(code|pre)>/i.test(tag)) codigo = false;
      else if (/^<\/?(p|li|h[1-6]|td|th|br|div|blockquote)[\s/>]/i.test(tag)) anterior = '';
      return tag;
    }
    const t = texto ?? '';
    if (codigo) return t;
    const saida = tipografiaTexto(t, anterior).replace(/\be-mail\b/gi, (m) => `<span class="sem-quebra">${m}</span>`);
    anterior = t.slice(-1);
    return saida;
  });
}

function dataIso(valor: unknown, origem: string): string {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return valor.toISOString().slice(0, 10);
  const texto = String(valor ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) throw new Error(`[legal] "updated" inválido em ${origem}: ${texto}`);
  return texto;
}

export function dataExtenso(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}

function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function separarFrontmatter(bruto: string, origem: string) {
  const m = bruto.replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`[legal] Frontmatter ausente em ${origem}`);
  return { dados: (parseYaml(m[1]) ?? {}) as Record<string, unknown>, corpo: m[2] };
}

function renderizar(corpo: string, origem: string): { html: string; secoes: Secao[] } {
  const marked = new Marked({ gfm: true, renderer: { html: ({ text }) => escaparHtmlCru(text) } });
  // Comentários saem antes (para o marked não os tratar como bloco HTML) e depois (garantia).
  let html = semComentarios(marked.parse(semComentarios(corpo), { async: false }) as string);
  conferirEsquemas(html, origem);

  // O <h1> da página vem do layout. Um h1 de abertura no markdown (o título repetido) sai;
  // se ainda sobrar algum h1 no meio do texto, todos os níveis descem um.
  html = html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '');
  if (/<h1[\s>]/i.test(html)) {
    html = html.replace(/<(\/?)h([1-6])(\s|>)/gi, (_, barra: string, n: string, resto: string) => {
      return `<${barra}h${Math.min(6, Number(n) + 1)}${resto}`;
    });
  }

  // Âncoras estáveis em h2 e h3 (#1-quem-somos); os h2 formam o sumário.
  const secoes: Secao[] = [];
  // Ids já usados pelo layout não podem se repetir no corpo.
  const usados = new Set<string>(['conteudo', 'titulo-pagina', 'sumario-titulo', 'outros-titulo', 'menu-principal']);
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, nivel: string, interno: string) => {
    const base = slugificar(interno) || 'secao';
    let id = base;
    let n = 2;
    while (usados.has(id)) id = `${base}-${n++}`;
    usados.add(id);
    if (nivel === '2') secoes.push({ id, titulo: tipografiaTexto(decodificarTexto(interno.replace(/<[^>]+>/g, ''))) });
    return `<h${nivel} id="${id}">${interno}</h${nivel}>`;
  });

  // Links externos abrem em nova aba com rel seguro; internos ficam como estão.
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/g, (tag, url: string) =>
    url.startsWith(config.siteUrl) ? tag : `<a href="${url}" rel="noopener noreferrer"`,
  );

  // Tabelas largas rolam dentro de uma região que recebe foco pelo teclado; a tabela mantém
  // display: table (semântica preservada).
  // O nome da região é o título da seção em que a tabela está.
  let rotuloTabela = 'Tabela';
  html = html.replace(
    /<h([23]) id="[^"]+">([\s\S]*?)<\/h\1>|<table>([\s\S]*?)<\/table>/g,
    (trecho: string, _nivel: string | undefined, titulo: string | undefined, interno: string | undefined) => {
      if (titulo !== undefined) {
        rotuloTabela = `Tabela: ${titulo.replace(/<[^>]+>/g, '').replace(/"/g, '&quot;')}`;
        return trecho;
      }
      return `<div class="tabela" role="region" tabindex="0" aria-label="${rotuloTabela}"><table>${interno}</table></div>`;
    },
  );
  return { html: tipografia(html), secoes };
}

let memo: PaginaLegal[] | null = null;

export function paginasLegais(): PaginaLegal[] {
  if (memo) return memo;
  const arquivos = readdirSync(PASTA).filter((f) => f.endsWith('.md'));
  const paginas = arquivos.map((arquivo) => {
    const origem = `content/legal/${arquivo}`;
    const slug = arquivo.replace(/\.md$/, '');
    const { dados, corpo } = separarFrontmatter(readFileSync(join(PASTA, arquivo), 'utf8'), origem);
    const updated = dataIso(dados.updated, origem);
    const { html, secoes } = renderizar(trocarTokens(corpo, origem, true), origem);
    return {
      slug,
      title: trocarTokens(String(dados.title ?? slug), origem, false),
      description: trocarTokens(String(dados.description ?? ''), origem, false),
      updated,
      updatedExtenso: dataExtenso(updated),
      order: Number(dados.order ?? 99),
      html,
      secoes,
    } satisfies PaginaLegal;
  });
  for (const slug of SLUGS_LEGAIS) {
    if (!paginas.some((p) => p.slug === slug)) throw new Error(`[legal] Falta content/legal/${slug}.md`);
  }
  memo = paginas.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'pt-BR'));
  return memo;
}
