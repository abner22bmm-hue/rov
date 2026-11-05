Testei o site simulando um usuário confuso e apressado em 1440×900, celular 390×844 e celular deitado 844×390, executando cliques múltiplos rápidos, preenchimento inválido e afobado do formulário, rolagens violentas com inversão e giros de orientação.
As correções B1, B2, B3 e B4 seguram com solidez em todas as resoluções e não provocaram novas regressões funcionais ou quebras visuais.
Nenhum novo defeito impeditivo ou de confiabilidade foi identificado nesta rodada de encerramento da banca.

**Novos achados: GRAVE: 0 | ALTO: 0 | MÉDIO: 0 | BAIXO: 0**

---

### 1. Regressão B1–B4 (Correções Anteriores)
- **B1 (Contraste no Hero — 390, 768 e 1440 px, com e sem movimento reduzido):** Nada encontrado. O véu escuro, a tarja navy no "primeiro." e o fundo com vidro escuro no botão secundário sustentam contraste acima do limite WCAG AA (≥ 4,5:1 no texto padrão e ≥ 3:1 no texto grande). Verificado via `qa/tests/regressao-rodada2.mjs` (12/12 verificações de B1 aprovadas).
- **B2 e B4 (Pouso de âncoras diretas em cenas presas e após reconstrução de layout):** Nada encontrado. Aberturas diretas de `/#problema`, `/#a-rov`, `/#como-funciona`, `/#solucoes`, `/#por-que`, `/#pra-quem` e `/#contato` em 390, 768 e 1440 px pousam com todo o conteúdo e títulos revelados (`opacity: 1`, `visibility: visible`). Verificado via `regressao-rodada2.mjs` (21/21 verificações aprovadas) e baterias adicionais em 844×390.
- **B3 (Ativação de movimento reduzido no meio da página e retorno ao Hero):** Nada encontrado. Alternar `prefers-reduced-motion: reduce` em y=1300, y=6000 e y=12000 restaura perfeitamente o título, subtítulo e botões do Hero (`opacity: 1`), sem esconder seções.

---

### 2. Cliques Repetidos e Afobados (CTAs, Menus e Capítulos)
- **CTA Principal "Agendar diagnóstico" (Hero, Soluções, Rodapé):** Nada encontrado. Triplo clique veloz (intervalo de 50 ms) no botão do Hero e nas seções intermediárias executa o rolamento até `/#contato` sem travamento, sem loop de Lenis e sem congelar a interface.
  - *Evidência:* `/tmp/banca-usuario-confuso/1-hero-cta-triplo.png` (pouso em y=48362).
- **CTA Secundário Externo "Falar com nosso agente agora":** Nada encontrado. Duplo clique rápido com intervalo de 50 ms acionou a proteção de debounce de 800 ms em `src/components/ui/Botao.astro`, abrindo exatamente 1 janela/aba do WhatsApp e prevenindo a abertura indesejada de múltiplas abas concorrentes.
- **Menu Hambúrguer Mobile (390×844 e 844×390):** Nada encontrado. Duplo clique rápido alterna o estado abrindo e fechando de forma consistente; clique triplo fecha e reabre corretamente mantendo `aria-expanded="true"` e rótulo correspondente. Cliques rápidos nos links da gaveta fecham a navegação e deslocam para a seção selecionada.
  - *Evidência:* `/tmp/banca-usuario-confuso/1-mobile-menu-duplo.png` e `/tmp/banca-usuario-confuso/1-mobile-gaveta-link-duplo.png`.
- **ChapterNav (Desktop 1440×900):** Nada encontrado. Duplo clique sequencial nos indicadores dos capítulos leva diretamente ao capítulo alvo sem descompasso do trilho ou travamento do motor GSAP.
  - *Evidência:* `/tmp/banca-usuario-confuso/1-chapter-nav-duplo.png`.

---

### 3. Formulário de Contato (`#contato`)
- **Envio Vazio:** Nada encontrado. O envio sem preenchimento bloqueia o disparo, aplica `aria-invalid="true"` e exibe os 3 alertas textuais obrigatórios ("Diga como podemos te chamar", "Digite um WhatsApp com DDD...", "Conte em poucas palavras o que sua empresa vende"), posicionando o foco no primeiro campo inválido.
  - *Evidência:* `/tmp/banca-usuario-confuso/form-vazio.png`.
- **Telefone com Letras / E-mail / Caracteres Inválidos:** Nada encontrado. A máscara de entrada descarta caracteres não numéricos durante a digitação. Se colado texto alfanumérico ou e-mail, a validação rejeita com aviso claro e impede o envio.
  - *Evidência:* `/tmp/banca-usuario-confuso/2-form-tel-letras.png`.
