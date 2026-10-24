# DESIGN-QA — ROV site (main @ fe87204)

Independent visual QA, 2026-10-24. Build: `npm run build`, served with `astro preview --port 4340`, captured with headless Chrome (puppeteer-core, temp profile) at 375 / 1440 for all 16 pages (+768 on Home, 320 for overflow, 834–1024 for the header), mobile menu open, hero video at t = 2 / 5 / 8 s. Section photos absent on purpose (SVG fallback judged as such). No amber text on light and no gradients found. Hero legibility over the video is fine at both 375 and 1440 on every sampled frame.

Format: **page · viewport** — problem → fix.

## P1 — must fix

1. **Legal pages · 320 / 375 — horizontal page overflow.** `/legal/politica-de-privacidade/` renders 580 px wide at 375 (text cut off on the right, TOC too); `/legal/politica-de-cookies/` and `/legal/exclusao-de-dados/` overflow at 320, and exclusão by 1 px at 375. Cause: `.legal` is `display: grid` with an implicit `auto` track below 64rem, so the min-content width of the tables (563 px) widens the column. Fix in `src/pages/legal/[slug].astro`:
   ```css
   .legal { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem; }
   ```
   (Keep the existing `16rem minmax(0, 1fr)` at ≥64rem.) Tested in the browser: scrollWidth = viewport on all three pages at 320 and 375, and the tables now scroll inside `.tabela` as intended.

## P2 — should fix

2. **All pages · ≤52rem — mobile menu.** (a) When the menu opens, the bar jumps about 16 px up: the logo and the button lose their vertical centring because `.topo__barra` wraps and `min-height` no longer centres the first row. (b) The icon turns into a single line and the label still says "Menu", which reads like a broken icon and gives no "close" cue. (c) On Home the panel ends flush over the hero, with the H1 cut off just below it. (d) The links are indented 6 px from the logo's left edge. Fix inside `@media (max-width: 52rem)`:
   ```css
   .topo__barra { min-height: 0; }
   .marca, .js .menu-botao { margin-block: 1rem; }            /* 44 + 32 = 76px in both states */
   .menu a:not(.botao) { padding-inline: 0; }
   .topo--sobre-hero:has(.menu.aberto) { min-height: 100svh; } /* the panel covers the hero */
   .menu-botao[aria-expanded='true'] .menu-botao__icone { border: 0; }
   .menu-botao[aria-expanded='true'] .menu-botao__icone::before,
   .menu-botao[aria-expanded='true'] .menu-botao__icone::after { content:''; position:absolute; left:0; top:50%; width:100%; height:1.5px; background:currentColor; transform:rotate(45deg); }
   .menu-botao[aria-expanded='true'] .menu-botao__icone::after { transform:rotate(-45deg); }
   ```
   In `Cabecalho.astro` `definir()`, also swap the button text between "Menu" and "Fechar" (wrap the word in a `<span>`).

3. **/agentes/atendimento-whatsapp/ · all — two dark sections in a row.** "Implantação em até 21 dias…" (`.noite`) sits directly on the dark Chamada and then the dark footer: at 1440 that is about 270 px of doubled padding split by a hairline, and at 375 about 1,400 px of uninterrupted graphite. Fix: change the section to `class="secao implantacao dia-2"` and delete the `.implantacao + :global(.chamada)` rule. The page then reads papel → dia-2 → noite, like the solution pages.

