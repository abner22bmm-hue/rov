A qualidade do código em `src/` apresenta excelente maturidade técnica, com tipagem estática 100% limpa no `astro check`, zero erros ou avisos de console na rolagem completa da página e 36/36 testes de regressão (B1–B4) aprovados. Não foram identificados defeitos impeditivos nem bloqueadores de produção (GRAVE ou ALTO). As oportunidades de melhoria concentram-se no gerenciamento de ciclo de vida/desalocação de memória gráfica, prevenção de concorrência na reativação de efeitos e refinamento na modularização de arquivos extensos.

**Contagem por severidade:**
- GRAVE: 0
- ALTO: 0
- MÉDIO: 4
- BAIXO: 5

---

### Problemas encontrados

MÉDIO | src/scripts/effects/index.ts:51-78 | Condição de corrida entre `pararEfeitos()` e `iniciarEfeitos()` impede a reativação de efeitos em recarregamentos rápidos.
- *O que acontece:* `iniciarEfeitos()` armazena a Promise de montagem em `emAndamento ??= montar(++geracao)...`. Se `pararEfeitos()` for invocado enquanto `montar()` ainda aguarda a resolução de algum import dinâmico, a variável `geracao` é incrementada e `montar()` aborta seu loop. No entanto, a variável `emAndamento` permanece retendo a Promise abortada até o microtask do `.finally()`. Caso `iniciarEfeitos()` seja chamado nesse intervalo, ele reutiliza a Promise cancelada anterior e encerra sem montar a nova geração de efeitos, deixando a página desprovida de animações e interações.
- *Como reproduzir:* Inspecionar o código de `src/scripts/effects/index.ts:51-78`. Simular via console ou script chamadas subsequentes rápidas `pararEfeitos(); iniciarEfeitos();` durante a latência de importação dos módulos de efeitos.
- *Correção sugerida:* Em `pararEfeitos()`, resetar explicitamente `emAndamento = null;` e cancelar a cadeia pendente, ou atrelar `emAndamento` à geração atual (`emAndamentoPorGeracao.get(geracao)`).

MÉDIO | src/scripts/engine/motor.ts:407-415 | Disparo contínuo e redundante de `currentTime = 0` no elemento de vídeo a cada quadro de animação durante a chegada da transição.
- *O que acontece:* Na função `gerirLoopsRolagem`, durante o estado de viagem com sentido `chegada`, o código executa `if (vChegada.currentTime !== 0) { vChegada.currentTime = 0; }` sem verificar se o vídeo já está em processo de busca (`vChegada.seeking`) e sem margem de precisão (`Math.abs > 0.01`). Como a decodificação de vídeo do navegador processa o seek de forma assíncrona, a cada frame de scroll (a cada ~16 ms) uma nova instrução `currentTime = 0` interrompe e reinicia a busca no pipeline de mídia do navegador, sobrecarregando o thread de decodificação. Em contrapartida, na linha 441 (`restaurarInstante`), a checagem `!v.seeking && Math.abs(v.currentTime - tempo) > 0.01` é realizada corretamente.
- *Como reproduzir:* Abrir a página com DevTools de mídia/timeline do Chromium, rolar para uma seção com transição de chegada e observar as requisições de seek contínuas no pipeline de mídia.
- *Correção sugerida:* Proteger a atribuição com `if (!vChegada.seeking && Math.abs(vChegada.currentTime) > 0.01) { vChegada.currentTime = 0; }`.

MÉDIO | src/scripts/engine/motor.ts:770-795 e src/scripts/engine/desintegrar.ts:8-24 | Desalocação incompleta de recursos gráficos e canvases auxiliares no destrutor do motor.
- *O que acontece:* Quando `motor.destruir()` é acionado (ex: transição para `prefers-reduced-motion: reduce`), os métodos `quadros.destruir()`, `nuvens.liberar()` e `lenis.destroy()` são chamados. Porém, o `Pintor` e o `Desintegrador` não possuem método de destruição. O `Desintegrador` instancia e retém 10 elementos `<canvas>` offscreen (`loop`, `loopChegada`, `origem`, `comp`, `feixes`, `franja`, `canais`, `rampa`, `raio`, `nevoa`) com contextos 2D que permanecem alocados em memória gráfica/RAM sem que suas dimensões sejam zeradas (`width = height = 0`).
- *Como reproduzir:* Analisar `src/scripts/engine/motor.ts:770` e `src/scripts/engine/desintegrar.ts:8-24`. Ao instanciar e destruir o motor repetidamente, inspecionar a retenção de instâncias de `HTMLCanvasElement` no heap snapshot.
- *Correção sugerida:* Implementar um método `destruir()` em `Pintor` e `Desintegrador` que zere as dimensões de todos os canvases auxiliares (`canvas.width = canvas.height = 0`) e anule as referências de contexto, chamando-o dentro de `motor.destruir()`.

