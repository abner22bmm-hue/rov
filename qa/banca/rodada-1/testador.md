Testes concluídos; formulário e navegação principal funcionam.  
Performance: 87 no mobile e 99 no desktop; meta ≥ 85 atingida.  
**Achados: 0 GRAVE · 1 ALTO · 3 MÉDIO · 0 BAIXO.**

- ALTO | [Hero.astro:75](/home/user/banca-testador/src/components/sections/Hero.astro:75), 390/1440 px | Subtítulo e botão secundário perdem legibilidade sobre o filme: contraste medido de 1,25:1 e 1,04:1, respectivamente, abaixo de 4,5:1. [Medições](/tmp/banca-testador/contraste/contraste.json), [captura](/tmp/banca-testador/contraste-hero-1440.png) | Abrir a página no topo nas larguras indicadas | Ajustar cores, posicionamento ou fundo local para garantir AA durante todo o loop.
- MÉDIO | [Header.astro:206](/home/user/banca-testador/src/components/ui/Header.astro:206), `.header__nav a`, 1440 px | Links brancos ficam abaixo de AA na transição; “Perguntas” chegou a 2,29:1. [Captura](/tmp/banca-testador/contraste-header-1440-y300.png) | Rolar até aproximadamente 300 px | Garantir contraste ≥ 4,5:1 no cabeçalho também durante as transições.
- MÉDIO | [legal.ts:21](/home/user/banca-testador/src/lib/legal.ts:21), `/privacidade/` | Oito links apontam para seis âncoras inexistentes; os títulos gerados não possuem IDs. [Evidência](/tmp/banca-testador/ancora-privacidade.json) | Clicar em “Como exercer seus direitos”: o endereço muda, mas a posição permanece em 1335 px | Gerar IDs nos títulos que correspondam às âncoras do Markdown.
- MÉDIO | `http://localhost:4100/`, `.rov-camadas__texto`, Lighthouse mobile | LCP de **3,32 s**, acima da meta de 2,5 s de `MOTION.md`. [Relatório](/tmp/banca-testador/lh-mobile.json) | Executar o comando Lighthouse mobile fornecido | Priorizar a renderização inicial do wordmark e reduzir inicializações e cálculos de layout na carga.

Os testes existentes tiveram estes resultados:

| Verificação | Resultado |
|---|---|
| `npm run test:pipeline` | 13/13; normalização, extração, áudio removido e idempotência |
| `scripts/qa.mjs` | OK; 26 capturas, nenhum erro de console, página ou requisição |
| `scripts/contraste.mjs`, posições 0/300/900 | 18 de 34 caixas abaixo da meta; achados agrupados acima |

Nos testes criados:

- **Links e SEO:** 62/70 passaram; as oito falhas correspondem às âncoras da política. Nos demais links, nada encontrado; externos tiveram somente o formato verificado, sem rede.
- **Formulário:** 13/13; nada encontrado em obrigatoriedade, espaços, telefone inválido, máscara, foco no erro e mensagem exata do WhatsApp nas três larguras. Destinos externos foram interceptados; nenhum contato foi enviado.
- **Responsivo e acessibilidade básica:** 94/94, mais 28/28 na verificação ampliada dos módulos. Nada encontrado nas amostras de 390/768/1440 px quanto a rolagem horizontal da página, sobreposições, cortes, labels, alt, referências ARIA, foco, menu e FAQ por teclado. Capturas inspecionadas.
- **SEO básico:** nada encontrado em title, description, Open Graph, canonical, h1 único e `lang`. `/sitemap.xml` retorna 404, mas o índice válido `/sitemap-index.xml` está declarado em `robots.txt` e lista as duas páginas.

Lighthouse **13.6.0**, executado sequencialmente, sem avisos:

| Medida | Mobile | Desktop |
|---|---:|---:|
| Performance | **87** | **99** |
| Acessibilidade | 100 | 100 |
| Boas práticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 3,320 s | 0,878 s |
| TBT | 245 ms | 11 ms |
| CLS | 0 | 0,000015 |
| FCP | 1,090 s | 0,303 s |
| SI | 2,418 s | 0,887 s |

Principais apontamentos: 4,1 s de trabalho na thread principal no mobile, reflows forçados, aproximadamente 27 KiB de JavaScript sem uso e CSS bloqueante com economia estimada de 150 ms. A nota automática de acessibilidade não detectou o contraste medido sobre o filme. Relatórios: [mobile](/tmp/banca-testador/lh-mobile.json) e [desktop](/tmp/banca-testador/lh-desktop.json).

Criei somente estes arquivos em `qa/tests/`:

- [links-seo.mjs](/home/user/banca-testador/qa/tests/links-seo.mjs)
- [formulario.mjs](/home/user/banca-testador/qa/tests/formulario.mjs)
- [responsivo-acessibilidade.mjs](/home/user/banca-testador/qa/tests/responsivo-acessibilidade.mjs)
- [helpers.mjs](/home/user/banca-testador/qa/tests/helpers.mjs)
- [run.mjs](/home/user/banca-testador/qa/tests/run.mjs)
- [README.md](/home/user/banca-testador/qa/tests/README.md)

Para rodar tudo:

```sh
node qa/tests/run.mjs
```

JSONs e capturas ficam em `/tmp/banca-testador/novos/`. A suíte retorna código 1 enquanto existirem as oito âncoras quebradas. Nenhum arquivo do site foi alterado; nenhum commit ou push foi feito; o servidor 4100 permanece ativo.