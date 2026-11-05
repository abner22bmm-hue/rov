# Melhorias sugeridas pela banca (MÉDIO e BAIXO — não corrigidas nesta banca)

Origem entre parênteses. IDs M (médio) e L (baixo), por rodada.

## Rodada 1

### MÉDIO
- **M1** · Corrida na inicialização: mudar para movimento reduzido enquanto o manifest carrega deixa o motor ligar e
  o L0 tocar (`src/scripts/engine/motor.ts:74`). Revalidar a preferência depois do `await` e cancelar a montagem.
  (programador sênior, rebaixado de ALTO pelo chefe: janela de ~100 ms, sem perda de conteúdo.)
- **M2** · `destruir()` não remove o listener da mudança de preferência; ~15,6 MiB de canvases ficam vivos
  (`motor.ts:76`). Remover o listener e liberar buffers. (programador sênior)
- **M3** · `as Manifest` sem validação: manifest incompleto gera exceções depois de montar, sem fallback estático
  (`src/scripts/engine/manifest.ts:13`). Validar e cair no placeholder. (programador sênior)
- **M4** · Mídia e cache presos à largura inicial: redimensionar de 1440 para 390 continua pedindo quadros desktop
  (`motor.ts:93`). Migrar ao cruzar o breakpoint. (programador sênior)
- **M5** · Pico de 25,3 ms num desenho da transição (p95 8,3 ms na transição vs 2 ms no filme, headless)
  (`motor.ts:220`, `desintegrar.ts`). Reduzir passes de tela inteira; medir em hardware real. (programador sênior;
  o orquestrador também mediu mais quadros > 33 ms na transição no celular com CPU 4×.)
- **M6** · CSP permissiva: `script-src 'unsafe-inline'` e `connect-src https:` (`vercel.json:33`). Usar hashes
  para os scripts inline e restringir `connect-src` à origem + host do webhook. (hacker)
- **M7** · Recarregar em `#solucoes` depois de rolar desloca 5260 px (vai parar em "Por que a ROV"). Restaurar a
  posição depois de as cenas definirem a altura. (usuário confuso)
- **M8** · Girar o celular em Contato tira o formulário da tela (vai ao rodapé ou a uma transição). Preservar a
  seção/posição relativa no recálculo. (usuário confuso)
- **M9** · Política de privacidade: 8 links para 6 âncoras inexistentes (títulos sem `id`)
  (`src/lib/legal.ts:21`, `/privacidade/`). Gerar IDs nos títulos. (testador — derruba `qa/tests/run.mjs`)
- **M10** · Histórico e hash: o header substitui o histórico e os capítulos deixam a URL desatualizada; "voltar"
  pula seções (`src/components/ui/Header.astro:134`, `src/scripts/effects/chapter-nav.ts:33`). (usuário confuso)
- **M11** · Contraste dos links do header durante a transição/no topo: "Perguntas" 2,29:1–3,78:1 (15 px)
  (`Header.astro:206`). Fundo/realce que mantenha 4,5:1 desde o início. (testador, usuário mais velho)
- **M12** · "Agendar diagnóstico" cai para 16 px em 720×450 (zoom 200%) com 3,40:1 (branco sobre `#FF6A00`)
  (`Hero.astro:178`). Manter o tamanho maior (texto grande, 3:1) ou escurecer o laranja do botão. (usuário mais velho)
- **M13** · Links do menu de capítulos com 26×24 px e nomes só no hover/foco (`ChapterNav.astro:28`). Ampliar a
  área de toque/clique para 44×44. (usuário mais velho)
- **M14** · Vídeo de fundo em loop sem controle de pausa no próprio site (WCAG 2.2.2 pede um meio de pausar
  movimento automático > 5 s). Oferecer um botão "pausar animações". (usuário mais velho)
- **M15** · LCP mobile 3,32 s (meta de MOTION.md: < 2,5 s); elemento LCP `.rov-camadas__texto`; 4,1 s de main
  thread, reflows forçados. (testador)

- **M16** · (introduzido pela correção B1, apontado pelo revisor) O véu escuro atrás do texto do hero tem borda direita
  visível (x≈770 px em 1440; x≈365 px em 390), corta a andorinha e encosta na base do "R" do ROV em 1280×720; a
  tarja do "primeiro." virou navy (a marca usa tarja clara). Conflito para o Tony decidir: contraste AA (regra fixa
  do CLAUDE.md) × pedido anterior "hero sem véu e sem sombra". Opções: esfumar a borda direita e começar o véu abaixo
  do ROV; ou tirar o véu e manter só a tarja e o botão com fundo. (revisor r1)
- **M17** · Botão principal "Agendar diagnóstico" mede 3,40:1 (branco sobre `#FF6A00`, ~16 px semibold) em todas as
  telas — preexistente (ver M12). Escurecer o laranja do botão (ex. `#C95200`) ou texto ≥ 18,66 px negrito. (revisor r1)