MÉDIO | src/scripts/effects/cenas.ts:306-322 | `cenas.ts:destroy()` desmonta percursos e classes ativas sem emitir o evento `rov:cenas-desmontar`.
- *O que acontece:* Durante a reconstrução por resize (`reconstruir`, linha 254), `cenas.ts` emite `window.dispatchEvent(new Event('rov:cenas-desmontar'))` para que efeitos dependentes (como `swallow-sketch.ts:98` e `entradas.ts:25`) liberem seus alvos e destruam seus gatilhos vinculados. Entretanto, na função `destroy()` (linha 306), o evento `rov:cenas-desmontar` não é disparado antes da execução de `limpar()`. Efeitos como `swallow-sketch.ts` permanecem com instâncias de `ScrollTrigger` observando elementos de `.cena--ativa` que foram desvinculados.
- *Como reproduzir:* Inspecionar `src/scripts/effects/cenas.ts:306`. Ativar a preferência de movimento reduzido com a página aberta e inspecionar os listeners e ScrollTriggers remanescentes em `swallow-sketch.ts`.
- *Correção sugerida:* Incluir `window.dispatchEvent(new Event('rov:cenas-desmontar'));` logo no início da função `destroy()` de `cenas.ts`.

BAIXO | src/scripts/effects/constellation-form.ts:75 | Validação de telefone na animação da constelação diverge das regras estritas do formulário.
- *O que acontece:* Enquanto `src/scripts/effects/formulario.ts:50-55` valida os números de WhatsApp checando DDDs existentes na lista `DDDS`, o 9º dígito obrigatório e rejeição de repetições sequenciais, `src/scripts/effects/constellation-form.ts:75` apenas valida `/^\d{10,11}$/`. Se um usuário digitar um número fictício como `(00) 00000-0000`, a constelação marca a estrela como preenchida e válida em laranja, mas o formulário bloqueia o envio com erro de validação.
- *Como reproduzir:* Digitar `0000000000` no campo de WhatsApp do formulário em `http://localhost:4100/#contato`: a estrela acende indicando sucesso visual, mas ao submeter o formulário o envio falha.
- *Correção sugerida:* Compartilhar a função `telefoneValido` de `formulario.ts` (ou extraí-la para um utilitário comum em `src/lib/`) para uso em ambos os scripts.

BAIXO | src/components/ui/Header.astro:121 | Execução de `document.querySelector` em âncoras sem tratamento defensivo contra seletores inválidos.
- *O que acontece:* Em `Header.astro:121`, o listener de clique em âncoras executa `const alvo = document.querySelector<HTMLElement>(a.getAttribute('href') ?? '');`. Diferente de `src/scripts/engine/motor.ts:308`, que encapsula a consulta em um `seletorSeguro` com bloco `try/catch`, se um link contiver `href="#"` ou caractere não escapado, o navegador dispara uma exceção `DOMException: SyntaxError` não capturada.
- *Como reproduzir:* Inspecionar `src/components/ui/Header.astro:121`.
- *Correção sugerida:* Envolver a chamada em `try { return document.querySelector(...); } catch { return null; }`.

BAIXO | src/lib/filme.ts:11 e src/scripts/effects/formulario.ts:165 | Tipagem frouxa com asserções de tipo (`as`) sem checagem prévia em tempo de execução.
- *O que acontece:* Em `src/lib/filme.ts:11`, o retorno de `JSON.parse` é forçado diretamente como `as Manifest` sem validação estrutural em tempo de execução. Em `src/scripts/effects/formulario.ts:165`, o atributo `name` do elemento de entrada é forçado com `(evento.target as HTMLInputElement).name as Campo` antes da verificação `if (!(c in campos))`.
- *Como reproduzir:* Analisar os arquivos e linhas indicados.
- *Correção sugerida:* Adicionar funções type guard para validar os tipos antes de atribuí-los às variáveis tipadas.

