# Relatório de Testes — Rodada 3 (Última Rodada)

A 3ª rodada da banca avaliou a estabilidade das correções B1–B4, a ausência de regressões e o comportamento completo do build servido em `http://localhost:4100` em 390, 768 e 1440 px.
Todas as correções anteriores (B1, B2, B3 e B4) seguram com firmeza: contraste de superfície no hero preservado, navegação por âncoras e gaveta mobile pousando com conteúdo totalmente opaco (≥0.95), e pouso recalculado pós-layout desktop estável sem saltos.
O Lighthouse mobile registrou nota 90 de Performance (superando a meta do projeto ≥ 85) e 100 em Acessibilidade, Melhores Práticas e SEO; nenhum defeito GRAVE ou ALTO novo foi introduzido.

---

## Contagem de novos problemas por severidade

- **GRAVE:** 0
- **ALTO:** 0
- **MÉDIO:** 0 novos (os itens conhecidos M1 a M20 permanecem idênticos e documentados em `qa/banca/melhorias-sugeridas.md`)
- **BAIXO:** 0 novos (os itens conhecidos L1 a L9 permanecem idênticos e documentados em `qa/banca/melhorias-sugeridas.md`)

---

## Problemas encontrados

**Nada encontrado.** Nenhum problema novo GRAVE, ALTO, MÉDIO ou BAIXO foi detectado nesta rodada.

### O que foi rigorosamente testado e verificado:
1. **Regressão de B1 (Contraste no Hero):** Amostragem de contraste nas linhas do título, subtítulo e botão secundário ao longo de 12 amostras do loop de vídeo e 2 do pôster estático nas três larguras (390, 768 e 1440 px). O menor contraste medido foi de 4,51:1 no destaque "primeiro.", 6,49:1 no subtítulo e 12,97:1 no botão secundário, todos cumprindo os requisitos WCAG AA (evidência em `/tmp/banca-testador/novos/B1-*-medidas.json`).
2. **Regressão de B2 e B4 (Navegação por Âncoras e Cenas Presas):**
   - **Menu Header Desktop (1440 px):** Cliques em `#solucoes`, `#como-funciona`, `#perguntas` e `#contato` levam à revelação com opacidade ≥ 0.95 de todos os títulos e elementos da cena.
   - **Gaveta Mobile (390 e 768 px):** Abertura do menu gaveta, acionamento dos 4 links de seção, fechamento automático da gaveta (`aria-expanded="false"`, `hidden`) e revelação completa do conteúdo (opacidade 1.0).
   - **Âncoras Diretas em Celular (`/#problema` e `/#a-rov`):** Abertura direta pousa no platô de `.cena--mobile-topo` com textos "Seu cliente chamou às 21h47. Ninguém respondeu." e "A ROV responde. Em segundos." 100% opacos, sem deslocamento ou oscilação após parada (y verificado constante após 1000 ms).
   - **Desktop `/#pra-quem`:** Pouso direto efetuado em y=42720 (> 42000), garantindo que a reconstrução final das alturas do layout foi aplicada e que os cartões e títulos estão perfeitamente visíveis e estáveis.
3. **Regressão de B3 (Movimento Reduzido Dinâmico):** Ativação de `prefers-reduced-motion: reduce` em y=1300, 6000 e 12000 e retorno a y=0 desativa o motor, remove as zonas presas (`scenes: 0`), restaura as palavras divididas (`splitWords: 0`) e exibe o hero com `opacity: 1` e `visibility: visible`.
4. **Formulário de Contato:**
   - Bloqueio de submissão vazia ou apenas com espaços, com foco automático no primeiro campo inválido (`#contato-nome`) e ativação de `aria-invalid="true"`.
   - Rejeição de números de WhatsApp inválidos (`009...`, `348...`, sequências repetidas `34999999999`).
   - Aplicação de máscara brasileira com suporte a DDI (+55 34 ... gerando `(34) 91234-5678`).
   - Geração correta da URL `https://wa.me/5534999999999` com a mensagem exata codificada conforme `SPEC.md`.
   - Limpeza do formulário e exibição da mensagem de sucesso no desktop sem duplicação de disparos.
   - Fallback funcional em `<noscript>` com link direto quando o JavaScript está desativado.
5. **Responsividade e Geometria:**
   - Testado em 390×844, 768×844 e 1440×900 px em modo normal e reduzido.
   - Zero overflow horizontal (`scrollWidth <= viewportWidth`).
   - Zero sobreposições indesejadas de caixas de texto ou controles.
   - Zero textos cortados por ancestrais com `overflow: hidden` ou `clip`.
6. **Acessibilidade Básica e Navegação por Teclado:**
   - 100% dos campos de entrada com `<label>` associado ou `aria-label`.
   - 100% das imagens com atributo `alt`.
   - Todos os IDs do documento são únicos; atributos `aria-labelledby`, `aria-describedby` e `aria-controls` apontam para IDs existentes.
   - Navegação por `Tab` com foco visível (`:focus-visible`) contido dentro da viewport.
   - Focus trap na gaveta móvel retém a navegação dentro do menu até o fechamento por `Escape`.
   - FAQ expansível por teclado (`Enter`) abrindo apenas uma resposta por vez.
7. **SEO Básico e Links:**
   - `lang="pt-BR"`, tag `<title>` e `<meta name="description">` válidos.
   - Open Graph completo (`og:title`, `og:description`, `og:url`, `og:image`, `og:locale`, `og:type`) e imagem de 1200×630 respondendo HTTP 200.
   - `<h1>` único na página.
   - `canonical` HTTPS consistente.
   - `robots.txt` permite indexação e aponta para o sitemap XML.
   - Sitemap XML cobre `/` e `/privacidade/` com status HTTP 200.
   - Links externos para `wa.me`, e-mail e telefone validados sintaticamente.

