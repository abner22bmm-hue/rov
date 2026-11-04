# assets/videos

Vídeos originais do fundo do site. **Só o Tony coloca arquivos aqui.** Nunca apagar nem sobrescrever.

| Arquivo | Trecho | Liga | Duração |
| --- | --- | --- | --- |
| `L0-hero-loop.mp4` | Loop do hero | K0 (só quadro inicial) | ~8 s |
| `S1.mp4` | Hero → transição (mergulho) | K0 → K1 | 10 s |
| `S2.mp4` | → O problema | K1 → K2 | ~8 s |
| `S3.mp4` | → O que a ROV faz | K2 → K3 | ~8 s |
| `S4.mp4` | → Módulos | K3 → K4 | ~8 s |
| `S5.mp4` | → Como funciona | K4 → K5 | ~8 s |
| `S6.mp4` | → Soluções | K5 → K6 | ~8 s |
| `S7.mp4` | → Por que a ROV + Prova | K6 → K7 | ~8 s |
| `S8.mp4` | → Pra quem é + Perguntas | K7 → K8 | ~8 s |
| `S9.mp4` | → CTA final | K8 → K9 | ~8 s |
| `LF-footer-loop.mp4` | Loop do rodapé | F (só quadro inicial) | ~8 s |

Formato: 16:9, 1080p, 24 fps, sem texto, sem marca d'água. Áudio é ignorado.

## Depois de colocar os vídeos

```bash
npm run frames   # gera public/frames, public/video e o manifest
npm run mask     # (re)gera a máscara das andorinhas do K0, se o K0 mudar
npm run dev
```

Pode colocar os vídeos aos poucos: o que faltar continua no modo placeholder.
