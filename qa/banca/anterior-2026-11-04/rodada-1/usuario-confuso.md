# Banca rodada 1 — Usuário confuso

## Resumo
Usei o site como dono de negócio apressado, em 1440×900 e 390×844 (toque), no build de `dist/` (preview local). Nada travou, o canvas nunca ficou vazio em 100 pontos de scroll, não houve erro de console e âncoras, voltar, recarregar e girar o celular se comportam bem. Sem achado GRAVE ou ALTO. Há 3 problemas médios (menu do celular, clique duplo no WhatsApp, flash branco na transição fio→campo) e alguns baixos.
Teste dos 5 segundos: passa. "Agentes de IA no WhatsApp" + "Quem lidera, chega primeiro." + dois botões claros. Detalhe: o hero não menciona "sites", só agentes.

## Achados

### MÉDIO 1 — Menu do celular não trava o scroll e o painel deixa o texto de trás aparecer
- O que aconteceu: com o menu aberto, um arrasto de dedo rolou a página por trás (scrollY 0 → 485 com `aria-expanded=true`). O painel é translúcido: "Contato" fica em cima do rótulo "✦ Agentes de IA no WhatsApp" do hero (texto sobre texto).
- Reproduzir: 390×844, tocar no hambúrguer, arrastar o dedo para cima. Ver o hero com o menu aberto.
- Evidência: `usuario-confuso/m-21-menu-open.jpg`; scrollY medido.
- Provável: `src/components/ui/Header.astro` (gaveta `#gaveta`). Fix: travar o scroll (`lenis.stop()` ao abrir, `start()` ao fechar) e dar fundo mais opaco ao painel. Fechar com Esc e tocar duas vezes funcionam.

### MÉDIO 2 — Clique duplo no botão "Falar com nosso agente agora" abre 2 abas
- Reproduzir: `dblclick` em `#inicio a` do WhatsApp. Resultado: 2 páginas novas. Quem dá duplo clique por hábito acaba com duas conversas/abas. (O dblclick no "Agendar diagnóstico" é inofensivo: só rola até o contato.) O botão de envio do formulário não foi testado com duplo clique depois de preenchido.
- Provável: `Botao.astro` com `externo`. Fix: pequeno debounce (~800 ms) nos links externos de WhatsApp e no submit.

### MÉDIO 3 — Flash branco total na transição fio (seção 2) → campo (S3)
- O que aconteceu: ao rolar rápido, a nuvem de meio-tom da saída do L2 enche a tela de branco puro por ~3 quadros (0,3 s) antes de aparecer o gramado. Com roda rápida o olho lê como "piscada". O texto da seção 2 já está sumindo, então não fica ilegível, mas o cabeçalho vira claro de repente.
- Evidência: `d-26-flash-branco.jpg` (quadros 8–9 de 10 fps), `d-25-video-contact.jpg`.
- Provável: `src/scripts/engine/transicao.ts` / `nuvens.ts`. Fix: limitar a opacidade máxima da nuvem (ex.: 0,85) ou usar um azul-claro em vez de branco puro; já está registrado como decisão de disfarce, então o problema é só a intensidade.

### MÉDIO 4 — Celular deitado (844×390): botões do hero ficam abaixo da dobra
- Evidência: `m-26-landscape-hero.jpg`; `top` do botão principal 439 px com `innerHeight` 401. O ROV gigante e o título comem a tela; a pessoa precisa rolar para achar "Agendar diagnóstico". A pílula "Falar com a ROV" do topo continua visível, então dá para falar com a ROV. A página adapta o layout e mantém a posição ao girar; ao voltar para retrato tudo volta (canvas 1266×585 ↔ 585×1266 sem pular).
- Fix: `@media (max-height: 500px)` no Hero reduzindo o ROV gigante e o título.

### BAIXO 5 — "role para ver como" termina no meio da frase
- Texto exato do SPEC (linha 46), mas lido sozinho parece cortado. Evidência: `d-00-hero`/`m-20`. Sugestão: "role para ver como funciona" (alterar SPEC e `copy.ts:29`).

### BAIXO 6 — Formulário: mensagem de erro repetida e foco no campo errado após clique duplo
- Enviar vazio mostra os 3 erros nos campos (bom, com labels e `aria-describedby`) e também repete "Diga como podemos te chamar." solta embaixo da nota de privacidade (`d-33-form-empty.jpg`). Com clique duplo, o foco terminou em "O que sua empresa vende?" e não no primeiro campo inválido. Telefone "123" é rejeitado com mensagem clara; letras são descartadas; 34999990000 formata para (34) 99999-0000. Sucesso: "Pronto! Abrimos o WhatsApp para você confirmar." (`d-36-form-ok.jpg`). Se o navegador bloquear a aba nova, a mensagem diz que abriu mesmo assim; vale um link de reserva ("Prefere falar direto? Chamar no WhatsApp" já existe logo abaixo, ok).

### BAIXO 7 — Três rótulos diferentes para falar com a ROV
- "Falar com a ROV" (topo, WhatsApp de contato), "Agendar diagnóstico" (formulário) e "Falar com nosso agente agora" (WhatsApp de demonstração). Cumpre o CLAUDE.md, mas um dono apressado pode não saber a diferença entre o 1º e o 3º. Pode ficar assim; só observação.

### Observação (não é defeito do site)
- Em screenshots do Playwright tiradas no meio de uma rajada de scroll, a página aparece deslocada ~120–150 px com uma faixa azul lisa em cima (`d-20-fastdown.jpg`, `d-24-repro0.jpg`). Verifiquei: `header.getBoundingClientRect().top` = 0 e a gravação de vídeo da mesma rajada (`d-25-video-contact.jpg`) não mostra o deslocamento. Artefato do screenshot headless, descartado.
- S5–S9 aparecem como azul liso com meio-tom (placeholder conhecido).

## O que está bom
- Rolagem em rajadas (roda e toque), zigue-zague e subir/descer rápido: sem travar, sem tela vazia (canvas medido a cada 250 px, nunca em branco), sem erro de console. Lenis alcança o destino depois da rajada.
- Âncoras fora de ordem e em sequência rápida (Contato → Como funciona → Perguntas) terminam certas (`#perguntas` a 1 px do topo); `#hash` direto, recarregar no meio e voltar/avançar mantêm posição.
- Entrada/saída da seção 2 e S9 → rodapé: texto legível, sem sobreposição; rodapé com navegação, CNPJ e e-mail.
- Girar o celular: reajusta canvas e layout sem pular; menu abre/fecha, fecha com Esc, fecha ao tocar num link e rola para o lugar certo.
- Formulário vazio/pela metade/telefone errado: mensagens claras em português, foco no primeiro erro, máscara de telefone.
- Hero entendível em 5 segundos, em desktop e celular.

Evidências em `/home/user/rov/qa/banca/rodada-1/usuario-confuso/`.
