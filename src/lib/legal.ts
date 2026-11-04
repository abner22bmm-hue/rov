// REVISAR COM O TONY: texto provisório.
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import rov from '../../rov.config.json';
import { site } from '../config/site';

export function carregarPolitica(): { titulo: string; descricao: string; html: string } {
  const arquivo = readFileSync('content/legal/politica-de-privacidade.md', 'utf8');
  const partes = arquivo.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);
  if (!partes) throw new Error('Frontmatter da política de privacidade ausente.');
  const campos: Record<string, string> = {};
  for (const linha of partes[1].split(/\r?\n/)) {
    const campo = linha.match(/^(\w+):\s*"(.*)"\s*$/);
    if (campo) campos[campo[1]] = campo[2];
  }
  const valores: Record<string, string> = { ...rov, marca: site.marca };
  const substituir = (texto: string) => texto.replace(/\{\{(\w+)\}\}/g, (marcador, chave: string) => {
    if (!(chave in valores)) throw new Error(`Marcador desconhecido na política: ${marcador}`);
    return valores[chave];
  });
  return { titulo: substituir(campos.title ?? ''), descricao: substituir(campos.description ?? ''), html: limparHtml(marked.parse(substituir(partes[2]), { async: false })) };
}

/** Tira comentários de revisão do HTML publicado e desfaz links para páginas /legal/ que o site novo não tem. */
function limparHtml(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<a href="\/legal\/[^"]*">([\s\S]*?)<\/a>/g, '$1');
}