- **DDD Inválido ou Inexistente (ex: 00, 10, 20):** Nada encontrado. A lista de DDDs nacionais válidos em `src/scripts/effects/formulario.ts` recusa prefixos inexistentes e impede o disparo.
- **Telefone Curto / Incompleto:** Nada encontrado. Números com menos de 10 ou 11 dígitos disparam erro impeditivo.
- **Entradas Excessivamente Longas:** Nada encontrado. O campo de nome limita em 80 caracteres e o de negócio em 160 caracteres, impedindo overflow visual ou payload truncado no link final do WhatsApp.
  - *Evidência:* `/tmp/banca-usuario-confuso/2-form-textos-gigantes.png`.
- **Reenvio Afobado e Limpeza:** Testado o clique duplo no envio após preenchimento válido. O WhatsApp foi aberto corretamente com a mensagem pré-formatada. O comportamento de reaplicar erros caso o botão receba clique adicional após o reset já está registrado como **M18** e não piorou.
  - *Evidência:* `/tmp/banca-usuario-confuso/2-form-apos-envio.png`.

---

### 4. Rolagem Violenta e Inversões Bruscas
- **Descida Acelerada:** Nada encontrado. 10 giros sucessivos de roda com deslocamentos de 1500 px simulam um usuário rolando descontroladamente até o meio da página. O Lenis manteve interpolação estável sem travamento de thread nem descolamento do canvas de fundo.
  - *Evidência:* `/tmp/banca-usuario-confuso/3-rolagem-rapida-baixo.png` (parada em y=14996).
- **Inversão Brusca de Rolagem:** Nada encontrado. Aplicação imediata de 8 giros em sentido contrário (-1500 px) inverteu suavemente o movimento sem deixar elementos fantasma nem textos com `opacity: 0` na cena ativa (Capítulo 01 — O Problema com cards visíveis e legíveis).
  - *Evidência:* `/tmp/banca-usuario-confuso/3-inversao-brusca-cima.png`.
- **Parada no Meio de Transições:** Nada encontrado. O canvas mantém o quadro correspondente desenhado de forma limpa, sem artefatos ou telas pretas.
  - *Evidência:* `/tmp/banca-usuario-confuso/transicao-20000.png`.

---

### 5. Navegação, Histórico e Recarregamento
- **Botão Voltar do Navegador (`page.goBack()`):** Testado após navegar via links do header. A substituição do histórico por `replaceState` em vez de `pushState` faz o botão voltar ignorar os saltos internos, conforme já catalogado em **M10**. Não houve quebra visual ou travamento de página.
- **Recarregamento de Página (`page.reload()`):** Nada encontrado de novo. Recarregar diretamente em `/#solucoes` manteve o scroll e os cards no topo da tela graças à reaplicação de layout introduzida no B4. Recarregar em posições intermediárias sem hash restaura a altura com exatidão.

---

### 6. Rotação de Tela (390×844 ↔ 844×390)
- **Hero em Modo Paisagem (844×390):** Nada encontrado. A regra CSS `@media (max-height: 500px)` compacta os espaçamentos e reduz a tipografia, garantindo que o título, subtítulo e os dois botões de CTA fiquem simultaneamente visíveis na viewport e plenamente clicáveis sem rolagem.
  - *Evidência:* `/tmp/banca-usuario-confuso/5-rotacao-hero-deitado.png`.
- **Menu Gaveta durante Rotação:** Nada encontrado. Ao girar para 844 px de largura com o menu aberto, o listener de breakpoint fecha automaticamente a gaveta e exibe o header de desktop, evitando sobreposição de layout.
  - *Evidência:* `/tmp/banca-usuario-confuso/5-gaveta-apos-girar-paisagem.png`.
- **Deslocamento de Seção após Girar:** Em seções como `#solucoes` e `#contato`, girar entre retrato e paisagem reposiciona a viewport em relação à nova altura do documento, comportamento já registrado em **M8** e **L9**. Sem transbordamento horizontal (`scrollWidth <= viewport width`).

---

### 7. Verificação dos Itens Conhecidos
- **M7, M8, M10, M18, M20:** Comportamentos permanecem idênticos aos descritos em `qa/banca/melhorias-sugeridas.md`, sem qualquer agravamento de severidade.
- **L2, L7, L9:** Permanecem inalterados e de baixo impacto (polimento), sem impedir navegação ou contato.
- **Suítes de Regressão Automatizadas:**
  - `regressao-rodada2.mjs`: 36/36 aprovados.
  - `formulario.mjs`: 13/13 aprovados.
  - `responsivo-acessibilidade.mjs`: 94/94 aprovados.
