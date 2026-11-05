Contagem desta rodada: **0 GRAVE · 0 ALTO · 1 MÉDIO · 0 BAIXO**.  
B1 e B3 passaram; B2 ainda tem lacunas em cinco combinações de âncora e largura.  
Lighthouse: **89 mobile / 99 desktop**; meta mobile ≥85 atingida.

MÉDIO | `src/scripts/effects/cenas.ts:282`; `/#problema` e `/#a-rov` em 390/768 px, `/#pra-quem` em 1440 px | Abrir diretamente deixa partes do título e mensagens/itens com `opacity: 0`, mesmo após esperar | Abrir essas URLs em contexto novo; em `#pra-quem`, a posição permanece em y=41304, quando o fim da cena está em ≈42720; rolar ou navegar novamente revela o conteúdo | Tratar as cenas mobile e reaplicar o posicionamento da âncora após a reconstrução do layout.

Evidências: [print mobile](/tmp/banca-testador/confirm-390-problema-antes.png), [print desktop](/tmp/banca-testador/confirm-1440-pra-quem-antes.png), [medições mobile](/tmp/banca-testador/confirmacao-ancoras-mobile.json) e [medições desktop](/tmp/banca-testador/confirmacao-ancora-desktop.json). Classifiquei como MÉDIO porque há contorno por rolagem.

**Resultados dos testes**

- **Pipeline:** passou em 41,2 s, incluindo geração dos frames, remoção de áudio e idempotência.
- **QA existente:** 26 screenshots; nenhum erro de página, console ou requisição.
- **Links/SEO:** 62/70. As oito falhas são M9, já conhecido. Nada novo encontrado em title, description, Open Graph, canonical, h1, lang, robots e sitemap declarado. Externos verificados somente pelo formato.
- **Formulário:** 13/13; nada encontrado na validação, máscara, destino e mensagem exata do WhatsApp. Nenhum contato enviado.
- **Responsividade/acessibilidade:** 94/94; nada novo encontrado nas verificações de largura, cortes, sobreposição, labels, alt, foco, menu e FAQ. Prints revisados em 390, 768 e 1440 px.
- **Regressões novas:** 31/36. B1 **6/6**, B2 **16/21**, B3 **9/9**. O menor contraste amostrado de B1 foi 4,51:1; B3 restaurou todo o conteúdo auditado. `#solucoes` passou nas três larguras.
- **Contraste existente:** reencontrou M11; movimento reduzido passou 22/22. Sem novo achado.

[Resultados consolidados](/tmp/banca-testador/resumo-r2.json).

**Lighthouse 13.6.0**

| Medida | Mobile | Desktop |
|---|---:|---:|
| Performance | 89 | 99 |
| Acessibilidade | 100 | 100 |
| Boas práticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 3,32 s | 0,93 s |
| TBT | 200 ms | 21 ms |
| CLS | 0 | 0,000015 |
| FCP | 0,91 s | 0,25 s |
| SI | 2,60 s | 0,93 s |

Principais apontamentos: 4,7 s de trabalho na thread principal mobile, reflows forçados, cerca de 27 KiB de JavaScript não utilizado e CSS bloqueante com economia estimada de 130 ms. O LCP permanece próximo do já registrado em M15.

Relatórios: [mobile](/tmp/banca-testador/lh-mobile.json) e [desktop](/tmp/banca-testador/lh-desktop.json).

Criei [regressao-rodada2.mjs](/home/user/banca-testador/qa/tests/regressao-rodada2.mjs) e atualizei apenas [run.mjs](/home/user/banca-testador/qa/tests/run.mjs) e o [README](/home/user/banca-testador/qa/tests/README.md), preservando as suítes anteriores.

```sh
QA_OUT=/tmp/banca-testador/reexecucao node qa/tests/run.mjs
```

O comando retorna falha pelos casos documentados. Nenhum arquivo do site foi alterado; servidor preservado, sem commit ou push.