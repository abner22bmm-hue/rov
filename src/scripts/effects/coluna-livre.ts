// v18 — "coluna livre" (modo A) e "janela de baixo" (modo B): o texto nunca encosta no pássaro (qa/tarefas/v18-layout-passaros.md).
// Efeito global (registrado em 'body'): procura os conteineres `[data-coluna-livre]` e escreve as variáveis que o CSS de
// src/styles/coluna-livre.css usa. Os pássaros do S6 (último quadro), S7 e S8 ficam no terço esquerdo/central do QUADRO; a
// posição deles na tela vem do mesmo "cover + focus" do pintor (src/scripts/engine/pintor.ts).
//
// Modo A (proporção da janela >= 1,2 e coluna >= 14rem): `--livre-x` / `--livre-w` em :root (px). A coluna começa em 67 % da
//   largura do quadro (o maior x de qualquer pássaro, com margem, é ~66,4 %) + 24 px de respiro e vai até o gutter direito
//   (máx. 34rem). Calculado no resize, não por quadro.
// Modo B (o resto): o contêiner leva uma máscara (CSS) com a linha de corte `--corte-vp`, em px a partir do topo da janela. A
//   linha acompanha o QUADRO exibido do filme: `src/data/corte-passaros-perfil.json` guarda, por quadro e por faixa vertical,
//   a borda inferior do pássaro mais baixo; aqui se escolhem as faixas que aparecem na tela (o cover do celular só mostra o
//   miolo do quadro), converte-se para px e suaviza-se no tempo (a linha anda no máximo `INCLINACAO` da altura por quadro,
//   com antecedência: ela desce ANTES de o pássaro descer). `--topo-vp` (topo do contêiner) é atualizado a cada quadro do
//   gsap.ticker, só para os conteineres que estão na tela. Sem `getComputedStyle` por quadro.
// `:root[data-livre]` = 'coluna' | 'janela'. Evento `rov:livre` (detail: { modo, x, largura }) quando o modo ou a coluna mudam.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapters } from '../../config/motion';
import dados from '../../data/corte-passaros.json';
import type { Estado } from '../engine/linha-do-tempo';

interface Efeito {
  destroy(): void;
}

/** Proporção (largura/altura) a partir da qual vale a coluna livre. */
const ASPECTO_COLUNA = 1.2;
/** Coluna mais estreita que isto (rem) não leva texto: cai para a janela de baixo. */
const COLUNA_MIN_REM = 14;
/** Folga extra (px) somada à borda do pássaro: o scroll nativo no toque anda um quadro à frente da variável. */
const FOLGA_PX = 10;
/** Quanto a linha de corte pode andar por quadro de filme (fração da altura da tela); dá a antecedência. */
const INCLINACAO = 0.03;
/** Valor "sem corte" (contêiner todo opaco). */
const SEM_CORTE = -10000;

const raiz = document.documentElement;
const TRECHOS = ['S6', 'S7', 'S8'] as const;
type Trecho = (typeof TRECHOS)[number];

