# v11 — Parâmetros da transição preta (consulta ao Gemini 4 Argon, 05/11/2026 ~03h UTC)

Resposta do Argon (agy --model gemini-4-argon-high), depois de assistir a referencias/pear-transicao/gravacao-pear.mp4 e ler desintegrar.ts / motion.ts. Só conceito do pear.no; nada copiado. Entrada da Fase 1 do plano (qa/tarefas/v11-plano.md).

### 1. Fases da referência (`gravacao-pear.mp4`, 30 fps; janela `1,60–3,60 s` = `q48–q108`; efeito ativo `q57–q105` = 49 q)
* **`q48–q56` (`1,60–1,87 s`, `0 %`):** loop congelado nítido (9 q antes do disparo).
* **1) Corte seco — `q56 → q57` (`1,90 s`, 1 quadro / `2 %` do efeito):** entrada em **degrau** (sem rampa) na trama de meio-tom + arrasto.
* **2) Sustentação — `q57–q79` (`1,90–2,63 s`, 23 q / `47 %`):** figura sustentada em meio-tom com deriva lenta; névoa entra à esquerda em `q66`.
* **3) Fatias — `q80–q83` (`2,67–2,77 s`, 4 q / `8 %`):** rasgos horizontais abruptos na borda esquerda do corpo/cabeça.
* **4) Clarão — `q84–q90` (`2,80–3,00 s`, 7 q / `14 %`):** explosão radial + barras. **Troca real de imagem:** inicia em **`q87` (`2,90 s`)** (contorno esquerdo já na pose nova sob o pico do clarão) e fecha o tronco/cortina em **`q88` (`2,93 s`, `61 %` do efeito)**.
* **5) Colapso — `q91–q105` (`3,03–3,50 s`, 15 q / `31 %`):** feixes e barras implodem ao foco da mão (`x≈0,72, y≈0,45`); `q106–q108` limpos.

### 2. Sustentação + pico e proporção `B : C` na versão preta (`200vh` linear)
* **Sim:** a força da referência vem de **sustentação longa (47 %) seguida de pico curto (22 %)**. Na versão preta, a razão ideal **`B : C` é `1,25 : 1` (`0,30 : 0,24`)**: `B` sustenta a erosão granular com o fundo `#03060C` já aparente nos furos, e `C` segura o breu vivo (somando `54 %` do percurso escuro sem parecer travamento).
* **Faixas finais de `t`:** **A** `0,00–0,10` (degrau de fissuras em `0,05`) | **B** `0,10–0,40` | **C** `0,40–0,64` | **D** `0,64–0,90` | **E** `0,90–1,00` (`≥0,96` destino puro).

### 3. Envelopes por camada (`envelope(t, ini, pico, fim)` / `suave(ini, fim, t)` de `desintegrar.ts`)
| Camada | A (`0,00–0,10`) | B (`0,10–0,40`) | C (`0,40–0,64`) | D (`0,64–0,90`) | E (`0,90–1,00`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vinheta preta** | `suave(0.00, 0.10, t) * 0.45` | `0.45` (sob fundo `#03060C`) | `1.0` (absorvida no preto) | `0.45` | `(1 - suave(0.88, 0.96, t)) * 0.45` |
| **Trama meio-tom** | `t >= 0.05 ? 0.22 : 0` | `0.22 + 0.78 * suave(0.10, 0.36, t)` | poeira: `envelope(t, 0.36, 0.52, 0.68) * 0.28` | `(1 - suave(0.64, 0.90, t)) * 0.65` | `(1 - suave(0.90, 0.96, t)) * 0.08` |
| **Arrasto (px a `0,5×`)** | `t >= 0.05 ? 0.12 : 0` | `0.12 + 0.88 * suave(0.10, 0.38, t)` | `0` | `(1 - suave(0.64, 0.88, t)) * 0.75` | `0` |
| **Rastro partículas** | `0` | `envelope(t, 0.12, 0.28, 0.42)` | `0` | `envelope(t, 0.62, 0.72, 0.86) * 0.75` | `0` |
| **Véu preto (`#03060C`)** | `0` | `suave(0.26, 0.40, t)` | `1.0` (platô pleno) | `1 - suave(0.64, 0.88, t)` | `1 - suave(0.88, 0.96, t)` |
| **Fenda nascimento** | `0` | `0` | `0` | `suave(0.62, 0.88, t)` (borda `0.14`) | `1.0` (aberta) |
* *Complementos:* alpha da origem em B = `1 - suave(0.28, 0.40, t)`; franja RGB desktop = `envelope(t, 0.18, 0.28, 0.38) * 0.55` (B) e `envelope(t, 0.72, 0.80, 0.88) * 0.45` (D).

### 4. Direção e tamanho máximo do arrasto (buffer a `0,5×`, `720×450`)
* **Saída `L0 → S1`:** vetor **`(+0.95, -0.31)`** (`-18°`, direita e leve subida no sentido de ataque do voo); máximo = **`34 px`** a `0,5×` (`dx = +32 px, dy = -10 px`; `68 px` CSS).
* **Chegada `S2 → L2`:** vetor **`(+0.20, +0.98)`** (`+78°`, para baixo alinhado ao pouso e à diagonal do fio); máximo = **`26 px`** a `0,5×` (`dx = +5 px, dy = +25 px`; `52 px` CSS).

### 5. Ponto laranja (`#ff6a00`) como semente da cena nova
* **SIM:** nasce em **`t = 0,46`** (`2 px` no `focoLoop`, `alpha = suave(0.46, 0.50, t)`), estica em linha horizontal a partir de **`t = 0,51`** com `suave(0.51, 0.64, t)` até atingir **`14 %` da largura da tela** em **`t = 0,64`** (`1,5 px` de altura CSS), quando se abre na fenda vertical de D e apaga por `1 - suave(0.64, 0.72, t)`.

### 6. O que mais faria a versão da ROV parecer "simples demais" (evitar)
* Aplicar um *fade-to-black* uniforme por opacidade desde `t = 0` em vez de **disparar as fissuras em degrau seco (`t = 0,05`) e erodir a imagem por furos de meio-tom e rastro direcional sobre o preto já aceso**, onde as altas-luzes da andorinha resistem como poeira antes do breu.