### BAIXO
- **L1** · Truncar o nome no limite pode partir um emoji e gerar `URI malformed` (WhatsApp não abre; só via
  DevTools) (`src/scripts/effects/formulario.ts:16`, `src/config/site.ts:58`). (hacker)
- **L2** · Menu mobile fecha mas continua anunciado como "Fechar menu" (`Header.astro:124`). (usuário confuso)
- **L3** · Letras pequenas: indicador de rolagem 11 px, hora da conversa 12 px, etapas compactadas 15,2 px no
  desktop. (usuário mais velho)
- **L5** · `decodeURIComponent` sem `try/catch` em `pousarNaAncora` (`src/scripts/effects/cenas.ts:278`): hash
  malformado gera `URIError` no console (página segue funcionando). (revisor r1)
- **L6** · `/#prova` direto pousa no fim da cena de `#por-que`, com a prova fora da tela (preexistente; não está no
  menu). (revisor r1)
- **L7** · `location.hash='#inicio'` com a página rolada não volta ao topo (o clique no header funciona;
  preexistente). (revisor r1)
- **L4** · O chunk do formulário carrega todo o `copy.ts` (12 de 17 KB) (`formulario.ts:2`). Exportar só o
  necessário. (programador sênior)

## Rodada 2

### MÉDIO
- **M18** · Clique duplo/triplo no envio do formulário abre o WhatsApp, limpa os campos e então mostra 3 erros de
  preenchimento (impressão de falha) (`src/scripts/effects/formulario.ts:229`). Manter a trava contra reenvio e o
  estado de sucesso até nova edição. (usuário confuso)
- **M19** · Celular com CSS `zoom: 2`: botão do menu fica fora da tela (x≈399–442, documento 458 px). Em 720×450
  passa; específico da simulação por CSS. (usuário mais velho)

### BAIXO
- **L8** · Link "Política de privacidade" no formulário com alvo de ~179×21 px (pedido 44 px de altura).
  (usuário mais velho)


### Revisão da rodada 2 (preexistentes, idênticos antes do B4)
- **M20** · `/#modulos` em 1440 px pousa com a seção 1440 px abaixo do topo (vê-se o fim de "A ROV responde"); em
  390/768 está certo. Nenhum link do site aponta para `#modulos` (`src/scripts/engine/motor.ts`, `irPara`, painel
  dentro de `.fixa__secao`). Pousar no ponto do percurso em que o painel está inteiro, ou não expor a âncora. (revisor r2)
- **L9** · Mudar só a altura da janela no celular (390×844 → 390×700) depois de `/#solucoes`, ou girar para paisagem,
  deixa o título fora da tela (`src/scripts/effects/cenas.ts`, `aoRedimensionar`/`repousar`). Sem laço nem puxão.
  Refazer o pouso também quando só a altura muda, ou reancorar pelo id da seção. (revisor r2)

## Rodada 3 (testadores Gemini 3.8 Flash; achados do programador sênior, não verificados um a um)

### MÉDIO
- **M21** · Corrida entre `pararEfeitos()` e `iniciarEfeitos()`: `emAndamento` fica preso a uma geração antiga se a
  parada chega durante um import dinâmico (`src/scripts/effects/index.ts:51-78`). Zerar `emAndamento` na parada ou
  amarrá-lo à geração. (programador sênior)
- **M22** · Na chegada da transição, `currentTime = 0` é reaplicado a cada quadro sem checar `seeking`
  (`src/scripts/engine/motor.ts:407-415`). Proteger com `!v.seeking`. (programador sênior)
- **M23** · `cenas.ts` `destroy()` desmonta percursos sem emitir `rov:cenas-desmontar`; efeitos dependentes
  (`swallow-sketch.ts`, `entradas.ts`) podem ficar com alvos velhos (`src/scripts/effects/cenas.ts:306-322`).
  (programador sênior)
- Reforço do **M2**: `Pintor` e `Desintegrador` não têm `destruir()`; os canvases auxiliares continuam vivos depois de
  `motor.destruir()` (`motor.ts:770-795`, `desintegrar.ts:8-24`). (programador sênior)

### BAIXO
- **L10** · A estrela da constelação acende para telefones que o formulário recusa (`constellation-form.ts:75` ×
  `formulario.ts:50-55`). Compartilhar `telefoneValido`. (programador sênior)
- **L11** · `document.querySelector(href)` sem `try/catch` no clique do header (`Header.astro:121`). (programador sênior)
- **L12** · Asserções `as` sem checagem (`src/lib/filme.ts:11`, `formulario.ts:165`); próximo do M3. (programador sênior)
- **L13** · `motor.ts` com 831 linhas acumulando Lenis, ticker, mídia, cues, navegação e pintura. (programador sênior)
- **L14** · Breakpoint `820`/`819px` repetido em vários arquivos em vez de `motion.mobileBreakpoint`. (programador sênior)
