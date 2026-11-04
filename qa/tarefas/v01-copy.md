# Tarefa: criar src/content/copy.ts

## Objetivo
Criar `src/content/copy.ts` com TODO o texto do site, copiado **palavra por palavra** de `docs/SPEC.md` (seções Header, 1 a 10, Rodapé, SEO). Nenhum texto pode ser inventado, resumido ou reescrito. Acentos, pontuação, emojis (😊, ✓) e travessões exatamente como na SPEC.

## Arquivos que você pode criar ou editar
- `src/content/copy.ts` (criar). **Nenhum outro arquivo.** Não apague `TAREFA.md`.

## Docs a seguir
- `docs/SPEC.md` (fonte do texto), `CLAUDE.md` (regras fixas: nada de preço, nada inventado).

## Formato obrigatório

```ts
/** Trecho de texto com destaque opcional. */
export type Trecho = string | { texto: string; destaque: 'laranja' | 'manuscrita' };
/** Uma linha de título = lista de trechos. Um título com quebra de linha = várias linhas. */
export type Linha = Trecho[];

export const copy = {
  meta: { titulo: '...', descricao: '...' },          // SPEC > SEO
  header: {
    links: [ { rotulo: 'Soluções', ancora: '#solucoes' }, ... ],   // na ordem da SPEC
    logo: 'ROV',
    pilula: 'Falar com a ROV',
    menuAbrir: 'Abrir menu', menuFechar: 'Fechar menu',
  },
  ctaLeve: { texto: 'Agendar diagnóstico →' },
  hero: { rotulo, titulo: Linha[], subtitulo, ctaPrincipal, ctaSecundario, indicadorScroll },
  problema: { capitulo: 'CAP. 01 — O PROBLEMA', titulo: Linha[], conversa: { mensagem, hora: '21:47', visto: 'visto há 14 h' }, dores: [{ titulo, texto }] },
  rovFaz: { capitulo, titulo: Linha[], texto, conversa: [{ autor: 'cliente' | 'agente', texto }], funcoes: [{ titulo, texto }], rodape },
  modulos: { titulo: Linha[], texto, cards: [{ nome, texto, para }], ctaLeve: { texto, botao } },
  comoFunciona: { capitulo, titulo: Linha[], etapas: [{ numero: '01', titulo, texto }], garantias: string[] },
  solucoes: { capitulo, titulo: Linha[], cards: [{ linha: 'Linha 1', nome: 'Site', texto, para, destaque?: true, selo?: 'Mais completo' }], nota, botao },
  porQue: { capitulo, titulo: Linha[], diferenciais: [{ titulo, texto }], tabela: { colunas: string[], linhas: [{ criterio, valores: string[] }] } },
  prova: { titulo: Linha[], demo: { titulo, texto, botao, mensagemWhatsApp }, fundador: { frase, cargo, cidade } },
  praQuem: { capitulo, titulo: Linha[], sim: { titulo, itens: string[] }, nao: { titulo, itens: string[] } },
  perguntas: { capitulo, titulo: Linha[], itens: [{ pergunta, resposta }] },
  contato: { capitulo, ancora: 'contato', titulo: Linha[], texto, campos: { nome: { rotulo, placeholder }, whatsapp: { rotulo, placeholder: '(34) 99999-9999' }, negocio: { rotulo } }, botao, nota, sucesso, mensagemWhatsApp, alternativa: { texto, link } },
  rodape: { links: [{ rotulo, ancora }], linhaLegal: '...', privacidade: 'Política de privacidade' },
} as const;
```

Regras de detalhe:
- Títulos (H1/H2): use `Linha[]`. Uma barra `/` na SPEC = nova linha. A parte entre `*asteriscos*` vira `{ texto, destaque }`: `'laranja'` quando a SPEC diz laranja; `'manuscrita'` para `medida` (seção 4) e `perguntar` (seção 9). Ex.: hero = `[[ 'Quem lidera, chega ', { texto: 'primeiro.', destaque: 'laranja' } ]]`. Pontuação fora do destaque fica fora (ex.: `'Feito sob '`, `{ texto: 'medida', destaque: 'manuscrita' }`, `'.'`).
- Mensagens de WhatsApp com variáveis: escreva como template com marcadores `{nome}`, `{negocio}`, `{whatsapp}`, exatamente como na SPEC.
- Linha legal do rodapé: use marcadores `{razaoSocial}`, `{cnpj}`, `{cidade}`, `{email}` (os valores reais vêm de outro arquivo).
- Tabela comparativa: copie as 5 linhas e as 4 colunas da SPEC (`''`, `ROV`, `Chatbot de menu`, `Contratar atendente`); mantenha `✓`, `✗`, `—` como texto.
- Pergunta 8 (dados dos clientes): coloque o comentário `// REVISAR COM O TONY` na linha anterior.
- Não inclua números de WhatsApp, CNPJ ou e-mail — eles ficam em `src/config/site.ts`.
- Nada de `export default`. Só `export type Trecho`, `export type Linha` e `export const copy`.
- Português do Brasil. Comentários curtos em português.

## Critério de pronto
- O arquivo compila em TypeScript estrito (sem `any`).
- Todo texto da SPEC (header, seções 1–10, rodapé, SEO) está presente, idêntico.
- Nenhum outro arquivo foi criado ou alterado.