4. **All interior pages · ≥60rem — empty right half of the dark Abertura.** Every interior header is a slab with left-aligned text and nothing in the right 55%. It is the most "template" moment on the site. Echo the 404 door (an outline, i.e. a closed door) so the lit amber door stays reserved for the Chamada at the bottom ("luz acesa" as the page's payoff). In `global.css`:
   ```css
   @media (min-width: 60rem) {
     .abertura { position: relative; overflow: hidden; }
     .abertura::after { content:''; position:absolute; bottom:0; right:max(var(--margem), (100% - var(--largura)) / 2);
       width:clamp(7rem, 10vw, 9.5rem); height:clamp(10rem, 15vw, 13.5rem);
       border:2px solid rgb(179 168 148 / 0.45); border-bottom:0; border-radius:999px 999px 0 0; }
   }
   ```

5. **All pages · ≥60rem — the Chamada door floats.** The amber arch (`.chamada__porta`) hangs in mid-air, vertically centred, with no ground, so it reads as a placeholder block. Stand it on the footer line so it becomes a lit doorway:
   ```css
   @media (min-width: 60rem) {
     .chamada { padding-bottom: 0; }
     .chamada__grade { align-items: end; }
     .chamada__grade > .pilha { padding-bottom: var(--secao); }
     .chamada__porta { align-self: end; width: clamp(9rem, 12vw, 12rem); height: clamp(13rem, 20vw, 18rem); }
   }
   ```

6. **Home · all — "Três caminhos" cards give no sign that they are links.** The whole card is clickable through `h3 a::after`, but titles have no underline, arrow or button until hover, and on touch there is no hover. Add a visible cue at the end of each card in `index.astro`: `<span class="solucao__ir" aria-hidden="true">Conhecer →</span>` styled `font-weight:600; color:var(--ambar-escuro); margin-top:auto;`. Alternatively, underline the `h3 a` by default (`text-decoration-color: var(--linha-clara)`).

7. **Several pages · 375 / 1440 — numbers split from their units.** "Implantação em até 21 / dias" (agent page H2, both viewports) and "atende 24 / horas" (/solucoes/ lead, 1440). Use a no-break space: `21&nbsp;dias` in `agentes/[slug].astro:113`, `24 horas` in `solucoes/index.astro:21`, and the same for "8 dias", "15 dias" and "2 dias úteis". For the legal markdown, add one pass in `legal.ts`: `html.replace(/(\d)\s(dias|horas|meses|anos)/g, '$1&nbsp;$2')`.

8. **Home hero, Chamada, Contato, interior headers · 375 — stacked CTA pairs have unequal widths.** The buttons stack at 259 px and 203 px wide, which looks unresolved right above the fold. In `global.css`: `@media (max-width: 30rem) { .acoes > .botao { flex: 1 1 100%; } }`.

9. **Legal pages · 1440 — tables crushed into the 44rem prose column.** The 5-column tables wrap to 1–2 words per line ("Por quanto / tempo"), even though the grid column is about 55rem wide. Put it in `global.css`, not in the scoped style of `[slug].astro`, because the prose is injected with `set:html`:
   ```css
   @media (min-width: 64rem) { .legal .prosa { max-width: none; } .legal .prosa > :not(.tabela) { max-width: 44rem; } }
   ```

10. **Legal pages · 375 — the TOC pushes the content down by about 800 px.** Privacy shows 18 underlined links before the first paragraph. Render the TOC as `<details class="sumario" open><summary>Nesta página</summary>…</details>`, with a 2-line inline script that removes `open` when `!matchMedia('(min-width:64rem)').matches`. Also drop the default underline on `.sumario a` (`text-decoration:none`, underline on hover/focus): 18 underlined links read as noise at 1440 too.

11. **/agentes/ + agent page · all — regência error in the lead.** "Responde os seus clientes a qualquer hora…" should be "Responde **aos** seus clientes a qualquer hora…" (`content/agents.json:8`, `resumo`; it appears as the H1 lead and in the card).

12. **/solucoes/site-e-agente/ · all — heading does not match its content.** "Prazo e pagamento" sits over Contrato / Construção / Condição, with no deadline and no payment. Add a prop `condicoesTitulo = 'Prazo e pagamento'` to `PaginaSolucao.astro:93` and pass `"Contrato e condições"` from `site-e-agente.astro`.

13. **/contato/ · all — same number listed twice.** "WhatsApp (34) 99997-3777" and "Telefone (34) 99997-3777" are two large serif entries back to back, which looks like a mistake. Merge them into one "WhatsApp e telefone" item with the number once and two small actions ("Conversar" → wa.me, "Ligar" → tel:).

14. **/agentes/atendimento-whatsapp/ · ≥72rem — orphan card.** "O que ele faz" has 7 items in 3 columns, so "Painel de controle" sits alone on the last row. Either merge it into "Manda relatórios ao dono", or let it span the row as a closing line:
    ```css
    @media (min-width: 72rem) { .capacidade:last-child:nth-child(3n+1) { grid-column: 1 / -1; display:grid; grid-template-columns: 1fr 2fr; gap: 0 clamp(2rem,4vw,4rem); } }
    ```

## P3 — polish

15. **FAQ, principles, capabilities, facts · 375 / 768 — single-word last lines.** Examples: "Quando os 21 dias começam a / contar?", "…incluído na / mensalidade?", "Acompanhamento depois da / entrega" (Sobre), "Passa para um humano no mesmo / número", and the facts at 768 ("Cerca de 8 dias / após a entrada e os / materiais"). Add `text-wrap: balance` to `.pergunta summary`, `.principio dt`, `.capacidade dt` and `.fato dd`. Also start the 3-column `.fatos` at 60rem instead of 48rem.

16. **Footer · all.** (a) No logo, only a small grey "ROV" label: use the same `logo('on-dark')` image as the header. (b) 13 links are all permanently underlined in amber, which feels busy for a calm brand: `.rodape li a { text-decoration: none } .rodape li a:hover { text-decoration: underline }`. (c) "…Uberlândia-MG, CEP / 38.405-026" breaks between CEP and the number (1440 footer; Contato at 375): `config.enderecoCompleto.replace('CEP ', 'CEP ')`. (d) On mobile it is about 1,000 px tall: below 52rem set `.rodape__grade { grid-template-columns: 1fr 1fr } .rodape__empresa { grid-column: 1 / -1 }` so the two navs sit side by side.

17. **Home and inner pages · 768 — tablet measure.** Single-column text runs to about 100 characters per line ("Rov quer dizer…", the problem list), and the 16:10 illustrations go full width at 710×444, mostly empty graphite. Below 60rem: `.duas-colunas > .pilha { max-width: 40rem } .figura { max-width: 36rem }`.

18. **Sobre "Como trabalhamos", solution "Perguntas comuns" · 1440 — empty left columns.** The left column leaves 600–1,000 px of blank space beside the long right column. Home "Como funciona" and solution "Como é o processo" are already `position: sticky`. Apply the same rule (`position: sticky; top: 2rem` at ≥60rem) to these two heads for consistency.

19. **Sobre · 1440 — Visão and Missão look mismatched.** The two columns are side by side at 42 px and 26 px (and Fraunces' optical sizing makes the smaller one look bolder), so it reads as an error rather than a hierarchy. Either stack them (Visão full width and large, Missão below at `--t-3`), or set both to `font-size: clamp(1.5rem, 1.3rem + 1vw, 2.125rem)`.

20. **Links and buttons · various.** (a) `.link-seta` ("Ver o processo de cada solução", "Conhecer a ROV") has no arrow despite its name: add `.link-seta::after { content: '→'; margin-left: .4em; }`. (b) The 404 "Conversar no WhatsApp" button is the only one without the chat icon: add `<Icone nome="conversa" />`. (c) "Outros documentos" (end of each policy) shows both a text underline and a border line under every item: `.outros a { text-decoration: none }`, keep the border.

21. **Home · 1440 — two identical amber CTAs in the first view.** The header pill and the hero pill ("Conversar no WhatsApp") compete. On the hero page only, render the header CTA as outline: `.topo--sobre-hero .menu .botao--ambar { background: transparent; color: var(--papel); border-color: currentColor; }`.

22. **Copy consistency (pt-BR).** (a) Agent deadline wording varies: Home says "do recebimento dos materiais e acessos até…", while /solucoes/ and the facts say "dos acessos até…" (`solucoes/index.astro:23`, `agente-de-ia.astro:63`). Use the Home wording everywhere. (b) "Passa para um humano" (agents.json:31) clashes with "uma pessoa", used everywhere else: change it to "Passa para uma pessoa da equipe". (c) "Agente de Atendimento no WhatsApp" is in Title Case, but every other heading is in sentence case: use "Agente de atendimento no WhatsApp" unless it is a registered product name. (d) Demo footer: "**E no dia seguinte.** Resumo para o dono, na manhã seguinte" says the same thing twice. Use "**Na manhã seguinte.** Resumo para o dono: conversas da noite…". (e) Home H2 breaks "Rov quer / dizer abundância." at 375: write `Rov quer&nbsp;dizer abundância.`, and consider `<em>Rov</em>`, as on Sobre.

23. **Legal typography · 1440.** "e-mail" breaks at the hyphen ("…telefone ou e- / mail", privacy summary). In `legal.ts`, wrap it: `html.replace(/\be-mail\b/gi, m => '<span style="white-space:nowrap">'+m+'</span>')`. Straight quotes in the body ("Exclusão de dados", "aceito", in `content/legal/*.md`) should be typographic: “Exclusão de dados”.
