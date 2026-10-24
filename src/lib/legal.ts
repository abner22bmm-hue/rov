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

function trocarTokens(texto: string, origem: string): string {
  return texto.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (_, chave: string) => {
    if (!(chave in valores)) {
      throw new Error(`[legal] Token desconhecido {{${chave}}} em ${origem}. Use uma chave de rov.config.json.`);
    }
    return String(valores[chave]);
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

function renderizar(corpo: string): { html: string; secoes: Secao[] } {
  const marked = new Marked({ gfm: true });
  let html = marked.parse(corpo, { async: false }) as string;

  // O <h1> da página vem do layout; se o markdown trouxer h1, todos os níveis descem um.
  if (/<h1[\s>]/i.test(html)) {
    html = html.replace(/<(\/?)h([1-6])(\s|>)/gi, (_, barra: string, n: string, resto: string) => {
      return `<${barra}h${Math.min(6, Number(n) + 1)}${resto}`;
    });
  }

  // Âncoras estáveis nos h2 para o sumário.
  const secoes: Secao[] = [];
  const usados = new Set<string>();
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, interno: string) => {
    let id = slugificar(interno) || 'secao';
    let n = 2;
    while (usados.has(id)) id = `${slugificar(interno)}-${n++}`;
    usados.add(id);
    secoes.push({ id, titulo: interno.replace(/<[^>]+>/g, '') });
    return `<h2 id="${id}">${interno}</h2>`;
  });

  // Links externos abrem em nova aba com rel seguro; internos ficam como estão.
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/g, (tag, url: string) =>
    url.startsWith(config.siteUrl) ? tag : `<a href="${url}" rel="noopener noreferrer"`,
  );

  // A marca de rascunho é emitida pelo layout; evita duplicar a do markdown.
  html = html.replace(/<!--\s*RASCUNHO, revisar com advogado\s*-->\s*/g, '');
  return { html, secoes };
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
    const { html, secoes } = renderizar(trocarTokens(corpo, origem));
    return {
      slug,
      title: trocarTokens(String(dados.title ?? slug), origem),
      description: trocarTokens(String(dados.description ?? ''), origem),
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
