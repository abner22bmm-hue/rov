# PLANO — ROV (site, jurídico, Instagram)

Início: 2026-10-24 02:35. Meta de trabalho: até 08:00.
Aprovação: especificação do usuário ("siga o plano sem me perguntar nada") + /goal de 02:35 ("comece e não pare"). Vale para todo este plano.
Orquestrador: Claude Opus 5.5 (sessão principal). Método: skill `dispatch` (onda 0 de contratos, worktrees isoladas, revisão independente, integração por ordem).

## Divisão e propriedade

| Agente | Modelo | Escreve somente em | Depende de |
|---|---|---|---|
| Orquestrador (onda 0, integração) | Opus 5.5 | `rov.config.json`, `.gitignore`, `PLANO.md`, `RELATORIO.md`, merges | — |
| SITE | Opus 5.5, xhigh | tudo fora das pastas abaixo; inclui `content/agents.json`, `src/`, `package.json`, `astro.config.mjs`, `public/` exceto `public/media/`, `STATUS-site.md`, `HANDOFF-site.md` | contratos da onda 0 |
| JURÍDICO | Opus 5.5, xhigh | `content/legal/`, `juridico/`, `STATUS-juridico.md`, `HANDOFF-juridico.md` | contratos da onda 0 |
| MÍDIA | Opus 5.5, xhigh | `public/media/`, `instagram/`, `midia-originais/`, `ASSETS.md`, `VIDEOS.md`, `plano-videos.md`, `STATUS-midia.md`, `HANDOFF-midia.md`. Único que usa o Chrome. | contratos da onda 0 |
| REVISOR | Opus 5.5, xhigh | nada (só leitura; devolve achados) | integração das 3 frentes |

`midia-originais/` (fontes brutas fora do deploy) e `plano-videos.md` foram somados à MÍDIA por exigência da skill de vídeo; não colidem com ninguém.
Os 3 agentes rodam em paralelo, cada um na própria worktree, a partir do commit base da onda 0. Ferramentas de edição da mídia (Remotion etc.) ficam em `instagram/_studio/` com `package.json` próprio, para não tocar o do site.

## Ordem

1. Onda 0 (orquestrador): git, `rov.config.json`, stubs `content/legal/*.md`, logo provisório em `public/media/brand/`, contratos abaixo. Commit base.
2. Onda 1 (paralela): SITE, JURÍDICO, MÍDIA.
3. Integração: merge JURÍDICO → MÍDIA → SITE (o site é o que mais depende dos outros). Checagem de propriedade por `git diff --name-only`. Commit por etapa.
4. Verificação: `npm run build`, verificador de links, Lighthouse mobile (Home + 1 solução).
5. Revisor independente (não construiu nada) → correções → nova verificação.
6. `RELATORIO.md`. Depois, até 08:00: rodadas de melhoria.

Handoff: agente perto de 70% de contexto escreve `HANDOFF-<agente>.md`, commita e encerra; despacho um novo agente na mesma worktree/branch, que continua do handoff. Cada agente me devolve no máximo 15 linhas e mantém detalhe em `STATUS-<agente>.md`.
Reserva: se os limites do Claude acabarem, agentes GPT 6.1 Sol (high) via Codex.

## Contratos congelados (onda 0)

**Config:** `rov.config.json` na raiz é a única fonte de razão social, CNPJ, endereço, telefone (34) 99997-3777, WhatsApp, domínio e e-mail. O site importa dele.

**Textos jurídicos do site:** `content/legal/<slug>.md`, slugs fixos: `politica-de-privacidade`, `termos-de-uso`, `politica-de-cookies`, `exclusao-de-dados`, `uso-aceitavel`. Frontmatter: `title`, `description`, `updated` (AAAA-MM-DD), `order`. Primeira linha do corpo: `<!-- RASCUNHO, revisar com advogado -->`. Dados da empresa como tokens `{{chave}}` com as chaves de `rov.config.json` (ex.: `{{email}}`, `{{siteUrl}}`, `{{razaoSocial}}`); o site substitui na renderização. Rotas: `/legal/<slug>/`.

**Rotas do site:** `/`, `/sobre/`, `/solucoes/`, `/solucoes/site/`, `/solucoes/agente-de-ia/`, `/solucoes/site-e-agente/`, `/agentes/`, `/agentes/<slug>/` (de `content/agents.json`), `/contato/`, `/legal/` e as 5 políticas, 404.

**Mídia (caminhos que o site usa; ausência de arquivo não pode quebrar a página):**
- Marca: `public/media/brand/rov-symbol.svg`, `rov-logo-on-light.svg`, `rov-logo-on-dark.svg`, PNGs equivalentes (`rov-logo-on-light.png`, `rov-logo-on-dark.png`, `rov-symbol-512.png`), `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`.
- Hero: `public/media/video/hero-16x9.mp4` (1280x720, H.264, mudo, até 4 MB), `hero-9x16.mp4` (720x1280, até 4 MB), posters `hero-16x9-poster.webp` e `hero-9x16-poster.webp` (mesmas dimensões).
- Imagens de seção, 16:10, cada uma em `-800.webp` (800x500) e `-1600.webp` (1600x1000) em `public/media/img/`: `problema`, `sobre`, `solucao-site`, `solucao-agente`, `solucao-site-e-agente`, `agente-atendimento-whatsapp`, `contato`.
- Open Graph 1200x630 em `public/media/og/`: `default.jpg`, `home.jpg`, `sobre.jpg`, `solucoes.jpg`, `solucao-site.jpg`, `solucao-agente.jpg`, `solucao-site-e-agente.jpg`, `agentes.jpg`, `agente-atendimento-whatsapp.jpg`, `contato.jpg`, `legal.jpg`.

