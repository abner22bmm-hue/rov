# assets/videos

Vídeos originais do fundo do site. **Só o Tony coloca arquivos aqui.** Nunca apagar nem sobrescrever.

## Ordem do filme e situação

| Ordem | Arquivo | Tipo | O que mostra | Chega em | Situação |
| --- | --- | --- | --- | --- | --- |
| 1 | `L0-hero-loop.mp4` | loop | 3 andorinhas paradas no quadro, batendo as asas, nuvens embaixo | 1. Hero | ✅ |
| 2 | `S1.mp4` | trecho | **13/11 (`S1-novo-1105.mp4`):** das nuvens à cidade ao pôr do sol, desce a uma rua de comércio e a andorinha pousa na placa de uma loja de portas fechadas (substitui a viagem inteira S1 + S1b + S2). 759 quadros, 50 fps, 15,18 s (áudio descartado). Uma placa de loja na rua tem letras sem sentido: é cenário do vídeo, não texto do site | 2. O problema | ✅ |
| — | `versao-anterior/v12b/S1.mp4`, `S5.mp4` | trechos | S1 anterior de 60 fps (`2 (3) editado1.mp4`, 838 quadros, 13,97 s) e S5 estendido de perfil (`S5-estendido-1105_1.mp4`, 433 quadros, 30 fps) | sem uso | guardados |
| — | `versao-anterior/v12a/S1.mp4`, `S5.mp4` | trechos | S1 v12a (`2 (3) editado.mp4`, 906 quadros) e S5 anterior (24 fps, 143 quadros; é o começo do S5 estendido: o quadro 160 do novo é igual ao último dele) | sem uso | guardados |
| — | `versao-anterior/v11/S1.mp4`, `S1b.mp4`, `S2.mp4` | trechos | Viagem antiga (mergulho nas nuvens, descida, pouso no fio) | sem uso | guardados |
| 3 | `L3-mesa-loop.mp4` | loop | **v12 fase 3:** a andorinha na mesa, ao lado do celular, cena clara (o fundo de "A ROV responde" e "Módulos"; aparece do branco e toca em loop) | 3. A ROV responde + Módulos | ✅ ligado |
| 4 | `S5.mp4` (quadros **0–240**) | trecho | **v13 (Briefing 2, 16/11):** `novos/S5-croqui-frontal.mp4` (24→30 fps, quadros 0–240, 8,03 s): croqui frontal centralizado → o papel rasga no centro → andorinha real sobre nuvens e floresta. Quadro 0 = fundo de "Como funciona"; emenda direta no quadro 240 | 4. Como funciona → rasgo | ✅ |
| 5 | `S5b` = o **mesmo** `S5.mp4`, quadros **240–480** (recorte por configuração em `motion.ts`) | trecho | **v13 (Briefing 2, 16/11):** `novos/S5b-voo-nuvens.mp4` (sem quadro 0 duplicado, 24→30 fps, 8,03 s): a andorinha vira de lado e voa para a direita sobre o mar de nuvens até o quadro 480 (limpo, antes do crossfade) | 5. Reativação + voo nas nuvens | ✅ (recorte) |
| 6 | `S6` = o **mesmo** `S5.mp4`, quadros **480–720** (recorte por configuração em `motion.ts`, sem cortar o arquivo) | trecho | **v14 (07/12):** começa no quadro 480 (crossfade de 0,4 s nos quadros 480–492 para `novos/S6-voo-bando.mp4`): a MESMA andorinha segue de lado sobre as nuvens e o bando se junta a ela, entrando pela esquerda. Quadro 720 = fundo de "Soluções" | 6. Soluções | ✅ (recorte) |
| 7 | `L4-rov-bando-loop.mp4` | loop | **v15 (07/12):** cópia de `novos/L0b-loop-rov-bando-1080p.mp4` (7,79 s com crossfade de `0,25 s` / 6 quadros); 3 andorinhas voando diante das letras 3D `"ROV"` sobre as nuvens. Ponte direta `S6:chegada:L4` (120vh) após `"Soluções"` | 7 + 8. Por que a ROV + Prova | ✅ |
| 8 | `S7.mp4` | trecho | **v15 (07/12):** cópia de `novos/S-mergulho-nuvens-1080p.mp4` (241 quadros, 24 fps nativos, 10,04 s); sai de `L4` (`S7:saida:L4`, mesma cena 3D `"ROV"`), a andorinha mergulha pela neblina das nuvens e desce rápida sobre a floresta | 9 + 10. Pra quem é + Perguntas | ✅ |
| 9 | `S8.mp4` | trecho | **v15 (07/12):** cópia de `novos/S-pouso-agencia-rov-1080p.mp4` (193 quadros, 24 fps nativos, 8,04 s); continua do último quadro de `S7`, raspa as copas e pousa na quina do prédio `"AGÊNCIA ROV"` | 11. CTA final (`#contato`) | ✅ |
| 10 | `LF-footer-loop.mp4` | loop | Crepúsculo sobre `"AGÊNCIA ROV"` (`S8-fim` com degradê crepuscular `#0077D9` → `#0B2540` até o loop final chegar) | Rodapé | placeholder |
| — | `L2-fio-loop.mp4`, `S3.mp4`, `S4.mp4` | loop e trechos | Fio, voo rasante e bando: **fora do fluxo** desde a v12 fase 3 (arquivos guardados, sem uso) | — | guardados |