---

## Resultados dos Testes Executados

### 1. Testes de Pipeline e Mídia (`npm run test:pipeline`)
- **Status:** Aprovado (13/13 passos concluídos com sucesso em 20,4 s).
- Geração sintética de vídeo S5, extração de quadros desktop (192 WebP) e mobile (96 WebP), geração de keyframe fim (1920 e 960), descarte de áudio, geração e idempotência de `manifest.json`.

### 2. Inspeção Visual e Console (`scripts/qa.mjs`)
- **Status:** Aprovado (`ok: true`, evidência em `/tmp/banca-testador/existente/relatorio.json`).
- 26 capturas de tela geradas cobrindo desktop e mobile.
- Erros de console: 0.
- Avisos de console: 0.
- Erros de página: 0.
- Requisições falhas: 0.

### 3. Medição de Contraste do Header (`scripts/contraste.mjs`)
- **Status:** 34 medições realizadas (`/tmp/banca-testador/contraste/contraste.json`).
- As 10 ocorrências de contraste abaixo de 4,5:1 nos links do menu suspenso em y=0, 300 e 900 correspondem ao item já conhecido **M11** (fora do escopo desta rodada).

### 4. Suíte `qa/tests/`
- **`qa/tests/formulario.mjs`:** 13/13 testes aprovados (100%).
- **`qa/tests/responsivo-acessibilidade.mjs`:** 94/94 testes aprovados (100%).
- **`qa/tests/regressao-rodada2.mjs`:** 36/36 testes aprovados (100% — B1, B2, B3).
- **`qa/tests/regressao-rodada3.mjs`:** 17/17 testes aprovados (100% — B4).
- **`qa/tests/links-seo.mjs`:** 62/70 testes aprovados. As 8 falhas em âncoras da página `/privacidade/` correspondem exclusivamente ao item conhecido **M9** (`src/lib/legal.ts:21`).

---

## Métricas do Lighthouse

Auditorias realizadas contra o servidor de produção em `http://localhost:4100` via Chromium headless.

### Mobile (`--form-factor=mobile`)
- **Performance:** **90** / 100 *(Meta do projeto ≥ 85: APROVADO)*
- **Accessibility:** **100** / 100
- **Best Practices:** **100** / 100
- **SEO:** **100** / 100

| Métrica | Valor Mobile |
| :--- | :--- |
| **First Contentful Paint (FCP)** | 0,9 s |
| **Largest Contentful Paint (LCP)** | 3,4 s |
| **Total Blocking Time (TBT)** | 140 ms |
| **Cumulative Layout Shift (CLS)** | 0 |
| **Speed Index (SI)** | 2,5 s |

**Principais apontamentos no mobile:**
- *Largest Contentful Paint (3,4 s):* Elemento `.rov-camadas__texto` no hero com LCP ligeiramente acima de 2,5 s (já documentado como M15).
- *Trabalho na Main-thread (4,5 s) e Reflows:* Inicialização de GSAP, ScrollTrigger e Lenis na montagem inicial.
- *JavaScript não utilizado (~27 KiB):* Scripts auxiliares empacotados pelo Astro no bundle inicial.

---

### Desktop (`--preset=desktop`)
- **Performance:** **99** / 100
- **Accessibility:** **100** / 100
- **Best Practices:** **100** / 100
- **SEO:** **100** / 100

| Métrica | Valor Desktop |
| :--- | :--- |
| **First Contentful Paint (FCP)** | 0,2 s |
| **Largest Contentful Paint (LCP)** | 0,9 s |
| **Total Blocking Time (TBT)** | 20 ms |
| **Cumulative Layout Shift (CLS)** | 0 |
| **Speed Index (SI)** | 1,0 s |

---

## Arquivos de Teste Criados e Como Rodar

Todos os arquivos foram mantidos estritamente dentro de [`qa/tests/`](file:///home/user/banca-testador/qa/tests/):

### Arquivos criados / atualizados:
1. [`qa/tests/regressao-rodada3.mjs`](file:///home/user/banca-testador/qa/tests/regressao-rodada3.mjs): Suíte automatizada com 17 testes Playwright cobrindo a regressão de B4 (navegação por clique no menu desktop 1440 px, gaveta mobile 390 e 768 px com fechamento automático e conteúdo opaco, abertura direta em `.cena--mobile-topo` em `#problema` e `#a-rov`, e pouso reconstruído em `#pra-quem` > y=42000 com verificação de estabilidade contra oscilações de scroll).
2. [`qa/tests/run.mjs`](file:///home/user/banca-testador/qa/tests/run.mjs): Integrada a execução de `regressao-rodada3.mjs` no runner unificado da banca.
3. [`qa/tests/README.md`](file:///home/user/banca-testador/qa/tests/README.md): Documentação atualizada com as instruções de execução individual e coletiva da rodada 3.

### Como rodar:

Com o servidor de produção em execução em `http://localhost:4100`:

```bash
# Execução completa da suíte de testes (todas as rodadas):
node qa/tests/run.mjs

# Executar especificamente a regressão da rodada 3 (B4):
node qa/tests/regressao-rodada3.mjs

# Executar individualmente as outras suítes:
node qa/tests/links-seo.mjs
node qa/tests/formulario.mjs
node qa/tests/responsivo-acessibilidade.mjs
node qa/tests/regressao-rodada2.mjs

# Testes de pipeline e regressões visuais:
TMPDIR=/tmp/banca-testador npm run test:pipeline
node scripts/qa.mjs --no-serve --url http://localhost:4100 --out /tmp/banca-testador/existente
node scripts/contraste.mjs --url http://localhost:4100 --ys 0,300,900 --out /tmp/banca-testador/contraste
```
