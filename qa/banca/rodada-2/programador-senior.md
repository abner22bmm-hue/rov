# Banca rodada 2 - Programador sênior

## 1. Resumo
As correções da R1 (tema do hero, cache com `?v=`, teclado no FAQ/formulário, trava do menu, debounce) funcionam: `npm run check` 0/0/0, console limpo, sem vazamento de bitmaps, `?v=` consistente (preload, fundo de reserva, motor e manifest casam; 0 pedidos de mídia sem `?v`), `.veu` com máscara sem custo mensurável.
Mas o `focusin` novo de `entradas.ts` criou uma regressão real: ele sobrescreve a rolagem das âncoras do cabeçalho e deixa `navegandoPorAncora` preso em `true`, desligando a trava do hero. Nenhum GRAVE. Lighthouse mobile oscila 74-92 nesta máquina compartilhada (mediana 85).

## 2. Achados

**1. MÉDIO (quase ALTO) - `focusin` anula o `irPara` das âncoras e deixa `navegandoPorAncora = true` para sempre**
- O que aconteceu: o handler de âncora do `Header.astro` chama `window.rovMotor.irPara(alvo)` e logo `alvo.focus({preventScroll:true})`. Esse foco dispara `aoFocar` (`entradas.ts`, bloco "Teclado"), que chama `lenis.scrollTo(scrollY + r.top - innerHeight/3)`. No Lenis 1.3.27 o novo `scrollTo` substitui a animação e o `onComplete` da primeira nunca roda, então `navegandoPorAncora` (`motor.ts:105/494-499`) fica `true`. Só `motor.ts:402` o lê: a trava de rolagem da transição do hero (`lenis.stop()`) deixa de existir depois de qualquer clique em âncora.
- Reproduzir: abrir a página, clicar "Como funciona" no cabeçalho, voltar ao topo e rolar a roda do mouse pelo hero. Amostras com `lenis.isStopped`: sem âncora 4, depois da âncora 0 (`scratchpad/lock.js`).
- Efeito visível: a seção de destino pousa com o topo a 1/3 da tela (alvo.top = 300 em 1440x900, 281/282 no celular) em vez de alinhada pelo `irPara` (`offset: 0`), nas 3 âncoras testadas (#como-funciona, #perguntas, #contato).
- Correção: em `aoFocar`, sair se o foco veio de clique/âncora (`if (!(e.target as HTMLElement).matches(':focus-visible')) return;`) ou se `lenis.isScrolling`; e no motor, zerar `navegandoPorAncora` também quando um novo `scrollTo` interrompe (por exemplo `irPara` com `onComplete` + um timeout de segurança, ou ler `lenis.isScrolling`).

**2. MÉDIO - Clique de mouse/toque em item parcialmente visível faz a página saltar**
- `aoFocar` não distingue teclado de mouse. Clicar num `summary` do FAQ cortado na borda inferior (top 866/900) moveu o scroll de 20677 para 21242 (+565 px) e o item foi para y=313. No celular, focar um input com o teclado virtual aberto também briga com o scroll do navegador.
- Correção: o mesmo filtro `:focus-visible`.

**3. BAIXO - `opacity` sem `visibility`**: itens ainda transparentes (antes das entradas) agora são clicáveis e lidos por leitor de tela. É o preço da correção B4; aceitável. Teste de teclado: 120 Tabs em desktop e celular, 0 elementos com `visibility:hidden`, FAQ (7 `summary`) e nome, WhatsApp, negócio e enviar todos alcançados e na tela depois de ~1 s (a opacidade ainda sobe durante a animação de 0,7 s).

**4. BAIXO - Menu x transição do hero**: `lenis.start()` do menu e o `lenis.start()` do `.finally` da transição (`motor.ts:412`) não se coordenam; se o menu abrir durante a transição, a rolagem destrava cedo. Também `fechar()`/âncora com menu aberto não reseta o `aria-label` do botão no caminho da âncora (`Header.astro` ~125). Trava do menu em si funcionou: aberto `isStopped:true`, classe `lenis-stopped`, swipe sem efeito; fechado `isStopped:false` (inclusive por Esc e clique fora).

**5. BAIXO - Hash `?v=` só do vídeo**: `rev` vem do hash do vídeo de origem (`extract-frames.mjs`); mudar tamanhos/qualidade sem trocar o vídeo mantém a URL e o cache de 1 ano. Registrar em DECISIONS.md ou incluir a config no hash. `/frames/manifest.json` também cai no `immutable` do `vercel.json`; o `cache:'no-cache'` do fetch cobre isso.

**6. BAIXO - Código morto/acoplamento restantes**: `temManifest` exportado sem uso; `temaAnterior()` é chamada duas vezes por quadro em `aplicarTema` (guardar em variável); `pararEfeitos()` continua sem ser chamado no `destruir()` (A4 da R1, não tratado); listeners do `Header.astro` e `Botao.astro` sem remoção (página única, inofensivo); cobrir/cover ainda copiado em `orange-trail`/`signal-rings` (A3 da R1). `heroLockMs`, `posterBreath`, `maxDecodedChapters` foram removidos/ligados (A2 resolvido).

## Verificação dos pontos pedidos
- Tema do 1º trecho: `data-theme` = `light-on-dark` de y=0 a 800 e `dark-on-light` em 1000, desktop e celular (sem o texto escuro sobre véu escuro). O hero fixa `--fg` claro. OK.
- Debounce do `Botao`: duplo clique abriu 1 aba; dois cliques separados por >800 ms abriram 2. OK. (`preventDefault` sem `stopImmediatePropagation`: outros handlers ainda recebem o clique.)
- `?v=`: pôster L0 pedido uma vez só, igual ao preload (`/video/L0.webp?v=e92a8f2491`); `--fundo-d/m` do HTML idem; 442 (desktop) e 345 (celular) pedidos de mídia numa rolagem, 0 sem `?v`.
- Desempenho do `.veu` (18 elementos): A/B na mesma página, 3 rodadas de 100 passos. Desktop com máscara >17 ms: 109/122/109 de ~410 quadros; sem máscara: 118/102/91. Celular com: 13/24/13; sem: 9/20/11 de ~495. Diferença dentro do ruído (mediana 16,7 ms nos dois). Em software rendering e máquina compartilhada, desktop tem p95 de 50-66 ms com ou sem máscara. Não há medida da R1 em quadros; o A/B mostra que a máscara não é a causa.

## Medições (refeitas)
- **Memória, 3 rolagens completas ida e volta (120 passos cada)**: ImageBitmaps criados/fechados desktop 328/320, celular 460/452: diferença constante de 8 (pôsteres/fixados), sem crescimento. Heap JS desktop 2,6 -> 3,0/3,2/3,2 MB; celular 2,3 -> 2,7/2,7/2,9 MB. Nós DOM 2449 -> 2484 (estável), `JSEventListeners` 113 -> 109 (desktop), 104 -> 100 (celular), `Documents` 1. Sem vazamento.
- **Peso**: JS principal 158.676 B (era 158.489), mais chunks de 1-17 KB; CSS 17.098 + 34.963 B (era 42.833 + 33.505; a Base caiu porque as fontes pequenas deixaram de ser inlinadas, `assetsInlineLimit: 0`). `_astro` com 87 arquivos; `dist/` 45 MB. Primeira carga (Lighthouse): 538 KiB celular, 1.377 KiB desktop (R1: 553 / 1.393).
- **Lighthouse**: desktop 97 / A11y 100 / BP 100 / SEO 100 (FCP 0,3 s, LCP 1,2 s, TBT 0, CLS 0). Mobile em 3 execuções: 74 (LCP 4,8 s, TBT 310), 85 (LCP 3,4, TBT 300), 92 (LCP 3,3, TBT 50); A11y/BP/SEO 100, CLS 0. A R1 deu 90. A variação acompanha a carga de outros revisores na máquina (load 2-5); LCP e peso são iguais aos da R1. Mediana 85: no limite da meta.
- **Console com `?debug=1`**: rolagem completa desktop e celular, 0 erros, 0 avisos, 0 `pageerror` (e nas âncoras/menu).
- **`npm run check`**: 0 erros, 0 avisos, 0 hints (a R1 tinha 1).

## 3. O que está bom
- Correção do teclado (B4) eficaz: 0 foco em elemento escondido e listener `focusin` removido em `desligar()`.
- Tema do hero e cache versionado corretos e coerentes em preload, CSS e motor.
- Trava do menu confiável; sem vazamentos; `.veu` com máscara sem custo medido; `check` limpo; config morta do `motion.ts` resolvida.
- Scripts de apoio em `/tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/` (`med.js`, `ab.js`, `fn.js`, `anc.js`, `lock.js`, `menu.js`, `fi.js`). Nenhum arquivo do projeto foi alterado; build não rodado.