Nomes: `S` = trecho tocado pelo scroll, `L` = loop. Trechos podem ter sufixo de letra (ex.: `S1b`) quando são inseridos depois; a ordem vale pela tabela acima e por `src/config/motion.ts`.

## Origem de cada arquivo (mapeamento de 04/11/2026)

Cada arquivo aqui é uma **cópia** do original enviado pelo Tony; os originais não foram alterados. O mapeamento foi feito pelo conteúdo dos quadros, não pelo nome.

| Arquivo | Original | Formato original |
| --- | --- | --- |
| `L0-hero-loop.mp4` | `hf_20261105_213701_d684e51b-….mp4` (v12; o anterior, `hf_20261104_031424_d5cd41a6-….mp4`, está em `versao-anterior/`) | 1928×1076, 24 fps, 10,04 s |
| `S1.mp4` | `novos/S1-novo-1105.mp4` (cópia de 13/11; o original em `novos/` continua intacto; os anteriores estão em `versao-anterior/v12b/S1.mp4` — 60 fps, 838 quadros — e `versao-anterior/v12a/S1.mp4` — 906 quadros) | 1920×1080, **50 fps**, 15,18 s, 759 quadros, H.264, ~6 Mbps (com áudio AAC, descartado) |
| `L3-mesa-loop.mp4` | `hf_20261105_213901_3bdac3d9-….mp4` | 1928×1076, 24 fps, 8,04 s |
| `S5.mp4` | v14 (07/12): quadros 0–480 recodificados da v13 (SSIM 0,99 contra ela; origem: `novos/S5-croqui-frontal.mp4` 0–192 + `novos/S5b-voo-nuvens.mp4` 1–192, crop 2 px, a 30 fps) + crossfade 0,4 s + `novos/S6-voo-bando.mp4` (crop 2 px, 24→30 fps). A v13 (753 quadros, com a subida até "VOE MAIS ALTO") está em `versao-anterior/v13/S5.mp4` | 1920×1080, **30 fps**, 24,03 s, 721 quadros |
| `novos/S6-voo-bando.mp4` | `hf_20261116_055050_c41988c4-….mp4` (enviado pelo Tony em 07/12/2026) | 1920×1080, 24 fps, **HEVC**, 8,06 s, 193 quadros, com áudio (descartado) e a mesma borda escura de 2 px embaixo |
| `L4-rov-bando-loop.mp4` | **v15 (07/12):** cópia de `novos/L0b-loop-rov-bando-1080p.mp4` (original em `novos/` intacto). Loop de fechamento com crossfade de `0,25 s` (6 quadros; sem fantasma de asa) | 1922×1080, 24 fps, H.264, 8,04 s (`7,79 s` no loop), 193 quadros |
| `S7.mp4` | **v15 (07/12):** cópia de `novos/S-mergulho-nuvens-1080p.mp4` (original em `novos/` intacto) | 1920×1080, 24 fps, HEVC Main 10, 10,04 s, 241 quadros |
| `S8.mp4` | **v15 (07/12):** cópia de `novos/S-pouso-agencia-rov-1080p.mp4` (original em `novos/` intacto); recebe `seamBlend` de 3 quadros no início (`S7 → S8`) | 1922×1080, 24 fps, H.264, 8,04 s, 193 quadros |
| `novos/L0b-loop-rov-bando-1080p.mp4` | Higgsfield job `5641c2ba` (`flux_video_upscale` 1080p do job `0eec19cf`, `seedance_2_5`, 07/12/2026) | 1922×1080, 24 fps, H.264, 8,04 s, 193 quadros. **Loop**: 3 andorinhas voando diante das letras 3D "ROV" brancas sobre o mar de nuvens. 1º e último quadro quase iguais (SSIM 0,87), não idênticos |
| `novos/S-mergulho-nuvens-1080p.mp4` | Higgsfield job `61a0227b` (`seedance_2_5` 1080p nativo, 07/12/2026) | 1920×1080, 24 fps, HEVC, 10,04 s, 241 quadros. **Trecho**: parte do 1º quadro do loop (letras ROV + 3 andorinhas), a andorinha da frente mergulha, atravessa as nuvens e sai embaixo, sobre a floresta, em velocidade máxima até o último quadro |
| `novos/S-pouso-agencia-rov-1080p.mp4` | Higgsfield job `8eaba257` (`flux_video_upscale` 1080p do job `ce8bd367`, `seedance_2_5`, 07/12/2026) | 1922×1080, 24 fps, H.264, 8,04 s, 193 quadros. **Trecho**: continua o mergulho (o 1º quadro é o último do mergulho), a andorinha rasa a copa e pousa no canto do telhado da loja "AGÊNCIA ROV" numa clareira da floresta |
| `versao-anterior/v11/S1.mp4` | `hf_20261104_033247_35c4b7c7-….mp4` | 1934×1080, 24 fps, H.264, 6,04 s |
| `versao-anterior/v11/S1b.mp4` | `hf_20261104_035724_5cdbb21f-….mp4` | 1934×1080, 24 fps, H.264, 6,04 s |
| `versao-anterior/v11/S2.mp4` | `hf_20261104_041202_82da34bc-….mp4` | 2048×1144, **30 fps, HEVC**, 6,00 s |
| `L2-fio-loop.mp4` | `Barn_swallow_preening_on_wire_9a072dc6_1080p.mp4` | 1920×1080, 24 fps, H.264, 7,93 s, com áudio |
| `S3.mp4` | `Barn_swallow_flying_over_meadow_116b9c19_1080p.mp4` | 1920×1080, 24 fps, H.264, 7,93 s, com áudio |
| `S4.mp4` | `Swallows_flying_in_formation_6a386fc7_1080p.mp4` | 1920×1080, 24 fps, H.264, 7,93 s, com áudio |

