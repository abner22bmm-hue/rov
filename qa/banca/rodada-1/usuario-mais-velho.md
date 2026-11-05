Avaliação concluída em 390×844 e 1440×900, incluindo movimento reduzido e zoom de 200%.  
A principal barreira para o público 60+ é o contraste da primeira tela; formulário e menu funcionaram.  
**Contagem: GRAVE 0 | ALTO 1 | MÉDIO 4 | BAIXO 1.**

- **ALTO | localhost:4100 — `.hero__texto`, 390 e 1440 px |** Texto sobre céu e nuvens falha no contraste AA: amostras desktop de **1,12:1** no destaque laranja, **2,25:1** no subtítulo e **1,73:1** no botão secundário. Também ocorre com movimento reduzido. **| Reprodução:** abrir sem rolar; [captura desktop](/tmp/banca-usuario-mais-velho/desktop-contrast-hero.png) e [medições](/tmp/banca-usuario-mais-velho/staticcontrast.json). **| Correção sugerida:** garantir superfície de leitura com contraste mínimo de 4,5:1 para texto pequeno e 3:1 para texto grande em todos os quadros.

- **MÉDIO | localhost:4100 — `.header__nav`, 1440 px |** O link “Perguntas”, em 15 px, apresentou **3,78:1**, abaixo de 4,5:1. **| Reprodução:** observar o header no topo com movimento normal; [evidência numérica](/tmp/banca-usuario-mais-velho/details.json). **| Correção sugerida:** aplicar fundo suficiente para manter o contraste dos links desde o início.

- **MÉDIO | [Hero.astro:178](/home/user/banca-usuario-mais-velho/src/components/sections/Hero.astro:178), 720×450 |** “Agendar diagnóstico” diminui de 19 para **16 px**, mas mantém contraste de **3,40:1**, insuficiente nesse tamanho. **| Reprodução:** abrir nessa viewport, equivalente ao teste de zoom de 200%; [captura](/tmp/banca-usuario-mais-velho/viewport200-hero.png). **| Correção sugerida:** manter o tamanho maior ou escurecer o botão para alcançar 4,5:1.

- **MÉDIO | [ChapterNav.astro:28](/home/user/banca-usuario-mais-velho/src/components/ui/ChapterNav.astro:28), `.capitulos a`, 1440 px |** Links laterais medem **26×24 px**, abaixo dos 44×44 pedidos; seus nomes aparecem somente com ponteiro ou foco. **| Reprodução:** inspecionar os nove links; [dimensões](/tmp/banca-usuario-mais-velho/inspect.json). **| Correção sugerida:** ampliar as áreas acionáveis e tornar a navegação mais identificável.

- **MÉDIO | localhost:4100 — `video[data-loop="L0"]`, ambas as larguras |** O vídeo repete automaticamente, inclusive durante a leitura, sem comando visível para pausar ou reduzir as animações. **| Reprodução:** permanecer parado por mais de cinco segundos; [registro da reprodução e controles](/tmp/banca-usuario-mais-velho/motion.json). **| Correção sugerida:** oferecer um controle acessível de pausa ou movimento reduzido no próprio site.

- **BAIXO | localhost:4100 — `.hero__scroll`, `.msg__meta` e `.etapa__texto` |** A orientação de rolagem tem **11 px**, o horário da conversa **12 px** e o corpo das etapas compactadas no desktop **15,2 px**, dificultando a leitura próxima. **| Reprodução:** visualizar sem ampliação; [tamanhos calculados](/tmp/banca-usuario-mais-velho/finalchecks.json). **| Correção sugerida:** ampliar legendas e preservar pelo menos 17 px nas explicações das etapas.

**Nada encontrado nas seguintes verificações, além dos achados acima:**

- **Compreensão inicial:** oferta de agentes no WhatsApp e CTA principal visíveis sem rolar nas duas larguras.
- **Cards de vidro:** amostras de Problema, Soluções e Contato passaram de 4,5:1; menor valor citado: **5,52:1**. Isso não garante todos os quadros do vídeo.
- **Movimento reduzido:** vídeos pausados, nenhuma cena presa e nenhuma animação por palavras; conteúdo principal, FAQ e formulário disponíveis. Testada também a alteração da preferência com a página aberta.
- **Zoom e navegação:** em 720×450, com DPR 1 e 2, não houve rolagem horizontal nem corte nas seções verificadas. Menu completo, links com 48 px de altura, Tab e Escape funcionaram. CSS `zoom: 2` também não produziu overflow horizontal.
- **Formulário mobile:** labels claros, `type="tel"`/`inputmode="tel"`, máscara brasileira, erros compreensíveis e foco no primeiro campo inválido. Botão alcançável inclusive em 390×450. O envio sintético gerou a URL esperada; a navegação externa foi interceptada. Teclado físico de celular não foi verificado.
- **FAQ:** abertura por Enter e resposta visível.

Contraste medido por luminância relativa dos pixels do fundo, ocultando apenas o texto em memória. Nenhum arquivo do site foi alterado; servidor preservado. [Relatório completo e método](/tmp/banca-usuario-mais-velho/RELATORIO.md).