BAIXO | src/scripts/engine/motor.ts:1-831 | Alta densidade de acoplamento e arquivo com 831 linhas acumulando múltiplas responsabilidades de infraestrutura.
- *O que acontece:* O arquivo `motor.ts` centraliza Lenis, GSAP Ticker, controle de mídia, cues, timeline, navegação, pintura e transições em 831 linhas, dificultando testes unitários isolados e manutenções concorrentes.
- *Como reproduzir:* Medir as linhas de `src/scripts/engine/motor.ts` (`wc -l`).
- *Correção sugerida:* Extrair a gestão de vídeos (`HTMLVideoElement`, reprodução e restauração de instantes) e a gestão de cues para submódulos dedicados em `src/scripts/engine/`.

BAIXO | src/scripts/effects/cenas.ts:98,165, entradas.ts:146, formulario.ts:197, constellation-form.ts:18, Header.astro:113, transicao.ts:31 e desintegrar.ts:18-24 | Breakpoints mágicos (`820`, `819px`) hardcoded e convenções de nomenclatura crípticas/bilíngues.
- *O que acontece:* Diversos scripts utilizam valores numéricos literais `820` e `819px` espalhados no código em vez de referenciar `motion.mobileBreakpoint`. Adicionalmente, `desintegrar.ts:18-24` utiliza siglas abreviadas crípticas (`lctx`, `lcctx`, `octx`, `cctx`, `fctx`, `rgb`, `canaisCtx`, `rctx`, `mctx`) e módulos como `orange-trail.ts` e `constellation-form.ts` mesclam vocabulário em português e inglês no mesmo arquivo.
- *Como reproduzir:* Executar `grep -rn "820" src/` e inspecionar as propriedades declaradas em `src/scripts/engine/desintegrar.ts:18-24`.
- *Correção sugerida:* Centralizar os breakpoints importando `motion.mobileBreakpoint` e padronizar nomes descritivos em português para contextos e buffers gráficos.

---

### Verificações realizadas e áreas sem problemas

1. **Checagem estática de tipos (`npx astro check`)**:
   - *Resultado:* **Nada encontrado**.
   - *Evidência:* Verificação completa em 62 arquivos: 0 erros, 0 avisos, 0 dicas (`0 errors, 0 warnings, 0 hints`).

2. **Erros e avisos no console do navegador (`http://localhost:4100`)**:
   - *Resultado:* **Nada encontrado**.
   - *Evidência:* Navegação automatizada com Playwright em viewport desktop (1440×900, rolagem de 50.241 px) e mobile (390×844, rolagem de 45.847 px) capturando eventos `console` e `pageerror`: 0 mensagens de erro, 0 avisos.

3. **Validação das correções B1–B4 (`qa/tests/regressao-rodada2.mjs`)**:
   - *Resultado:* **Nada encontrado** (todas as correções continuam íntegras e seguras).
   - *Evidência:* Execução da suíte completa de regressão: **36/36 testes passaram** cobrindo B1 (contraste AA do hero em 390, 768 e 1440 px sob movimento normal e reduzido), B2 (abertura de âncoras diretas em todas as 7 seções com revelação de conteúdo), B3 (ativação dinâmica de movimento reduzido com restauração do hero e seções em y=1300, 6000 e 12000) e B4 (âncoras diretas no celular).

4. **Testes de acessibilidade, responsividade e formulário**:
   - *Resultado:* **Nada encontrado** em `formulario.mjs` (13/13 passaram) e `responsivo-acessibilidade.mjs` (94/94 passaram).
   - *Evidência:* 100% de aprovação em formulário e acessibilidade em todas as larguras e cenários com e sem JavaScript.

5. **Métricas de bundle (`/home/user/banca-servidor/dist/_astro`)**:
   - *Total JS:* 238 KB sem compressão (~94 KB gzip) distribuídos em 18 chunks. O chunk principal (`index.*.js`) possui 171,3 KB (62,5 KB gzip).
   - *Total CSS:* 56 KB sem compressão (~10,7 KB gzip) distribuídos em 3 arquivos.
   - *Avaliação:* Orçamento de JavaScript e CSS dentro do esperado para uma aplicação interativa com GSAP, ScrollTrigger, SplitText, Lenis e motor de canvas.

6. **Desempenho por quadro do motor de scroll (`src/scripts/engine/`)**:
   - *Medição com `?debug=1`:* 182 quadros de renderização medidos durante a rolagem integral.
   - *Tempo de desenho:* Média de **4,84 ms**, mediana (p50) de **0,70 ms**, percentil 95 (p95) de **17,40 ms**, percentil 99 (p99) de **34,80 ms**, pico máximo de **50,70 ms** (confinado à transição de desintegração).
   - *Uso de memória heap:* Estável em **9,5 MB**.
