# RELATÓRIO — ROV (site, jurídico, Instagram)

Trabalho feito em 2026-10-24, das 02:35 às 08:00, por um orquestrador e agentes Claude Opus 5.5 (esforço xhigh), cada um na própria worktree. Detalhes da divisão em `PLANO.md`; estado detalhado de cada agente em `STATUS-site.md`, `STATUS-juridico.md` e `STATUS-midia.md`.

## O que foi feito

**Site** (Astro, estático, mobile-first, pronto para Vercel ou Cloudflare Pages)
- 16 páginas: Home, Sobre, Soluções (índice + Site, Agente de IA, Site + Agente), Agentes (índice + Agente de Atendimento no WhatsApp), Contato, Legal (índice + 5 políticas) e 404.
- Agentes gerados a partir de `content/agents.json`: para incluir um agente novo, basta acrescentar um item ao arquivo (o formato está no `README.md`).
- Dados da empresa, domínio e e-mail num lugar só: `rov.config.json`. Trocou ali, troca no site inteiro, inclusive nas políticas.
- Hero com vídeo em loop mudo (16:9 no desktop, 9:16 no celular), com poster, botão de pausa e economia de dados.
- SEO: título, descrição, canonical, Open Graph e Twitter por página, JSON-LD, sitemap, `robots.txt`, favicons e manifest.
- Sem preços, sem depoimentos ou clientes inventados. Contato só por WhatsApp, telefone e e-mail: o site não tem formulário nem cookies.

**Jurídico**
- No site (`content/legal/`): Política de Privacidade, Termos de Uso, Política de Cookies, Instruções de Exclusão de Dados (URL própria `/legal/exclusao-de-dados/`, para o app da Meta) e Política de Uso Aceitável dos agentes.
- Fora do site (`juridico/`): contrato-modelo de prestação de serviços, Anexo de Proteção de Dados (DPA), mapeamento de dados, ROPA, bases legais, nota sobre o encarregado, runbook de incidente, termo de confidencialidade para o diagnóstico, premissas, fontes oficiais consultadas e notas para o advogado.
- Todos marcados "RASCUNHO, revisar com advogado" (nos arquivos de `juridico/` e como comentário no código das páginas).

**Mídia e Instagram**
- Logo final (wordmark "ROV" em Fraunces, vetorizado, e símbolo do arco âmbar, a "porta acesa"), em SVG e PNG, versões para fundo claro e escuro, mais favicons.
- Vídeos do hero gerados no Higgsfield (Kling 4.0, 720p, 5 s), transformados em loops de 10 s: 687 KB (16:9) e 481 KB (9:16). Um segundo loop, para a página Sobre (cortina leve diante de uma janela acesa), com 642 KB.
- 11 imagens Open Graph tipográficas.
- `instagram/`: 5 sugestões de @, bio, foto de perfil, 5 capas de destaque, grade de 12 posts (4 carrosséis, 4 posts únicos, 4 Reels de 16,5 s com legenda queimada), prévia da grade, legendas com hashtags e calendário de 30 dias.
- Reels com motion design (versão recomendada para postar): `reel-motion.mp4` e `capa-motion.jpg` em cada pasta de Reel, de 16,8 a 19 s. Têm vinheta com o arco âmbar que acende e o "ROV" letra a letra, texto animado em chips grafite, transições em arco (porta que se abre) e cartão final com CTA de WhatsApp. São feitos em código, a partir dos clipes existentes, com o pipeline em `instagram/_studio/compose-reels-motion.mjs`. Revisados em 2 rodadas (`instagram/_studio/revisao-motion-*.md`). Os Reels originais (`reel.mp4`) continuam lá.

## Verificação (main integrado)
- `npm run build`: 16 páginas, 0 erros.
- `npm run check:links`: 699 links internos verificados, nenhum quebrado (com as fotos reais).
- Lighthouse mobile (Performance / Acessibilidade / Boas práticas / SEO): Home 98 / 100 / 100 / 100 e `/solucoes/agente-de-ia/` 100 / 100 / 100 / 100 (medido às 07:53, já com as fotos). Nas 15 páginas indexáveis, a Performance ficou entre 98 e 100 e as outras três notas em 100 (`verificacao/lighthouse-todas.md`). Relatórios em `verificacao/lighthouse/`.
- Contraste do texto sobre o vídeo medido em 35 tamanhos de tela: todos passam no nível AA (`verificacao/contraste-hero/`).
- `npm run check:overflow`: as 16 páginas em 320 e 375 px, com o menu aberto e fechado, sem rolagem lateral.
- `npm run check:a11y`: axe-core com o conjunto completo de regras (WCAG 2.0, 2.1 e 2.2 nos níveis A e AA, mais boas práticas) nas 16 páginas, em 375 e 1440 px e com o menu aberto. Resultado: 0 violações.
- `npm run check:teclado`: navegação só com teclado em 5 páginas, em 375 e 1440 px. Testa link para pular ao conteúdo, foco visível, ausência de armadilha de foco, menu (Esc) e botões de vídeo. Resultado: 0 falhas, depois de corrigido um bug de foco no menu móvel.
- Revisões independentes (agentes que não construíram nada), todas aplicadas:
  - `REVISAO.md`: 0 críticos, 5 altos, 6 médios, 12 baixos. Corrigidos na rodada 1.
  - `REVISAO-2.md`: 21 de 23 resolvidos (os 2 restantes dependem de você, ver abaixo), mais 1 médio e 8 baixos novos. Corrigidos na rodada 2.
  - `DESIGN-QA.md` (QA visual das 16 páginas em 375/768/1440 px): 23 itens, incluindo 1 grave (páginas jurídicas rolando para o lado no celular). Corrigidos na rodada 3.
  - `REVISAO-3.md`: nenhum crítico, alto ou médio; 3 baixos e 1 detalhe. Corrigidos na rodada 4.
  - `REVISAO-4.md` (loop da Sobre e controle de vídeo): 0 críticos ou altos, 1 médio, 3 baixos. Corrigidos na rodada 6.

