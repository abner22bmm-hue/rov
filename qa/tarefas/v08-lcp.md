# Volta 08 · LCP do celular (avaliação Fable, item 5) — só desempenho, nada visível muda

## Problema
O LCP do celular (Lighthouse, mediana de 3 rodadas) é **3.503 ms**, acima da meta de 2,5 s do `docs/MOTION.md`.

O elemento LCP é o `span.rov-camadas__texto`, o "ROV" gigante do hero, que o efeito `src/scripts/effects/rov-layers.ts` cria por JS. Hoje ele espera duas coisas, em sequência:
1. `src/pages/index.astro` só chama `iniciarEfeitos()` depois de `iniciarMotor()` terminar (`void iniciarMotor().finally(() => void iniciarEfeitos())`). O motor busca o manifest antes.
2. `src/scripts/effects/index.ts → montar()` faz o `await import()` de cada efeito **um depois do outro**, e o `rov-layers` é o 3º da lista.

Além disso, a fonte do ROV (Cormorant Garamond 300) não tem preload. Só a fonte do título tem, em `src/layouts/Base.astro`.

## O que fazer (sem nenhuma mudança visível, de ordem de inicialização ou de comportamento)
1. **`src/scripts/effects/index.ts`:**
   - Exporte uma função `precarregarEfeitos()` que dispara já os `import()` de todos os efeitos cujo seletor existe na página, guardando as promessas.
   - `montar()` passa a usar essas promessas, importando em paralelo, mas continua chamando `init()` **na mesma ordem do array `registros`**: a ordem de init importa, porque `entradas` precisa vir antes.
   - Mantenha a proteção de geração (`pararEfeitos()` durante o import) e o `try/catch` por efeito.
   - Chamar `precarregarEfeitos()` mais de uma vez não duplica nada.
2. **`src/pages/index.astro`:** só na linha do script que liga motor e efeitos, chame `precarregarEfeitos()` antes de `iniciarMotor()`. Os efeitos continuam sendo **inicializados** depois do motor, como hoje; só os imports começam antes.
3. **`src/layouts/Base.astro`:** preload da Cormorant Garamond 300 (subconjunto latin, woff2), **só quando `preloadHero` existir** (página inicial). Use o mesmo padrão do `fonteTitulo` que já existe. Ache o arquivo certo em `@fontsource/cormorant-garamond`, com o mesmo subconjunto e peso que o CSS realmente usa. Não mexa em `font-display` nem nas outras fontes.

## Arquivos que você pode editar (e só estes)
`src/scripts/effects/index.ts`, `src/pages/index.astro` (só o `<script>` que importa motor e efeitos), `src/layouts/Base.astro`.

## Critério de pronto
- `npm run build` sem erro e sem aviso novo; `npm run check` com 0 erros, 0 avisos e 0 hints.
- No HTML gerado (`dist/index.html`) aparece o `<link rel="preload" as="font">` da Cormorant 300 latin, apontando para um arquivo que existe em `dist/_astro/`.
- `dist/privacidade/index.html` NÃO tem esse preload.
- Não faça commit. O orquestrador mede no navegador, que o seu sandbox não abre.

## Relatório
Arquivos alterados, o que mudou e por quê (curto), saída de build e check.
