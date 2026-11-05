Rodada 2 concluída em celular e desktop, incluindo movimento reduzido, zoom e formulário.  
B1 e B3 se mantiveram nos testes; B2 continua parcialmente presente no celular.  
**Contagem: GRAVE 0 | ALTO 1 | MÉDIO 1 | BAIXO 1.**

- **ALTO | `/#problema` e `/#a-rov`, `.cena--mobile-topo`, 390×844 |** A âncora direta deixa partes importantes invisíveis: “Ninguém respondeu.”, “Em segundos.” e mensagens do cliente ficam com `opacity:0`. **| Reprodução:** abrir cada endereço e aguardar quatro segundos; rolar mais revela o conteúdo. No desktop, funciona. [Captura](/tmp/banca-usuario-mais-velho/direct-390-problema-before.png) e [medições](/tmp/banca-usuario-mais-velho/mobile-anchors.json). **| Correção sugerida:** incluir os percursos móveis no destino final das âncoras; a condição em `cenas.ts:282` considera somente `.cena--ativa`.

- **MÉDIO | `/`, `.header__menu`, 390×844 com CSS `zoom:2` |** O menu fica fora da tela, entre x=398,86 e 441,89; o documento alarga para 458 px. **| Reprodução:** aplicar CSS zoom de 200%, disparar resize e tentar clicar no menu; Playwright falha por estar fora da viewport. [Captura](/tmp/banca-usuario-mais-velho/css200-mobile-inicio.png). **| Correção sugerida:** adaptar o header ao espaço disponível, reservando área para o menu. O teste equivalente em **720×450 passou**; este achado é específico da simulação por CSS.

- **BAIXO | `/#contato`, `form .nota a`, 1440×900 |** “Política de privacidade” tem alvo de aproximadamente **179×21 px**, abaixo dos 44 px pedidos. **| Reprodução:** medir seu `getBoundingClientRect()`; [evidência](/tmp/banca-usuario-mais-velho/audit.json). **| Correção sugerida:** ampliar a área acionável para pelo menos 44 px de altura.

**Nada novo encontrado nas demais verificações**, descontados os itens já conhecidos:

- **Compreensão inicial:** oferta de agentes no WhatsApp e botão de diagnóstico visíveis sem rolar.
- **Contraste B1:** em 14 quadros por largura, menores contrastes amostrais de **6,49:1** no subtítulo, **4,51:1** em “primeiro.” e **13,15:1** no botão secundário. Pôsteres reduzidos também passaram nas amostras.
- **B3 e movimento reduzido:** trocar a preferência em três posições restaurou o hero; vídeos pausados, nenhuma cena presa e conteúdo disponível.
- **Zoom 720×450, DPR 1 e 2:** sem corte horizontal; menu, Tab, Escape e FAQ utilizáveis.
- **Formulário:** labels claros, teclado telefônico configurado, máscara e erros compreensíveis; envio alcançável em 390×450. Navegação externa interceptada, sem enviar contato.

[Relatório completo, método e evidências](/tmp/banca-usuario-mais-velho/RELATORIO.md). Repositório intacto e servidor preservado.