**Marca:** âmbar `#D9952B`, grafite `#17140F`, off-white `#F6F1E7`, âmbar escuro `#8F5A12` (texto/link sobre claro; contraste 5,1:1 sobre off-white). Âmbar nunca como texto sobre claro. Sem degradê, metálico, neon. Fontes: Fraunces (títulos) e Instrument Sans (texto), ambas OFL, auto-hospedadas. Conceito "luz acesa". Regime de loop: SERENO (marca "premium, calmo").

**Contato:** sem backend e sem contas. CTA = WhatsApp com mensagem pronta (`wa.me`), "agendar diagnóstico" também via WhatsApp; e-mail por `mailto`. Site sem analytics e sem cookies não essenciais no lançamento.

## Riscos

| Risco | Mitigação |
|---|---|
| Subagente sem acesso ao Claude in Chrome | MÍDIA reporta; vídeo passa a ser feito pela sessão principal, mesmo teto |
| Kling 4.0 ausente no Higgsfield | usar o Kling mais novo da tela e registrar em VIDEOS.md |
| Teto de 60 créditos | ler custo antes de cada geração; parar se estourar; hero primeiro |
| Gerador de imagem do Codex falhar | OCORREU 02:58: limite de uso do ChatGPT até 07:36. Prompts ficam pendentes em ASSETS.md com script pronto; orquestrador roda às 07:36. Vídeo do hero via text-to-video; OG, capas e carrosséis tipográficos em código. Agentes GPT também indisponíveis até lá |
| Lighthouse < 90 por causa do vídeo | poster como LCP, vídeo com `preload="none"` carregado após o load, variantes por viewport |
| Agente estoura contexto | HANDOFF a 70% e novo agente |
| Repositório LeXML-mcp não encontrado no GitHub | usar fontes oficiais direto; registrar em PREMISSAS |
| Conflito de merge | propriedade disjunta por pasta; verifico diff antes do merge |

## Status

- [x] Onda 0 (base ba4085f)
- [x] 3 agentes despachados 02:53-02:56 (worktrees em .worktrees/, branches agente/site, agente/juridico, agente/midia)
- [x] SITE (ef12150, integrado em 96803af às 04:01; build ok, 16 páginas, 0 links quebrados)
- [x] JURÍDICO (f3f2ccb, integrado em a9d9791 às 03:3x; 5 políticas + 10 docs em juridico/)
- [x] MÍDIA (2c6b18f, integrado em c90ad14 às 04:43; 37,5/60 créditos (após o loop da Sobre); 0/45 imagens — Codex bloqueado até 07:36; avaliação agy pendente)
- [ ] Integração
- [x] Verificação no main (0876be7): build ok, 660 links ok, overflow 0, Lighthouse mobile home 98/100/100/100 e agente 100/100/100/100
- [x] Revisão 1 + rodada de correções 1 integradas (b36ff28). Revisão 2 (REVISAO-2.md): 21/23 resolvidos, 2 parciais dependem do dono. Rodada 2 despachada 05:0x (D10-D12 em fix-round2.md). Antes: (REVISAO.md, dcccc13: 0 críticos, 5 altos, 6 médios, 12 baixos). Rodada de correções 1 despachada (site + jurídico) com decisões D1-D9 em .dispatch/rov-01/briefs/fix-round1.md
- [x] Fotos Codex 07:37-07:51 (11/45), integradas em dab04d2; verificação final 07:53: build ok, 699 links ok, overflow 0, Lighthouse home 98 e agente 100.
- [x] Rodadas extras: 2 (revisão 2), 3 (QA visual), 4 (revisão 3), 5 (loop da Sobre), 6 (revisão 4).
- [x] Pós-08:00 (reanálise): avaliação substituta dos vídeos pelo GPT 6.1 Sol; mídia rodada 5 (Reels); site rodada 7 (axe-core 0 violações e teclado 0 falhas, com um bug de foco corrigido) e rodada 8 (texto do hero no celular). Main final d789606 + evidências.
- [x] RELATORIO.md

## Contexto dos agentes e uso de GPT (registro 08:0x)

- Nenhum agente chegou perto de 70% de contexto: nenhum `HANDOFF-*.md` foi necessário. A estratégia foi usar agentes curtos, um por rodada (19 despachos), cada um com brief em arquivo e resposta de no máximo 15 linhas.
- Tokens processados por agente (soma da execução, não pico de contexto): SITE 346k (167 ferramentas), JURÍDICO 344k, MÍDIA 372k (210 ferramentas, a mais pesada por causa do Chrome), revisor 1 318k, revisor 2 306k, QA visual 286k, revisor 3 255k; rodadas de correção entre 100k e 265k; revisor 4 141k.
- GPT 6.1 Sol: os limites do Claude não chegaram a apertar, então nenhum agente de construção precisou ir para GPT. O ChatGPT/Codex esteve bloqueado por limite de uso das 02:58 às 07:36. Depois da liberação, o Codex gerou as 11 fotos, e o GPT 6.1 Sol (esforço high, somente leitura) foi despachado às 08:01 como avaliador substituto dos vídeos, porque o agy não conseguiu abrir os MP4.
