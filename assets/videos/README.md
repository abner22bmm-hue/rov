# assets/videos

Vídeos originais do fundo do site. **Só o Tony coloca arquivos aqui.** Nunca apagar nem sobrescrever.

## Ordem do filme e situação

| Ordem | Arquivo | Tipo | O que mostra | Chega em | Situação |
| --- | --- | --- | --- | --- | --- |
| 1 | `L0-hero-loop.mp4` | loop | **v16 (07/12):** cópia de `novos/L0b-loop-rov-bando-1080p.mp4` (7,79 s com crossfade de `0,25 s` / 6 quadros); 3 andorinhas voando diante das letras 3D `"ROV"` sobre as nuvens | 1. Hero | ✅ |
| 2 | `S1.mp4` | trecho | **v16 (07/12):** cópia de `novos/S-mergulho-nuvens-1080p.mp4` (241 quadros, 24 fps nativos, 10,04 s); sai de `L0` (`S1:saida:L0`, transição líquida `padrao` para a mesma cena 3D `"ROV"`), a andorinha da frente mergulha pelas nuvens até a floresta (`section: null`) | transição contínua → `S1b` | ✅ |
| 3 | `S1b.mp4` | trecho | **v16 (07/12):** cópia de `novos/S-pouso-agencia-rov-1080p.mp4` (193 quadros, 24 fps nativos, 8,04 s); entra exatamente ao fim do mergulho (`S1 → S1b`, `seamBlend` 3 quadros `SSIM 0,738`), raspa as copas e pousa na fachada `"AGÊNCIA ROV"` (cue `pouso-no-fio` no quadro 156) | 2. O problema | ✅ |
| — | `versao-anterior/v15/` | loop e trechos | Backup dos antigos `L0-hero-loop.mp4` (3 andorinhas sem ROV) e `S1.mp4` (loja fechada 50 fps) da v14/v15 | sem uso | guardados |
| — | `versao-anterior/v12b/`, `v12a/`, `v11/` | trechos | Versões anteriores (`2 (3) editado1.mp4`, `2 (3) editado.mp4`, mergulho antigo `v11`) | sem uso | guardados |
| 3 | `L3-mesa-loop.mp4` | loop | **v12 fase 3:** a andorinha na mesa, ao lado do celular, cena clara (o fundo de "A ROV responde" e "Módulos"; aparece do branco e toca em loop) | 3. A ROV responde + Módulos | ✅ ligado |
| 4 | `S5.mp4` (quadros **0–240**) | trecho | **v13 (Briefing 2, 16/11):** `novos/S5-croqui-frontal.mp4` (24→30 fps, quadros 0–240, 8,03 s): croqui frontal centralizado → o papel rasga no centro → andorinha real sobre nuvens e floresta. Quadro 0 = fundo de "Como funciona"; emenda direta no quadro 240 | 4. Como funciona → rasgo | ✅ |
| 5 | `S5b` = o **mesmo** `S5.mp4`, quadros **240–480** (recorte por configuração em `motion.ts`) | trecho | **v13 (Briefing 2, 16/11):** `novos/S5b-voo-nuvens.mp4` (sem quadro 0 duplicado, 24→30 fps, 8,03 s): a andorinha vira de lado e voa para a direita sobre o mar de nuvens até o quadro 480 (limpo, antes do crossfade) | 5. Reativação + voo nas nuvens | ✅ (recorte) |
| 6 | `S6` = o **mesmo** `S5.mp4`, quadros **480–720** (recorte por configuração em `motion.ts`, sem cortar o arquivo) | trecho | **v14 (07/12):** começa no quadro 480 (crossfade de 0,4 s nos quadros 480–492 para `novos/S6-voo-bando.mp4`): a MESMA andorinha segue de lado sobre as nuvens e o bando se junta a ela, entrando pela esquerda. Quadro 720 = fundo de "Soluções" | 6. Soluções | ✅ (recorte) |
| 7–9 | `S7`, `S8`, `S9` | trechos | Sem vídeo definitivo após a v16 (aguardam cenas finais para o bloco final) | 7–11. Por que a ROV → Contato | placeholder (`#0077D9` + nuvens) |
| 10 | `LF-footer-loop.mp4` | loop | Azul crepuscular com respiro no rodapé até o loop final existir | Rodapé | placeholder |
| — | `L2-fio-loop.mp4`, `S3.mp4`, `S4.mp4` | loop e trechos | Fio, voo rasante e bando: **fora do fluxo** desde a v12 fase 3 (arquivos guardados, sem uso) | — | guardados |

