# PROMPTS — o que o Tony manda para o Claude Code

## Prompt noturno (rodar sozinho)

Cole na sessão do Claude Code em nuvem, com o repositório já contendo esta pasta:

```
Leia CLAUDE.md, docs/BRAND.md, docs/SPEC.md, docs/MOTION.md e docs/FASES.md, e olhe as imagens em referencias/mockups/ e assets/keyframes/.

Você vai trabalhar sozinho esta noite, sem mim acordado. Execute as fases 0 a 7 de docs/FASES.md, em ordem, seguindo as regras do "Modo noturno" do CLAUDE.md:
- não pare para me perguntar nada: decida, siga e registre em DECISIONS.md;
- ao fim de cada fase: build, verificação, screenshots, PROGRESS.md atualizado e commit;
- travou mais de ~30 min em algo: registre em BLOCKERS.md e siga para a próxima tarefa;
- os vídeos ainda não existem: use o modo placeholder (K0 e K1 já estão em assets/keyframes/);
- você orquestra e cuida do motor de scroll; distribua seções e efeitos isolados para o Codex (GPT 6.1 Sol nas tarefas difíceis, Terra nas simples), nunca dois agentes no mesmo arquivo;
- na fase 7, peça a um subagente que não escreveu o código para revisar tudo contra a SPEC e corrija o que ele achar.

Antes de começar, escreva em PROGRESS.md o seu plano em tópicos. No final, deixe em PROGRESS.md a seção "Para o Tony amanhã" com: o que ver primeiro, o que depende de mim (números de WhatsApp, CNPJ, vídeos, foto, cases) e os comandos para rodar o site.
```

## Prompts curtos (quando o Tony estiver acompanhando)

```
Leia CLAUDE.md e os arquivos de docs/ e me devolva um plano por fases. Não escreva código ainda.
```

```
Execute a fase N de docs/FASES.md. Ao terminar, me mostre as screenshots e pare.
```

```
Coloquei novos vídeos em assets/videos/. Rode npm run frames, confira as emendas entre os trechos no modo ?debug=1 e me diga se alguma emenda pula.
```

```
Preenchi src/config/site.ts com os números e o CNPJ. Confira todos os links de WhatsApp e o formulário de ponta a ponta.
```
