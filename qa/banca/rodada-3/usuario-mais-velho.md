A avaliação da 3ª rodada da banca pelo papel de **Usuário Mais Velho** (pessoa com mais de 60 anos, pouca familiaridade com tecnologia e dificuldade para enxergar de perto) foi concluída com sucesso no celular (390×844), tablet (768×1024) e desktop (1440×900).  
A correção **B4** resolveu definitivamente a visibilidade nas âncoras diretas móveis (`/#problema` e `/#a-rov`), mantendo as correções anteriores **B1**, **B2** e **B3** intactas e sem regressões.  
Nenhum novo defeito impeditivo ou de alta severidade foi introduzido, estando o site compreensível, contrastante, com alvos de toque adequados e plenamente legível com movimento reduzido ou zoom.

**Contagem de novos problemas: GRAVE 0 | ALTO 0 | MÉDIO 0 | BAIXO 0**  
*(Os apontamentos preexistentes M11, M12/M17, M13, M19, L3 e L8 permanecem documentados em `qa/banca/melhorias-sugeridas.md` e não sofreram agravamento).*

---

### 1. Verificação de Regressão: B1, B2, B3 e B4

A suíte completa `qa/tests/regressao-rodada2.mjs` foi executada contra `http://localhost:4100` e obteve **36/36 aprovações** (12 por largura de tela):

- **B1 (Contraste no Hero):** Aprovado. O véu escuro, a tarja de "primeiro." e o fundo translúcido escuro no botão secundário (`rgba(4, 28, 58, 0.78)`) sustentam o contraste AA em todos os quadros amostrados. A medição real contra os pixels do fundo registrou contraste mínimo de **4,51:1** no destaque "primeiro.", **6,49:1** no subtítulo e **13,15:1** no botão secundário.
- **B2 (Âncoras diretas no Desktop):** Aprovado (21/21). Aberturas diretas de `/#problema`, `/#a-rov`, `/#como-funciona`, `/#solucoes`, `/#por-que`, `/#pra-quem` e `/#contato` pousam ao final da animação presa, com todos os textos e cards com opacidade 1.
- **B3 (Movimento Reduzido dinâmico):** Aprovado (9/9). Alternar a preferência `prefers-reduced-motion` no meio da navegação (testado em y=1300, y=6000 e y=12000) restaura o hero e mantém todas as seções totalmente visíveis.
- **B4 (Âncoras diretas no celular em `.cena--mobile-topo` e `#pra-quem` no desktop):** Aprovado. Em 390×844 e 768×1024, abrir diretamente `/#problema` e `/#a-rov` agora conclui o percurso do topo preso; o título e as mensagens do cliente aparecem imediatamente visíveis com opacidade 1. Em 1440×900, `/#pra-quem` conclui o pouso no alinhamento final pós-layout.

---

### 2. Avaliação Específica do Usuário Mais Velho

#### A. Compreensão Imediata sem Rolar ("Acima da Dobra")
- **O que foi testado:** Carregamento inicial em 1440×900 (desktop) e 390×844 (mobile) sem rolagem.
- **Resultado:** **Nada encontrado.**
- **Evidência:** 
  - Textos principais visíveis imediatamente:
    - Título: *"Quem lidera, chega primeiro."*
    - Subtítulo: *"Agentes de IA no WhatsApp que respondem antes da concorrência."* (proposta clara, direta e sem termos técnicos obscuros).
  - Próximos passos evidentes: os dois botões de ação estão inteiramente dentro do campo visual da primeira tela:
    - Botão primário: *"Agendar diagnóstico"* (desktop y=818px / mobile y=637px).
    - Botão secundário: *"Falar com nosso agente agora"* (desktop y=818px / mobile y=693px).
  - Capturas salvas: `/tmp/banca-usuario-mais-velho/dobra-desktop.png` e `/tmp/banca-usuario-mais-velho/dobra-mobile.png`.

#### B. Tamanho da Letra e Legibilidade
- **O que foi testado:** Varredura computada de tamanho de fonte (`fontSize`), peso (`fontWeight`) e altura de linha (`lineHeight`) em todas as tags de texto nas resoluções 1440×900 e 390×844.
- **Resultado:** **Nada encontrado** (além dos itens já conhecidos em L3).
- **Evidência:**
  - O corpo do texto geral varia entre **16 px** e **18 px**, com entrelinha confortável de 1,4 a 1,6.
  - Títulos principais têm excelente escala: H1 com 53,3 px (desktop) / clamp até 38 px (mobile); H2 com 57,6 px (desktop) / 32 px (mobile).
  - Textos menores identificados: indicador "role para ver como" com 11 px e horário da mensagem "21:47" com 12 px (ambos já catalogados em **L3** e secundários à compreensão). Todos os textos essenciais de leitura têm ≥ 16 px.

#### C. Contraste AA Medido (Pixels Reais e Cards de Vidro)
- **O que foi testado:** Amostragem de luminância dos pixels reais renderizados sob os textos (eliminando glifos temporariamente e analisando percentis 5% e 95% do canvas/vídeo e cards com `backdrop-filter`).
- **Resultado:** **Nada encontrado** (além de M11 e M17 já catalogados).
- **Evidência:**
  - No Hero: subtítulo 6,99:1, H1 7,97:1, botão secundário 13,15:1. O botão principal mede 3,40:1 (branco sobre `#FF6A00` com texto em 19 px negrito — caso documentado em **M17**).
  - Nos cards de vidro (Problema, A ROV, Soluções, Por Que a ROV, Pra Quem É, FAQ): fundo escuro translúcido (`rgba(4, 28, 58, ...)`) com texto claro (`rgb(253, 253, 254)`), gerando contrastes medidos superiores a **10:1**, muito acima da exigência de 4,5:1.
  - Relatório detalhado salvo em `/tmp/banca-usuario-mais-velho/contrast-measured-all.json`.

