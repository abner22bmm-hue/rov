# Banca rodada 1 — Usuário mais velho

## Resumo
O hero se entende sem rolar, os botões parecem botões (alvos ≥ 44 px), o formulário no celular é bom (labels visíveis, teclado de telefone, erros claros) e o zoom de 200% não quebra nada de relevante. Mas o contraste do texto sobre o fundo falha de forma real em vários pontos de rolagem (hero ao sair, módulos, problema, e quase tudo no modo movimento reduzido), e a letra secundária é pequena (11,7 a 13 px).
Medição: texto escondido, foto da caixa de cada linha de texto, cor mais clara (percentil 95) atrás dele, 1440×900 e 390×844, rolagem de 350/450 em 450 px, só texto com opacidade > 0,9. Rascunhos em `/tmp/claude-0/.../scratchpad/contrast.js`; evidências em `qa/banca/rodada-1/usuario-mais-velho/`.

## Achados

### 1. ALTO — Hero: ao começar a rolar, o texto fica escuro sobre halo escuro (quase invisível)
- Em ~450 px de rolagem (desktop e celular) a faixa do header fica clara e o texto do hero muda para azul-marinho, mas o halo atrás continua azul escuro. "Quem lidera,", o parágrafo e o botão "Falar com nosso agente agora" ficam ilegíveis.
- Medido: título 1,62:1 (86 px), parágrafo 1,77:1, botão secundário 1,99:1 (desktop) e 1,82:1 (celular), "(abre em nova aba)" 1,8–2,3:1.
- Reproduzir: abrir a página, rolar para y=450 (`rovMotor.lenis.scrollTo(450,{immediate:true})`).
- Evidência: `c-desk-450.jpg`, `c-mob-450.jpg`.
- Correção: a troca de cor do texto e a do halo/header precisam acontecer juntas (mesmo limiar de rolagem), ou o texto do hero deve sumir (fade) antes de a cor mudar. Verificar o código que alterna o tema do hero/header.

### 2. ALTO — Seção Módulos (saída) e Problema (entrada): texto branco sobre céu claro ou vidro cinza translúcido
- y≈9000 (desktop): link "Quero ver qual combina com meu negócio → Agendar diagnóstico" 1,38–1,63:1 (praticamente some sobre o céu); parágrafo "Comece pelo atendimento…" 2,17:1 (e fica meio escondido sob o header); textos dos cards 3,0–4,2:1. No celular, y≈8550–9000: 2,2–3,9:1.
- y≈4500 (entrada de Problema): título "Seu cliente chamou às 21h47." 2,34:1 desktop e 1,75:1 celular (y 4050); cards de vidro cinza com texto 17 px: 2,8–3,4:1; "visto há 14 h" 3,3:1.
- Evidência: `c-desk-9000.jpg`, `c-desk-4500.jpg`, `c-mob-4050.jpg`, `c-mob-6750.jpg`.
- Correção: vidro dos cards mais escuro (≥ 35–45% de escuro) enquanto o vídeo estiver claro; o link-texto do rodapé da seção vira botão ou ganha fundo; halo atrás de títulos/parágrafos soltos mais forte nas transições.

### 3. ALTO — Modo `prefers-reduced-motion`: texto branco sobre azul-claro (placeholders S5–S9), 1,5 a 2,9:1
- As imagens ficam paradas (ok) e não há vídeo de scroll, mas nos keyframes claros o texto sem vidro falha: "Quem constrói o seu agente é quem atende você" e "Abner" 1,6–2,1:1, "Fundador da ROV" 1,65:1; "30 minutos, sem compromisso…" 2,4–2,7:1 (desktop), 2,85:1 (celular); respostas do FAQ 1,5–2,1:1; "Prefere falar direto?" ~1,6:1; vidro dos cards de FAQ cinza-azulado claro.
- Também há emenda dura (borda reta) entre keyframes em y≈395 da tela, sem fade visível, em desktop.
- Evidência: `rm2-desk-8500.jpg`, `rm2-desk-10500.jpg`, `rm-desk-contato.jpg`, `rm-mob-inicio.jpg`. Caveat: parte das amostras por rolagem pode pegar o fade entre imagens; os dois casos acima foram confirmados a olho em repouso.
- Correção: em modo reduzido, aplicar um véu azul-escuro por seção (ou vidro mais opaco) para garantir 4,5:1 independentemente do keyframe. Hoje o véu só existe com o halo localizado.

### 4. ALTO (conversão/leitura) — Letras pequenas demais para quem enxerga mal
- Medido em px reais (iguais nos dois viewports): rótulos "CAP. 0X — …" 13 px (monoespaçada, caixa-alta, espaçada, fina), "Linha 1/2/3" 13 px, "Para:" 13 px, "visto há 14 h" 13 px, "role para ver como" 13 px, números 01–05 12 px, "21:47" 12 px, "Agentes de IA no WhatsApp" (a frase que diz o que a ROV faz) 13 px mono, sobre as letras gigantes "ROV" e com 4,3:1 a 1,8:1 de contraste. Texto de corpo é 16–17 px (no limite; 18–20 px seria mais confortável). Rodapé e nota de privacidade 16 px.
- Pior caso: a linha "Agentes de IA no WhatsApp" é o que explica o negócio e está em 13 px; o título "Quem lidera, chega primeiro." sozinho não diz o que a ROV vende (o parágrafo abaixo, em 20 px, diz).
- Correção: mínimo de 16 px para rótulos e 18 px para corpo (`tokens.css`), kicker do hero ≥ 16 px e fora da área da marca-d'água "ROV", e tirar a caixa-alta espaçada ou aumentar o peso.

