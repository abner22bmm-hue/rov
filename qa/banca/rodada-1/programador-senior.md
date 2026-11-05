Revisão concluída com 7 achados confirmados.  
Contagem: **GRAVE 0 · ALTO 2 · MÉDIO 4 · BAIXO 1**.  
Tipos sem diagnósticos; navegação normal sem erros no console; repositório intacto e servidor preservado.

- **ALTO | [hero-preso.ts:31](/home/user/banca-programador-senior/src/scripts/effects/hero-preso.ts:31) |** Título e CTAs do hero permanecem invisíveis após ativar movimento reduzido durante a navegação. **Reprodução:** rolar até `y=1300`, ativar `reduce` e voltar ao topo; `.hero__texto` mantém `opacity:0; visibility:hidden`. Evidência: [print](/tmp/banca-programador-senior/reduced-toggle-hero.png). **Correção sugerida:** desmontar a timeline junto com o motor e restaurar os estilos.

- **ALTO | [motor.ts:74](/home/user/banca-programador-senior/src/scripts/engine/motor.ts:74) |** Há uma corrida na inicialização: mudar para movimento reduzido enquanto o manifest carrega permite iniciar o motor e reproduzir L0. **Reprodução:** segurar a resposta do manifest, ativar `reduce` e liberá-la; obtive `reduced:true`, `motor:true` e vídeo tocando. Evidência: [edges.json](/tmp/banca-programador-senior/edges.json). **Correção sugerida:** revalidar a preferência após a espera e cancelar a montagem quando ela mudar.

- **MÉDIO | [motor.ts:76](/home/user/banca-programador-senior/src/scripts/engine/motor.ts:76) |** `destruir()` deixa registrado o listener de mudança de preferência, cujo callback referencia o motor destruído. **Reprodução:** carregar, rolar até `y=300`, chamar `window.rovMotor.destruir()` e executar GC pelo CDP; o listener permaneceu, com dez canvases destacados ainda vivos, equivalentes a aproximadamente 15,6 MiB de pixels RGBA. Evidência: [lifecycle.json](/tmp/banca-programador-senior/lifecycle.json). **Correção sugerida:** remover esse listener no destrutor e liberar explicitamente os buffers.

- **MÉDIO | [manifest.ts:13](/home/user/banca-programador-senior/src/scripts/engine/manifest.ts:13) |** `as Manifest` substitui a validação do contrato; dados incompletos provocam exceções depois da montagem, sem ativar o fallback estático. **Reprodução:** interceptar o manifest e remover apenas `chapters[0].cues`; surgiram sete erros em aproximadamente 1,8 segundo, mantendo `motor-ativo`. Evidência: [lifecycle.json](/tmp/banca-programador-senior/lifecycle.json). **Correção sugerida:** validar os campos antes de registrar tickers e observers, usando o manifest placeholder quando inválido.

- **MÉDIO | [motor.ts:93](/home/user/banca-programador-senior/src/scripts/engine/motor.ts:93) |** Mídia e limites do cache ficam presos à largura inicial. **Reprodução:** abrir em 1440×900, redimensionar para 390×844 e rolar; novos pedidos continuam em `/frames/desktop/`, com L0 desktop. Evidência: [edges.json](/tmp/banca-programador-senior/edges.json). **Correção sugerida:** migrar mídia e cache ao atravessar o breakpoint, preservando o estado exibido.

- **MÉDIO | [motor.ts:220](/home/user/banca-programador-senior/src/scripts/engine/motor.ts:220) |** Um desenho durante a estabilização da transição atingiu **25,3 ms**, ultrapassando o orçamento de 16 ms. **Reprodução:** Chromium headless isolado, 1440×900, `?debug=1`, avanço de 6 px por quadro; p95 de **8,3 ms** na transição e **2 ms** no filme. Evidência: [medições](/tmp/banca-programador-senior/profile-isolated.json). **Correção sugerida:** perfilar composição e `drawImage`, reduzir passes de tela inteira e repetir em hardware real. Esses tempos medem a função do motor neste ambiente, não FPS final.

- **BAIXO | [formulario.ts:2](/home/user/banca-programador-senior/src/scripts/effects/formulario.ts:2) |** O formulário envia novamente todos os textos do site no JavaScript: **12.316 dos 17.129 bytes** do chunk são o objeto completo de textos, embora já estejam no HTML. **Reprodução:** inspecionar `formulario.CQWTTjOX.js`; ele contém textos de hero, header e outras seções, sendo baixado na carga inicial. **Correção sugerida:** exportar ou serializar somente o conteúdo necessário ao formulário, mantendo `copy.ts` como fonte única.

A checagem `npx astro check --noSync` verificou **61 arquivos: zero erros, warnings e hints**. Usei `--noSync` para preservar a worktree sem gerar arquivos. [Log completo](/tmp/banca-programador-senior/astro-check.log).

Percorri toda a página nos dois sentidos em **1440×900** e **390×844**, visitando todas as seções. **Console: nada encontrado** nos fluxos normais. Movimento reduzido desde a abertura também funcionou sem motor. Dois pedidos mobile foram abortados durante a troca de cache; não os classifiquei como defeito.

Auditei **64 arquivos de `src/`, com 8.073 linhas**. Os maiores são `motor.ts` (822), `desintegrar.ts` (419), `frames.ts` (307), `cenas.ts` (298) e `Header.astro` (291). O motor concentra responsabilidades, mas não contei tamanho isoladamente como defeito. Não encontrei `any` explícito nem supressões TypeScript. Nos demais efeitos examinados, encontrei limpeza de listeners, animações e observers; não comprovei vazamento ilimitado de bitmaps.

Por quadro, o motor atualiza Lenis, suaviza a posição e só desenha quando marcado como sujo. O desenho calcula estado, administra frames e loops, compõe o fundo e publica tema/cues/eventos. Desktop pode misturar dois frames; a transição usa buffers reduzidos. **Em repouso, não houve repintura contínua**, inclusive no ensaio mobile com CPU 4×.

Os bundles em `/home/user/rov/dist/_astro` totalizam:

| Tipo | Arquivos | Bytes | Gzip |
|---|---:|---:|---:|
| JavaScript | 18 | 239.168 | 92.582 |
| CSS | 3 | 55.554 | 10.585 |

O [relatório completo](/tmp/banca-programador-senior/relatorio.md) contém a tabela de **cada JS/CSS**, detalhes das verificações e limitações. A [planilha CSV](/tmp/banca-programador-senior/bundles.csv) traz os tamanhos individuais em bytes e gzip.