## Como rodar
```bash
npm install
npm run dev
```
Build e verificação: `npm run build`, `npm run preview`, `npm run check:links`, `npm run lighthouse`.
Para o deploy: build `npm run build`, pasta de saída `dist/`.

## Créditos e limites
- Higgsfield: **37,5 de 60 créditos** (15 gerações de 2,5; saldo 598,76 → 561,26). Registro completo em `VIDEOS.md`. Nenhuma tela de cobrança foi tocada.
- Imagens do Codex: **11 de 45** (7 fotos das seções do site e 4 para posts do Instagram), todas com prompt em `ASSETS.md`. O Codex ficou bloqueado por limite de uso do ChatGPT das 02:58 às 07:36; as fotos foram geradas entre 07:37 e 07:51. Até lá o site usou ilustrações da marca feitas em código, e o Instagram usou layouts tipográficos.

## Pendências
- Avaliação dos vídeos pelo agy (pedida pela skill de vídeo): não saiu. Em 4 tentativas, o agy em modo somente leitura teve a leitura dos MP4 cancelada (registro em `verificacao/agy-hero.md`). No lugar dele, às 08:01, o GPT 6.1 Sol fez uma avaliação substituta a partir de quadros extraídos (`verificacao/avaliacao-gpt-videos.md`). Os três vídeos foram classificados como LOOP-SERENO, sem texto, marca d'água ou flicker, com notas de 4 e 5, exceto a composição do 9:16 para texto (2/5). Os Reels levaram notas de 3 a 5. Como ele viu quadros e não o movimento, ainda vale você assistir aos vídeos antes de publicar.
- Não escrevi as observações no `aprendizados.md` da skill de vídeo, porque ela fica fora desta pasta (regra "não mexa em pastas fora desta").
- Sem teste em celular real nem em leitor de tela (só emulação e testes automatizados). O `README.md` tem um roteiro manual para NVDA, TalkBack e VoiceOver.

## Melhorias sugeridas (reanálise das 08:00)
Em ordem de impacto, para uma próxima rodada:
1. ~~Hero no celular~~ **Feito às 08:35 (rodada 8):** o texto subiu para a parede escura do topo do vídeo 9:16. O contraste do título passou de 3,6:1 para 16,3:1, e o texto deixou de competir com a porta iluminada.
2. **Reels mais concretos** (a zona segura do Instagram, as quebras de linha e o vapor artificial do P11 já foram corrigidos às 08:10): mostrar uma conversa de WhatsApp montada em código, com o selo "exemplo ilustrativo", e o caminho site → WhatsApp → equipe. Hoje os Reels são mais atmosfera do que demonstração.
3. **Open Graph com foto:** as 11 imagens de compartilhamento são tipográficas. Agora que existem fotos, dá para compor versões com foto.
4. **Medição de visitas:** se um dia entrar analytics, antes é preciso um banner de consentimento e atualizar a Política de Cookies (hoje o site não tem cookies).
5. **Encarregado no config:** criar a chave `encarregado` em `rov.config.json` quando houver um nome, para as políticas exibirem esse contato.

## O que VOCÊ precisa fazer
1. Registrar o domínio `rov.ia.br` (Registro.br).
2. Criar o e-mail `contato@rov.ia.br` (e, se quiser, `privacidade@rov.ia.br`; para usá-lo, troque `emailPrivacidade` em `rov.config.json`).
3. Revisar com advogado todo o `juridico/` e as 5 políticas do site. A lista do que olhar primeiro está em `juridico/README.md`. Pontos que dependem de você:
   - nomear o encarregado (DPO), ou confirmar o "canal de privacidade";
   - confirmar ou adotar as cláusulas-padrão da ANPD (Res. 19/2024) com Anthropic, OpenAI e a hospedagem antes de publicar;
   - confirmar as sugestões entre colchetes no contrato (`juridico/PREMISSAS.md`).
4. Fazer o deploy (Vercel ou Cloudflare Pages) e apontar o domínio.
   Já existe uma versão de revisão no ar, pública a seu pedido: https://rov-ochre.vercel.app (projeto `rov` na Vercel, publicado a partir do `dist/`). Para a versão final, faça um novo deploy e aponte `rov.ia.br` para o projeto.
5. Criar o Instagram: escolher um @ de `instagram/arrobas.md` (a disponibilidade não foi verificada) e publicar seguindo `instagram/calendario-30-dias.md`.
6. Quando criar o app da Meta, usar `https://rov.ia.br/legal/exclusao-de-dados/` como URL de instruções de exclusão de dados.