Nomes: `S` = trecho tocado pelo scroll, `L` = loop. Trechos podem ter sufixo de letra (ex.: `S1b`) quando são inseridos depois; a ordem vale pela tabela acima e por `src/config/motion.ts`.

## Origem de cada arquivo (mapeamento de 04/11/2026)

Cada arquivo aqui é uma **cópia** do original enviado pelo Tony; os originais não foram alterados. O mapeamento foi feito pelo conteúdo dos quadros, não pelo nome.

| Arquivo | Original | Formato original |
| --- | --- | --- |
| `L0-hero-loop.mp4` | **v16 (07/12):** cópia de `novos/L0b-loop-rov-bando-1080p.mp4` (original em `novos/` intacto). Anteriores em `versao-anterior/v15/` e `versao-anterior/` | 1922×1080, 24 fps, H.264, 8,04 s (`7,79 s` no loop), 193 quadros |
| `S1.mp4` | **v16 (07/12):** cópia de `novos/S-mergulho-nuvens-1080p.mp4` (original em `novos/` intacto). Anteriores em `versao-anterior/v15/`, `v12b/` e `v12a/` | 1920×1080, 24 fps, HEVC Main 10, 10,04 s, 241 quadros |
| `S1b.mp4` | **v16 (07/12):** cópia de `novos/S-pouso-agencia-rov-1080p.mp4` (original em `novos/` intacto); recebe `seamBlend` de 3 quadros no início (`S1 → S1b`, SSIM 0,738) | 1922×1080, 24 fps, H.264, 8,04 s, 193 quadros |
| `L3-mesa-loop.mp4` | `hf_20261105_213901_3bdac3d9-….mp4` | 1928×1076, 24 fps, 8,04 s |
| `S5.mp4` | v14 (07/12): quadros 0–480 recodificados da v13 (SSIM 0,99 contra ela; origem: `novos/S5-croqui-frontal.mp4` 0–192 + `novos/S5b-voo-nuvens.mp4` 1–192, crop 2 px, a 30 fps) + crossfade 0,4 s + `novos/S6-voo-bando.mp4` (crop 2 px, 24→30 fps). A v13 (753 quadros, com a subida até "VOE MAIS ALTO") está em `versao-anterior/v13/S5.mp4` | 1920×1080, **30 fps**, 24,03 s, 721 quadros |
| `novos/S6-voo-bando.mp4` | `hf_20261116_055050_c41988c4-….mp4` (enviado pelo Tony em 07/12/2026) | 1920×1080, 24 fps, **HEVC**, 8,06 s, 193 quadros, com áudio (descartado) e a mesma borda escura de 2 px embaixo |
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
| `L0 → S1` | coberta pela transição líquida `padrao` (ambos na cena 3D `"ROV"` com 3 andorinhas sobre as nuvens), sem emenda a fundir (`semEmenda`) | ok |
| `S1 → S1b` | contínua sobre a floresta (`SSIM 0,738`); `seamBlend` automático fundiu 3 quadros no início de `S1b` | ok |
| `S1b → L3` | `S1b.mp4` termina com a andorinha pousada na fachada `"AGÊNCIA ROV"`; a transição líquida `fechar-branco` fecha em `#FDFDFE` no espaçador e o `L3` emerge do branco | ok (via WebGL) |
| `L3 → S5` | coberta pela líquida `papel` (destino = quadro 0 do S5); o S5 tem `semEmenda` | ok |
| `S5 → S5b` | contínua: o quadro 240 é o último do S5 e o primeiro do S5b (emenda direta sem crossfade, quadro duplicado removido na junção 24 fps) | ok |
| `S5b → S6` | contínua: o quadro 480 é o último do S5b e o primeiro do S6 (mesmo arquivo; `semEmenda`), seguido de crossfade de 0,4 s nos quadros 480–492 | ok |
| `S6 → S7..LF` | após `"Soluções"`, trechos `S7–S9` e rodapé `LF` rodam em modo placeholder (`#0077D9` + nuvens) até novos vídeos definitivos | provisório |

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
