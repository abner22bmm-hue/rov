// Hero da Home: motor video-loop.js + botão Pausar/Reproduzir, via loop-controle.ts
// (o mesmo controle da faixa de vídeo da página Sobre).
import { controlarLoop } from './loop-controle';

export function iniciarHero() {
  const caixa = document.querySelector<HTMLElement>('.hero [data-midia]');
  const video = caixa?.querySelector<HTMLVideoElement>('video[data-loop]');
  const pausa = document.querySelector<HTMLButtonElement>('.hero [data-pausa]');
  if (!caixa || !video || !pausa) return;
  controlarLoop(caixa, pausa, pausa.querySelector('.hero__pausa-rotulo'), pausa.querySelector('.hero__pausa-icone'));
}
