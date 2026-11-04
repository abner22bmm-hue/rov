# ROV — site institucional

Site estático em [Astro](https://astro.build) 7, em português do Brasil, pronto para Vercel ou Cloudflare Pages (a saída é a pasta `dist/`).

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (Node 22.23 ou mais novo). |
| `npm run dev` | Servidor de desenvolvimento em `http://localhost:4321`. |
| `npm run build` | Gera o site estático em `dist/`. |
| `npm run preview` | Serve `dist/` em `http://localhost:4321`. |
| `npm run check:links` | Varre `dist/` e falha se houver link interno quebrado (href, src, srcset, poster, `data-src`, âncoras `#id`, og:image, canonical, robots, sitemap, manifesto). Rode depois do build. |
| `npm run check:overflow` | Abre cada página de `dist/` em Chrome headless (perfil temporário, apagado ao fim; nunca o perfil do usuário) a 320 e 375 px, com e sem o menu do celular aberto, e falha se `scrollWidth > clientWidth` (rolagem horizontal). Mostra os elementos que passam da borda. Sem dependências (servidor estático próprio + DevTools Protocol). Aceita `-- --larguras 320,375,768`. Rode depois do build. |
| `npm run check:a11y` | Roda o axe-core (devDependency; o mesmo motor de regras do Lighthouse e das extensões axe) em todas as páginas de `dist/`, em Chrome headless com perfil temporário, a 375x812 (menu fechado e aberto) e 1440x900, com os conjuntos wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa e best-practice. Falha em qualquer violação; lista sem falhar o que o axe manda revisar à mão (contraste de texto sobre vídeo ou foto). Relatório em `verificacao/a11y/axe.json`. Rode depois do build. |
| `npm run check:teclado` | Teste só de teclado (teclas reais pelo DevTools) em `/`, `/sobre/`, `/solucoes/agente-de-ia/`, `/contato/` e `/legal/politica-de-privacidade/`, a 1440 e 375 px: link de pular primeiro e funcionando, foco sempre visível e não coberto, sem armadilha de foco, todo elemento interativo alcançado, menu do celular (Enter/Espaço abrem, Esc fecha e devolve o foco) e botões de vídeo com Enter e Espaço. Ordem de Tab em `verificacao/a11y/teclado.md`. Rode depois do build. |
| `npm run lighthouse` | Opcional. Lighthouse mobile em Chrome headless com perfil temporário, sobre `/` e `/solucoes/agente-de-ia/`. Precisa do `preview` rodando. Relatórios em `verificacao/lighthouse/`. Aceita `-- --base <url> --pasta <subpasta> /caminho/`. |

No Git Bash do Windows, use `MSYS_NO_PATHCONV=1` antes de passar caminhos como `/` ao script do Lighthouse.

## De onde vem cada coisa

| Conteúdo | Arquivo | Quem edita |
|---|---|---|
| Razão social, CNPJ, endereço, telefone, WhatsApp, e-mail, domínio | `rov.config.json` | Único lugar. O site lê tudo daqui (rodapé, contato, JSON-LD, links `wa.me`). |
| Políticas e termos | `content/legal/<slug>.md` | Frente jurídica. |
| Portfólio de agentes | `content/agents.json` | O dono, sem mexer no código. |
| Imagens, vídeos, logo, ícones, Open Graph | `public/media/` | Frente de mídia. |
| Páginas e componentes | `src/` | Desenvolvimento. |

### Mídia ausente não quebra nada

`src/lib/media.ts` confere no build se cada arquivo existe em `public/`. Se faltar:

- foto de seção: entra uma ilustração chapada da marca (o arco aceso), sem `<img>` quebrada. Se o arquivo existir, ele é usado, seja qual for o tamanho: enquanto a foto não chega, o caminho fica vazio (não publique imagens provisórias nos caminhos do contrato);
- poster/vídeo do hero: o hero fica grafite com o arco aceso, sem vídeo nem botão de pausa;
- imagem Open Graph: usa `/media/og/default.jpg`; se também faltar, a tag é omitida;
- favicon: usa `/media/brand/rov-symbol.svg`; o manifesto só lista ícones que existem;
- logo: a proporção é lida do `viewBox` do SVG, então um logo novo com outro formato não distorce.

Depois de colocar mídia nova, rode `npm run build` de novo.

Caminhos esperados (contrato com a frente de mídia):

- Marca: `/media/brand/rov-symbol.svg`, `rov-logo-on-light.svg`, `rov-logo-on-dark.svg`, `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` (e PNGs do logo, usados no JSON-LD).
- Hero: `/media/video/hero-16x9.mp4` (1280x720), `hero-9x16.mp4` (720x1280) e os posters `hero-16x9-poster.webp`, `hero-9x16-poster.webp`, nas mesmas dimensões.
- Seções 16:10: `/media/img/<nome>-800.webp` e `-1600.webp` para `problema`, `sobre`, `solucao-site`, `solucao-agente`, `solucao-site-e-agente`, `agente-atendimento-whatsapp`, `contato`. São tratadas como fotos de ambiente (decorativas, `alt=""`); se uma imagem passar a carregar informação, passe `alt` ao componente `Figura`.
- Open Graph 1200x630: `/media/og/{default,home,sobre,solucoes,solucao-site,solucao-agente,solucao-site-e-agente,agentes,agente-atendimento-whatsapp,contato,legal}.jpg`.

### Hero em vídeo (skill site-com-video, regime LOOP SERENO)

- `src/scripts/video-loop.js` é cópia literal do motor `motor/video-loop.js` da skill. Não edite a cópia; para atualizar, copie de novo.
- `src/scripts/hero.ts` integra o motor: a fonte do vídeo só é anexada depois do `load` e de um momento ocioso; o motor escolhe uma variante por tela (16:9 a partir de 1024 px, 9:16 abaixo), toca mudo, em loop, só com o hero visível, pausa com a aba oculta e respeita economia de dados (pede um toque antes de baixar).
- O poster é o elemento de carregamento prioritário (eager, `fetchpriority="high"`, preload por media query, largura e altura explícitas). Para manter o Lighthouse mobile acima de 90, mantenha o poster 9:16 abaixo de ~130 KB e cada vídeo abaixo de 4 MB.
- Botão "Pausar vídeo" (WCAG 2.2.2). Nada é gravado no navegador: o site não usa cookies nem armazenamento local, como dizem as políticas.

## Agentes: esquema de `content/agents.json`

```json
{
  "agentes": [
    {
      "slug": "atendimento-whatsapp",
      "ordem": 1,
      "nome": "Agente de atendimento no WhatsApp",
      "canal": "WhatsApp",
      "resumo": "Uma ou duas frases. Aparece na lista e como descrição da página.",
      "seo": { "title": "Título da aba", "description": "Descrição para buscadores" },
      "introducao": ["Parágrafo 1", "Parágrafo 2"],
      "capacidades": [{ "titulo": "Responde 24 horas", "texto": "Explicação curta." }],
      "imagem": "agente-atendimento-whatsapp",
      "ogImage": "/media/og/agente-atendimento-whatsapp.jpg",
      "solucao": "/solucoes/agente-de-ia/",
      "mensagemWhatsapp": "Mensagem pronta do botão de WhatsApp.",
      "demo": {
        "titulo": "Título da seção de demonstração",
        "contexto": "Uma linha de contexto.",
        "mensagens": [
          { "de": "cliente", "hora": "22:41", "texto": "..." },
          { "de": "agente", "hora": "22:41", "texto": "..." }
        ],
        "relatorio": "Opcional: o que o dono recebe depois."
      }
    }
  ]
}
```

| Campo | Obrigatório | Observação |
|---|---|---|
| `slug` | sim | Minúsculas, números e hífens. Vira `/agentes/<slug>/`. Não pode repetir. |
| `nome`, `resumo` | sim | |
| `capacidades` | sim | Pelo menos um item `{ titulo, texto }`. Os 4 primeiros aparecem na lista. |
| `ordem` | não | Ordem na lista (menor primeiro). |
| `canal`, `introducao`, `seo` | não | Sem `seo`, usa `nome` e `resumo`. |
| `imagem` | não | Nome-base em `/media/img/<imagem>-800.webp` e `-1600.webp`. Sem arquivo, entra a ilustração. |
| `ogImage` | não | Caminho do JPG 1200x630. Sem arquivo, usa `/media/og/default.jpg`. |
| `solucao` | não | Página de implantação. Padrão: `/solucoes/agente-de-ia/`. |
| `mensagemWhatsapp` | não | Padrão: mensagem geral. |
| `demo` | não | Conversa de exemplo. Sempre exibida com o selo "Exemplo ilustrativo". `de` aceita `cliente`, `agente` ou `equipe`. |

O build para com uma mensagem clara se faltar campo obrigatório ou se o slug for inválido. Não cadastre agentes que não existem nem depoimentos, clientes ou números inventados.

## Documentos legais

- Um arquivo por página em `content/legal/<slug>.md`, slugs fixos: `politica-de-privacidade`, `termos-de-uso`, `politica-de-cookies`, `exclusao-de-dados`, `uso-aceitavel`.
- Frontmatter: `title`, `description`, `updated` (AAAA-MM-DD), `order`.
- Tokens `{{chave}}` (qualquer chave de primeiro nível de `rov.config.json`, como `{{email}}`, `{{razaoSocial}}`, `{{siteUrl}}`) são trocados no corpo e no frontmatter. Token desconhecido para o build com erro, para não publicar `{{...}}` na página. No corpo, o valor entra escapado (HTML e sintaxe de markdown viram texto); no frontmatter, o Astro escapa ao imprimir.
- Comentários HTML (`<!-- ... -->`) do markdown nunca chegam à página publicada: notas internas ficam em `juridico/`. O template emite só `<!-- RASCUNHO, revisar com advogado -->` em todas as páginas legais. Remova em `src/pages/legal/` depois da revisão jurídica.
- Tabelas ficam dentro de uma região rolável que recebe foco pelo teclado (`<div class="tabela" role="region" tabindex="0">`).
- O título da página (h1) vem do frontmatter. Um `#` logo no início do markdown (o título repetido) é descartado; se houver outro `#` no meio do texto, todos os níveis descem um. Os `##` e `###` ganham âncoras (`## 1. Quem somos` vira `#1-quem-somos`) e os `##` formam o sumário "Nesta página" quando houver mais de dois.

## Acessibilidade: roteiro manual (celular e leitor de tela reais)

Os testes automáticos (`check:a11y`, `check:teclado`) não substituem um aparelho de verdade. Antes de publicar, e depois de mudanças grandes, faça este roteiro com o site publicado ou no `npm run preview` (no celular, pela rede local). Leitores: **NVDA** no Windows (grátis; Insert+Espaço alterna navegação e foco; H pula títulos; D pula regiões; T pula tabelas; Tab segue os links), **TalkBack** no Android (deslize para a direita/esquerda para andar; toque duplo ativa) e **VoiceOver** no iPhone (Ajustes > Acessibilidade; mesmos gestos; o rotor com dois dedos escolhe títulos, links ou tabelas). Anote página, aparelho e o que ouviu quando algo falhar.

**Hero (página inicial)**
- [ ] A primeira coisa anunciada (ou o primeiro Tab no computador) é "Pular para o conteúdo", e ativá-lo leva direto ao título da página.
- [ ] O título é lido como "título nível 1" e o texto do hero é lido inteiro; o vídeo não é anunciado (é decorativo) e nada é lido duas vezes.
- [ ] No celular, o texto do hero continua legível sobre o vídeo em sol forte (brilho no máximo, ao ar livre).
- [ ] Com "Reduzir movimento" ligado (iPhone: Acessibilidade > Movimento; Android: Remover animações) e com economia de dados ligada, a página carrega sem travar e o botão do vídeo aparece.

**Menu do celular**
- [ ] O botão é lido como "Menu, botão, recolhido"; ao tocar, passa a "Fechar, botão, expandido" e os 5 itens (Soluções, Agentes, Sobre, Contato, Conversar no WhatsApp) são lidos em sequência.
- [ ] Com teclado (Bluetooth no celular ou no computador estreito): Esc fecha o menu e o foco volta ao botão; Tab depois do último item fecha o menu e segue para o conteúdo, sem ficar escondido atrás do painel.
- [ ] Cada item tem área de toque confortável (não acerta o vizinho por engano) e a página atual é anunciada como "página atual".

**Botões de vídeo (página inicial e Sobre)**
- [ ] O botão é lido como "Pausar vídeo, botão"; ao ativar, o vídeo para e o botão passa a "Reproduzir vídeo"; ao ativar de novo, volta a tocar. O foco não some depois do toque.
- [ ] No computador, Enter e Espaço fazem o mesmo; o contorno de foco âmbar fica visível sobre o vídeo.
- [ ] Com economia de dados (ou modo de pouca energia no iPhone), aparece "Reproduzir vídeo" e um único toque inicia o vídeo.

**Links de WhatsApp**
- [ ] Cada botão é lido com o texto completo ("Conversar no WhatsApp", "Agendar diagnóstico" etc.), não só "link".
- [ ] No celular, o toque abre o app do WhatsApp com a mensagem já escrita e o número (34) 99997-3777; no computador, abre o WhatsApp Web ou o app.
- [ ] O telefone em Contato e no rodapé abre o discador, e o e-mail abre o app de e-mail.

**Tabelas das páginas legais (ex.: Política de Privacidade)**
- [ ] O leitor anuncia a região da tabela com o nome da seção e a tabela com o número de linhas e colunas.
- [ ] Andando célula a célula (NVDA: Ctrl+Alt+setas; VoiceOver: rotor em "Tabelas"), o cabeçalho da coluna é lido junto com cada célula.
- [ ] No celular, a tabela rola de lado dentro da própria caixa, sem empurrar a página; no computador, Tab foca a caixa e as setas a rolam.

## Contato sem backend

Todos os botões usam `wa.me` com mensagem pronta (`src/lib/site.ts`). Em `/contato/`, atalhos por assunto abrem o WhatsApp com a mensagem já escrita. Não há formulário, backend, analytics, cookies nem armazenamento local, de acordo com as políticas em `content/legal/`.

## Deploy

- **Cloudflare Pages**: comando `npm run build`, pasta `dist`. O arquivo `public/_headers` já define cache longo para `/_astro/*` e cabeçalhos de segurança.
- **Vercel**: framework Astro, saída `dist`. Para o mesmo cache, crie `vercel.json` com `headers` equivalentes aos de `public/_headers`.
- O domínio vem de `siteUrl` em `rov.config.json` (canonical, sitemap, Open Graph, robots).