#### D. Percepção de Botões, Links e Alvos de Toque (≥ 44 px)
- **O que foi testado:** Identificação visual de botões e links; medição de `getBoundingClientRect()` de todos os nós clicáveis em celular e desktop.
- **Resultado:** **Nada encontrado** (além de M13 e L8 já conhecidos).
- **Evidência:**
  - **Aparência de botão:** O botão primário laranja (`.botao--principal`) e o secundário escuro com borda de 2px (`.botao--contorno`) possuem formato arredondado inconfundível, padding generoso e cursor `pointer`.
  - **Diferenciação de links:** Todos os links embutidos em parágrafos e notas possuem sublinhado explícito (`text-decoration: underline`), como "Política de privacidade", "contato@rov.ia.br" e "Chamar no WhatsApp →".
  - **Alvos de toque no celular (390×844):** 100% dos elementos interativos do fluxo (botões do hero, inputs do formulário com 52 px de altura, botão de envio com 54,8 px de altura e botão de menu com 44×44 px) cumprem o critério de **área ≥ 44×44 px**.
  - No desktop, os únicos alvos abaixo de 44 px são a barra lateral de capítulos (26×24 px, **M13**) e o link de privacidade no rodapé do form (178,8×21 px, **L8**).

#### E. Efeitos de Movimento e `prefers-reduced-motion`
- **O que foi testado:** Navegação com `reducedMotion: 'reduce'` ativado no Playwright em 1440×900 e 390×844; inspeção de vídeos, canvas e travamento de scroll.
- **Resultado:** **Nada encontrado.**
- **Evidência:**
  - Com movimento reduzido, todas as 12 seções da página são exibidas em fluxo vertical normal, com altura natural e opacidade 1 imediata em 100% dos textos.
  - O número de elementos presos (`pin-spacer` / `.cena--ativa`) vai a **zero** (`isPinned: 0`).
  - Vídeos e animações contínuas de fundo ficam pausados ou substituídos por imagens estáticas.
  - Não há clarões, glitches ou texto apagado aguardando scroll; a rolagem comporta-se como uma página web clássica e calma.
  - Capturas salvas: `/tmp/banca-usuario-mais-velho/reduced-motion-desktop-topo.png`, `reduced-motion-desktop-meio.png`, `reduced-motion-mobile-topo.png` e `reduced-motion-mobile-meio.png`. Dados em `/tmp/banca-usuario-mais-velho/reduced-motion-sections.json`.

#### F. Zoom de 200% (WCAG 720×450 e DPR)
- **O que foi testado:** Viewport 720×450 (equivalente WCAG para 1440×900 com 200% de zoom), escala DPR 2 e CSS `zoom: 2`.
- **Resultado:** **Nada encontrado** (além de M19 específico da simulação por CSS zoom).
- **Evidência:**
  - Em 720×450: `scrollWidth = 720` e `clientWidth = 720` (`hasHorizontalScroll: false`), ou seja, **sem qualquer barra de rolagem horizontal**.
  - O botão de menu permanece visível (`x: 647,2`, `y: 14`, tamanho `44×44 px`), abre a gaveta perfeitamente e exibe todos os 4 links navegáveis.
  - Capturas salvas: `/tmp/banca-usuario-mais-velho/zoom-720x450.png` e `/tmp/banca-usuario-mais-velho/zoom-720x450-menu-aberto.png`.

#### G. Formulário de Contato no Celular (390×844)
- **O que foi testado:** Estrutura dos campos, teclados virtuais (`type`), mensagens de validação e alcance do botão de envio.
- **Resultado:** **Nada encontrado.**
- **Evidência:**
  - **Rótulos (Labels):** Cada campo tem sua tag `<label>` explícita e visível logo acima do campo (fonte 17 px), sem depender de placeholder que some ao digitar.
  - **Teclado correto:** Campo de WhatsApp configurado com `type="tel"`, acionando o teclado numérico no smartphone, acompanhado de máscara brasileira automática `(34) 99999-9999`.
  - **Mensagens de erro:** Ao tentar enviar vazio, os avisos aparecem em português claro, direto e empático ("Diga como podemos te chamar.", "Digite um WhatsApp com DDD, por exemplo (34) 99999-9999.", "Conte em poucas palavras o que sua empresa vende."). O foco do cursor é movido automaticamente para o primeiro campo com erro.
  - **Alcançabilidade:** O botão *"Agendar diagnóstico"* ocupa toda a largura útil (316 px), tem altura de 54,8 px, fonte 19 px e fica confortavelmente ao alcance do polegar.
  - Capturas salvas: `/tmp/banca-usuario-mais-velho/form-mobile-initial.png` e `/tmp/banca-usuario-mais-velho/form-mobile-errors.png`.

---

### Conclusão do Usuário Mais Velho

O site da ROV na Rodada 3 atende com segurança às necessidades de acessibilidade, contraste e usabilidade para o público com mais de 60 anos e sem intimidade com tecnologia. A correção B4 eliminou o último obstáculo crítico que ocultava o conteúdo em acessos diretos no celular. O servidor local e o repositório foram mantidos intactos.
