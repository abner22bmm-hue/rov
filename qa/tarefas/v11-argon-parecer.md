# v11 — Parecer do Gemini 4 Argon: transição nova × referência (pear.no) × transição antiga

Comparou as capturas qa/screenshots/v11-fase-1/transicao/ com a gravação do pear.no e com rov-atual-saida-L0.jpg.

**1) Mais perto do conceito da referência? SIM.**
A versão antiga (`rov-atual-saida-L0.jpg`) fazia apenas um *crossfade* lavado em branco com raios geométricos por cima do céu azul, deixando as duas poses da andorinha sobrepostas. A v11 (`rov-v11-saida.jpg`) captura a arquitetura rítmica da referência — sustentação longa de erosão em meio-tom + arrasto direcional seguida de ápice que oculta a troca de pose — traduzida para o pedido do Tony: a cena é corroída por furos `#03060C`, mergulha no breu vivo e renasce pela fenda central já na pose de `S1`.

**2) Segue os parâmetros (fases A–E, preto em `0,40–0,64`, semente laranja)? SIM.**
* **Fases A–E:** `t = 0,05` (A) inicia a vinheta; `t = 0,15–0,35` (B) sustenta a erosão granular com arrasto na andorinha e entrada do véu escuro; `t = 0,45–0,55` (C) mantém o platô `#03060C` com poeira esparsa; `t = 0,65–0,85` (D) abre a fenda horizontal revelando `S1` com meio-tom residual; `t = 0,95` (E) entrega o quadro limpo.
* **Preto e semente `#ff6a00`:** o breu pleno domina `t = 0,45–0,65`, com a semente laranja surgindo no centro em `t = 0,55` e esticada em filamento horizontal (~14 % da largura) em `t = 0,65`.

**3) Até 3 ajustes numéricos finos:**
1. **Degrau mais visível em `A` (`t = 0,05`):** subir a trama inicial em `t >= 0.05` de `0.22` para **`0.35`** e o arrasto de `0.12` para **`0.22`**, marcando o corte seco logo no primeiro quadro.
2. **Antecipar a fresta em `D` (`t = 0,65`):** mudar a `Fenda nascimento` de `suave(0.62, 0.88, t)` para **`suave(0.58, 0.86, t)`** (e o véu preto em D para `1 - suave(0.60, 0.86, t)`), para que em `t = 0,65` o filamento laranja já rasgue uma primeira fresta da cena nova.
3. **Presença da semente `#ff6a00` (`t = 0,55–0,65`):** aumentar a espessura da linha de `1,5 px` para **`2,5 px` CSS** com leve *glow* (`8 px` em `#ff6a00`) para destacar a ignição no escuro.

VEREDITO: MAIS PERTO