### 5. MÉDIO — Teclado: Tab pula o FAQ e o formulário
- Com Tab a partir do topo, o foco vai de "Agendar diagnóstico" (seção Pra quem) direto ao rodapé: as perguntas (`summary`) e os campos do formulário e o botão enviar estão com `visibility: hidden` enquanto a seção não está ativa (visto no DOM: `INPUT#contato-nome … vis=hidden`). Só se chega ao formulário apertando Enter num "Agendar diagnóstico" (rola até `#contato`); depois dele o foco vai para `body` (aparece "Pular para o conteúdo" de novo) mas o próximo Tab cai no primeiro campo.
- Foco visível é excelente: contorno laranja 3 px + anel branco em todos os links/botões.
- Reproduzir: Tab repetido de `/` até o fim. Evidência: saída do teste (28 paradas, nenhuma `summary` ou `input`); `kb-0.jpg…kb-36.jpg`.
- Correção: não usar `visibility:hidden` em seções fora de vista sem rolar quando o foco entra (ouvir `focusin` e rolar/ativar a seção), ou manter `visibility` visível e só reduzir custo de pintura; mover o foco para o `h2` da seção alvo ao ativar âncora.

### 6. MÉDIO — "perguntar" em letra cursiva fina, laranja sobre caixa branca
- No título do FAQ ("Antes de você *perguntar*.") a palavra de destaque é em script fino. Legibilidade ruim para quem tem visão reduzida (`desk-perguntas-0.15.jpg`).
- Correção: usar a mesma fonte do título com destaque em negrito.

### 7. MÉDIO — Movimento
- O filme controlado pelo scroll é suave e a andorinha acompanha a rolagem; não notei zumbido ou tremor. Incomoda pouco. Pontos: nuvens de pontinhos (placeholders) no topo de várias seções ficam "salpicadas" e distraem sem ajudar o texto; e o chip "role para ver como" fica sem fim de frase ("…como" cortado) e com seta, o que confunde (`copy.ts:29`).
- Correção: completar o texto (por ex. "role para ver como funciona") ou usar "Role para baixo"; reduzir a opacidade dos pontinhos sob texto.

### 8. MÉDIO — Texto das FAQs e de alguns cards logo abaixo de AA em repouso
- FAQ (resposta aberta) 17 px: 4,1–4,3:1 em desktop (y≈21150) e celular (y≈23850); cards de A ROV 4,1–4,3:1; "Abner" (prova) 3,0:1; "CAP. 04 — SOLUÇÕES" 4,4:1; "Usamos seus dados…" (celular, rolagem 26550) < 4,5 em alguns pontos.
- Correção: subir a opacidade do vidro/halo dessas seções em ~10 pontos.

### 9. BAIXO — Formulário
- Bom: labels sempre visíveis (17 px, negrito), campos de 52 px, botão de 55 px, `type=tel` + `inputmode=tel` (teclado numérico), máscara automática "(34) 99999-8888", erros em texto claro e com o borda laranja (`mob-form-erro-parcial.jpg`).
- Detalhes: (a) a mensagem de erro do WhatsApp aparece duas vezes (sob o campo e de novo no rodapé do cartão, `role=status`); (b) o divisor de três "✦ ✦ ✦" entre o último campo e o botão (11,7 px) parece sujeira, sem função; (c) o campo "O que sua empresa vende?" não tem exemplo/placeholder.

### 10. BAIXO — Zoom de 200% (720×450 e 195×422)
- Sem rolagem horizontal e sem cortes de texto nas seções testadas (`z-desk-*.jpg`, `z-mob-*.jpg`). Único defeito: em 195 px de largura o botão "Falar com a ROV" do header quebra em 3 linhas e estoura a altura do header (`z-mob-contato.jpg`); em 320 px não ocorre.

## O que está bom
- Hero entende-se sem rolar: título, parágrafo de 20 px dizendo "agentes de inteligência artificial … no WhatsApp", dois botões grandes (laranja cheio 55 px de altura e contorno).
- Botões parecem botões: laranja cheio ou contorno, 44–55 px de altura em todo o site; nav do header com 44 px.
- Foco de teclado muito visível e consistente; link "Pular para o conteúdo".
- Formulário no celular: labels, teclado numérico, máscara, mensagens claras, nome/telefone/negócio com `autocomplete`.
- Sem erros no console em desktop e celular; sem preço; sem rolagem horizontal.
- Modo reduzido: mostra imagens paradas, sem vídeo de scroll (só 3 requests em `frames/`), layout íntegro.