Não usado: `hf_20261104_032553_561af842-….mp4` (é o mesmo S1 em 856×478, 30 fps).

## Emendas (último quadro de um × primeiro do seguinte, SSIM em 1920×1080)

| Emenda | Nota | |
| --- | --- | --- |
| L0 → S1 | coberta pela transição líquida `padrao` (L0 em 1928×1076 → quadro 0 do S1 em 1920×1080, ambos na cena do ROV com 3 andorinhas; SSIM 0,757 após normalizar L0), sem emenda a fundir | ok |
| S1 → L3 | o arquivo `S1.mp4` termina na andorinha pousada na placa (quadro 758, YAVG 105,4 — não fecha em branco no vídeo porque "O problema" rola sobre ele parado); a transição líquida `fechar-branco` fecha em `#FDFDFE` no espaçador e o L3 emerge do branco | ok (via WebGL) |
| L3 → S5 | coberta pela líquida `papel` (destino = quadro 0 do S5); o S5 tem `semEmenda` | ok |
| S5 → S5b | contínua: o quadro 240 é o último do S5 e o primeiro do S5b (emenda direta sem crossfade, quadro duplicado removido na junção 24 fps) | ok |
| S5b → S6 | contínua: o quadro 480 é o último do S5b e o primeiro do S6 (mesmo arquivo; `semEmenda`), seguido de crossfade de 0,4 s nos quadros 480–492 | ok |
| S6 → L4 → S7 | ponte WebGL direta `S6:chegada:L4` (`120vh`) + loop `L4` (fechamento `0,25 s`, sem fantasma de asa) + saída WebGL `S7:saida:L4` para `S7` quadro 0 (`semEmenda`, mesma cena 3D `"ROV"`) | ok |
| S7 → S8 | contínua visualmente sobre a floresta (`SSIM 0,738` por cor/enquadramento do upscale); `seamBlend` automático fundiu 3 quadros no início de `S8` | ok |
| S8 → LF | `S8-fim` (`"AGÊNCIA ROV"`) preservado no `#rodape` com degradê crepuscular progressivo (`#0077D9` → `#0B2540`, alfa `0,84`) até o `LF-footer-loop.mp4` existir | provisório |

## Formato

**Qualquer formato serve.** O pipeline normaliza toda entrada: corta e redimensiona para 16:9 1920×1080, converte para 24 fps (ou o fps do trecho em `src/config/motion.ts`; o S1 usa 50 no desktop e 25 no celular) e descarta o áudio. Nunca rejeita um vídeo por resolução, fps ou codec (H.264, HEVC, VP9…). Só não pode ter texto nem marca d'água.

## Depois de colocar ou trocar um vídeo

```bash
npm run frames   # normaliza, gera public/frames, public/video, os keyframes e o manifest
npm run mask     # (re)gera a máscara das andorinhas do hero, se o L0 mudar (precisa do rembg: pip install "rembg[cpu]")
npm run test:pipeline   # teste de ponta a ponta do pipeline com um vídeo sintético, em pasta temporária (não mexe nos seus arquivos)
npm run dev
```

Pode colocar os vídeos aos poucos: o que faltar continua no modo placeholder.
