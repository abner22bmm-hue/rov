#!/bin/bash
# uso: prompt-revisor.sh <t> <base> <sha completo> [nota extra]
t=$1; base=$2; sha=$3; s7=${sha:0:7}; extra=${4:-}
cat <<P
Revise a tarefa $t do despacho viagem-3d. Só leitura: não edite, não commite, não rode build (nem npm, nem checks, nem astro). Pode ler arquivos, rodar git (log, diff, show) e abrir imagens.

Leia /home/user/rov/docs/nuvem/briefs/$t.md, \`git -C /root/wt/$t diff $base..$sha\` (de binários, só nome e tamanho: use --stat ou --numstat para eles) e a evidência em /root/evid/$t/$s7/ (resumo.txt com os exit codes, NN-*.log com a saída de cada comando da Verification na ordem, escopo.txt, status.txt, debug.txt). O JSON do check está no log do check (o último NN-node-*.log). Abra com a ferramenta de imagem (Read) os prints listados no JSON do check: todos os que forem necessários para julgar cada critério, no mínimo um por tamanho de tela e um por momento-chave.

Cobre: contrato do brief; escopo idêntico ao "May change"; cada critério de aceite com prova; larguras 1440×900, 1366×768, 768×1024, 375×812 e 812×375; falhas (sem WebGL2, perda de contexto, GLB/arquivo que não chega, animação desligada antes e depois de carregar, sem JS); 3 ciclos de descarte voltando a zero, com ImageBitmaps fechados uma vez; controle negativo de cada medida; textos só do src/scripts/viagem/roteiro.js; paleta (grafite #17140F, âmbar #D9952B, âmbar escuro #8F5A12, off-white #F6F1E7, cinza areia #B3A894; robôs só preto, branco e âmbar; sem azul, roxo ou verde).

Ambiente: nuvem Linux sem GPU; a WebGL roda no SwiftShader. A rodada de GPU ausente por falta de placa (\`"gpu": "pulada: sem GPU"\` com ROV_SEM_GPU=1) não é achado, nem tempo de quadro do SwiftShader acima da meta da placa. Isso vira pendência do PC do usuário. Todo o resto vale.
$extra
Responda só com:
VEREDITO: PASS|FAIL
ACHADOS: um por linha, \`severidade (high|medium|low) | arquivo:linha | problema | ação\`
EVIDÊNCIA: o que você abriu e mediu.
P