interface Mapa {
  s: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

const limitar = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Mesma conta do `Pintor.desenharCoberto`: imagem 16:9 cobrindo a tela, mantendo `foco` visível. */
function mapaCover(cw: number, ch: number, foco: [number, number]): Mapa {
  const { largura: fw, altura: fh } = dados.quadro;
  const s = Math.max(cw / fw, ch / fh);
  const dw = fw * s;
  const dh = fh * s;
  return { s, dx: limitar(cw / 2 - foco[0] * dw, cw - dw, 0), dy: limitar(ch / 2 - foco[1] * dh, ch - dh, 0), dw, dh };
}

const focoDo = (id: string): [number, number] => chapters.find((c) => c.id === id)?.focus ?? [0.5, 0.5];

type Perfil = Record<Trecho, Uint8Array>;
function decodificar(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
// O S6 (1 quadro, 144 bytes) vem no arquivo principal; S7 e S8 (80 KB) num arquivo à parte, baixado só no modo B.
const perfilS6 = decodificar(dados.trechos.S6.perfil);
let perfilPromessa: Promise<Perfil> | null = null;
function carregarPerfil(): Promise<Perfil> {
  perfilPromessa ??= import('../../data/corte-passaros-perfil.json').then((m) => {
    const por = m.default.trechos as Record<string, string>;
    return { S6: perfilS6, S7: decodificar(por.S7 ?? ''), S8: decodificar(por.S8 ?? '') };
  });
  return perfilPromessa;
}

/** Linha de corte (px na tela) por quadro do trecho, para a tela `cw`×`ch`; 0 = nenhum pássaro à vista. */
function tabelaDoTrecho(bytes: Uint8Array, quadros: number, mapa: Mapa, cw: number, ch: number): Float32Array {
  const bins = dados.bins;
  const f0 = Math.max(0, -mapa.dx / mapa.dw);
  const f1 = Math.min(1, (cw - mapa.dx) / mapa.dw);
  const b0 = Math.floor(f0 * bins);
  const b1 = Math.min(bins, Math.ceil(f1 * bins));
  const alvo = new Float32Array(quadros);
  for (let i = 0; i < quadros; i++) {
    let m = 0;
    for (let b = b0; b < b1; b++) m = Math.max(m, bytes[i * bins + b] ?? 0);
    alvo[i] = m > 0 ? limitar(mapa.dy + (m / 255) * mapa.dh + FOLGA_PX, 0, ch) : 0;
  }
  // A linha anda no máximo `r` por quadro, nos dois sentidos (desce antes do pássaro e sobe depois dele): sem saltos.
  const r = INCLINACAO * ch;
  const suave = Float32Array.from(alvo);
  for (let i = 1; i < quadros; i++) suave[i] = Math.max(suave[i]!, suave[i - 1]! - r);
  for (let i = quadros - 2; i >= 0; i--) suave[i] = Math.max(suave[i]!, suave[i + 1]! - r);
  return suave;
}

function amostra(tab: Float32Array | undefined, t: number): number | null {
  if (!tab || tab.length === 0) return null;
  const x = limitar(t, 0, 1) * (tab.length - 1);
  const i = Math.floor(x);
  const a = tab[i]!;
  const b = tab[Math.min(tab.length - 1, i + 1)]!;
  return a + (b - a) * (x - i);
}

export function init(_raiz: HTMLElement): Efeito {
  const conteineres = [...document.querySelectorAll<HTMLElement>('[data-coluna-livre]')];
  let modo: 'coluna' | 'janela' = 'coluna';
  let tabelas: Partial<Record<Trecho, Float32Array>> | null = null;
  let estado: Estado | null = null;
  let corte = SEM_CORTE;
  let geracao = 0;
  let tickerLigado = false;
  let ultimoX = Number.NaN;
  let ultimoW = Number.NaN;
  const visiveis = new Set<HTMLElement>();
  const ultimoTopo = new WeakMap<HTMLElement, number>();
  const ultimoCorte = new WeakMap<HTMLElement, number>();

  // ---------------------------------------------------------------------------------------------- estado do filme
  function corteDoEstado(e: Estado | null): number {
    if (!e || !tabelas) return SEM_CORTE;
    let v: number | null = null;
    if (e.tipo === 'parado') {
      if (e.trecho.id === 'S6' || e.trecho.id === 'S7' || e.trecho.id === 'S8') v = amostra(tabelas[e.trecho.id], 1);
    } else if (e.tipo === 'viagem') {
      const id = e.trecho.id;
      if (id === 'S6') v = amostra(tabelas.S6, 0); // só o último quadro do S6 tem máscara: vale para a viagem toda
      else if (id === 'S7' || id === 'S8') v = amostra(tabelas[id], e.progresso);
      else if (e.anterior?.id === 'S8' && e.progresso < 0.2) v = amostra(tabelas.S8, 1); // o S8 some sob o S9 (placeholder)
    }
    return v === null || v <= 0 ? SEM_CORTE : v;
  }
  const aoEstado = (ev: Event): void => {
    estado = (ev as CustomEvent<Estado>).detail;
    corte = corteDoEstado(estado);
  };

  // ---------------------------------------------------------------------------------------------- ticker (modo B)
  function escrever(): void {
    if (modo !== 'janela') return;
    if (!raiz.classList.contains('motor-pintou')) return; // sem o filme fixo na tela, não há linha de corte
    const lidos: [HTMLElement, number][] = [];
    for (const el of visiveis) lidos.push([el, el.getBoundingClientRect().top]);
    const novoCorte = Math.round(corte * 10) / 10;
    for (const [el, top] of lidos) {
      const t = Math.round(top * 10) / 10;
      if (ultimoTopo.get(el) !== t) {
        el.style.setProperty('--topo-vp', `${t}px`);
        ultimoTopo.set(el, t);
      }
      if (ultimoCorte.get(el) !== novoCorte) {
        el.style.setProperty('--corte-vp', `${novoCorte}px`);
        ultimoCorte.set(el, novoCorte);
      }
    }
  }
  const ligarTicker = (): void => {
    if (tickerLigado) return;
    tickerLigado = true;
    gsap.ticker.add(escrever);
  };
  const desligarTicker = (): void => {
    if (!tickerLigado) return;
    tickerLigado = false;
    gsap.ticker.remove(escrever);
  };
  const io = new IntersectionObserver(
    (entradas) => {
      for (const en of entradas) {
        if (en.isIntersecting) visiveis.add(en.target as HTMLElement);
        else visiveis.delete(en.target as HTMLElement);
      }
      if (modo === 'janela' && visiveis.size > 0) {
        ligarTicker();
        escrever();
      } else if (visiveis.size === 0) desligarTicker();
    },
    { rootMargin: '10% 0px 10% 0px' },
  );
  for (const el of conteineres) io.observe(el);

  // ---------------------------------------------------------------------------------------------- geometria (resize)
  async function medir(): Promise<void> {
    const minha = ++geracao;
    const cw = raiz.clientWidth;
    const ch = raiz.clientHeight;
    const rem = parseFloat(getComputedStyle(raiz).fontSize) || 16;
    const gutter = limitar(cw * 0.04, 16, 48); // = --gutter: clamp(1rem, 4vw, 3rem)
    const mapas = TRECHOS.map((t) => mapaCover(cw, ch, focoDo(t)));
    // Modo A: a coluna começa depois do pássaro mais à direita (de qualquer trecho) + respiro, e vai até o gutter direito.
    const x = Math.max(...mapas.map((m) => m.dx + dados.livre.x * m.dw)) + dados.livre.respiroPx;
    const w = Math.min(cw - gutter - x, dados.livre.larguraMaximaRem * rem);
    const largo = cw / ch >= ASPECTO_COLUNA && w >= COLUNA_MIN_REM * rem;
    const novoModo = largo ? 'coluna' : 'janela';

    raiz.style.setProperty('--livre-x', `${Math.round(x * 10) / 10}px`);
    raiz.style.setProperty('--livre-w', `${Math.max(0, Math.round(w * 10) / 10)}px`);

    const mudou = raiz.dataset.livre !== novoModo || modo !== novoModo || !(Math.abs(x - ultimoX) < 0.5 && Math.abs(w - ultimoW) < 0.5);
    ultimoX = x;
    ultimoW = w;
    modo = novoModo;
    raiz.dataset.livre = novoModo;
    if (novoModo === 'janela') {
      // Corte do último quadro do S6 em px (síncrono): o respiro que "Soluções" reserva no topo para o 1º bloco cair na janela.
      const s6 = tabelaDoTrecho(perfilS6, 1, mapas[0]!, cw, ch);
      raiz.style.setProperty('--corte-solucoes', `${Math.round(s6[0] || 0.68 * ch)}px`);
      const perfil = await carregarPerfil();
      if (minha !== geracao) return;
      const t: Partial<Record<Trecho, Float32Array>> = {};
      TRECHOS.forEach((id, i) => {
        t[id] = tabelaDoTrecho(perfil[id], dados.trechos[id].quadros, mapas[i]!, cw, ch);
      });
      tabelas = t;
      estado ??= window.rovMotor?.estadoExibido() ?? null;
      corte = corteDoEstado(estado);
    } else {
      tabelas = null;
      corte = SEM_CORTE;
      raiz.style.removeProperty('--corte-solucoes');
      desligarTicker();
      for (const el of conteineres) {
        el.style.removeProperty('--corte-vp');
        el.style.removeProperty('--topo-vp');
        ultimoTopo.delete(el);
        ultimoCorte.delete(el);
      }
    }

    if (novoModo === 'janela' && visiveis.size > 0) {
      ligarTicker();
      escrever();
    }
    if (mudou) {
      window.dispatchEvent(new CustomEvent('rov:livre', { detail: { modo, x, largura: w } }));
      // O layout mudou depois das medições do motor e das cenas: remede os gatilhos de scroll.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  }

  let agendado = 0;
  const aoRedimensionar = (): void => {
    cancelAnimationFrame(agendado);
    agendado = requestAnimationFrame(() => void medir());
  };
  window.addEventListener('resize', aoRedimensionar, { passive: true });
  window.addEventListener('orientationchange', aoRedimensionar, { passive: true });
  window.addEventListener('rov:estado', aoEstado);
  void medir();

  return {
    destroy(): void {
      geracao++;
      cancelAnimationFrame(agendado);
      desligarTicker();
      io.disconnect();
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('orientationchange', aoRedimensionar);
      window.removeEventListener('rov:estado', aoEstado);
      delete raiz.dataset.livre;
      raiz.style.removeProperty('--livre-x');
      raiz.style.removeProperty('--livre-w');
      raiz.style.removeProperty('--corte-solucoes');
      for (const el of conteineres) {
        el.style.removeProperty('--corte-vp');
        el.style.removeProperty('--topo-vp');
      }
    },
  };
}
