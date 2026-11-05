// Configuração do filme de fundo: ordem dos trechos e loops, seções, ritmo do scroll e placeholders.
// Fonte: docs/MOTION.md. O motor (src/scripts/engine/) lê daqui e do manifest gerado por `npm run frames`.

export type SectionId =
  | 'hero'
  | 'transicao'
  | 'problema'
  | 'rov-faz'
  | 'modulos'
  | 'como-funciona'
  | 'solucoes'
  | 'por-que'
  | 'pra-quem'
  | 'contato'
  | 'rodape';

export type Theme = 'light-on-dark' | 'dark-on-light';

export interface ChapterConfig {
  /** Nome do arquivo em assets/videos/ sem extensão (S1, S1b, S2…). */
  id: string;
  /** Seção onde o trecho pousa; null = continua a zona de viagem com o trecho seguinte. */
  section: SectionId | null;
  /** Duração usada enquanto o trecho está em placeholder (segundos). */
  placeholderSeconds: number;
  /** Sobrescreve o tema calculado pelo manifest, se preciso. */
  theme?: Theme;
  /** Ponto de interesse para o recorte cover no mobile (0–1). */
  focus?: [number, number];
  /** Marcações por quadro (índice desktop, base 0) que disparam animações sincronizadas com o vídeo. */
  cues?: { frame: number; name: string }[];
}

export interface LoopConfig {
  id: 'L0' | 'L2' | 'LF';
  file: string;
  section: SectionId;
}

/** Ordem do filme. A ordem desta lista é a verdade (não a ordem alfabética dos arquivos). */
export const chapters: ChapterConfig[] = [
  { id: 'S1', section: null, placeholderSeconds: 6, focus: [0.62, 0.45] },
  { id: 'S1b', section: null, placeholderSeconds: 6 },
  // S2 (versão editada pelo Tony, nov/2026): a andorinha assenta no fio no quadro 94 (conferido por comparação de imagem).
  { id: 'S2', section: 'problema', placeholderSeconds: 6, focus: [0.6, 0.45], cues: [{ frame: 94, name: 'pouso-no-fio' }] },
  { id: 'S3', section: 'rov-faz', placeholderSeconds: 8 },
  // S4 (versão editada): a 2ª, a 3ª e a 4ª andorinhas entram no bando nos quadros 49, 95 e 145 → um card de módulo cada.
  {
    id: 'S4',
    section: 'modulos',
    placeholderSeconds: 8,
    cues: [
      { frame: 49, name: 'modulo-1' },
      { frame: 95, name: 'modulo-2' },
      { frame: 145, name: 'modulo-3' },
    ],
  },
  { id: 'S5', section: 'como-funciona', placeholderSeconds: 8 },
  { id: 'S6', section: 'solucoes', placeholderSeconds: 8 },
  { id: 'S7', section: 'por-que', placeholderSeconds: 8 },
  { id: 'S8', section: 'pra-quem', placeholderSeconds: 8 },
  { id: 'S9', section: 'contato', placeholderSeconds: 8 },
];

export const loops: LoopConfig[] = [
  { id: 'L0', file: 'L0-hero-loop', section: 'hero' },
  { id: 'L2', file: 'L2-fio-loop', section: 'problema' },
  { id: 'LF', file: 'LF-footer-loop', section: 'rodape' },
];

/** Divisores de meio-tom nas bordas das seções (MOTION efeito 3): só nas emendas em que o fundo fica liso.
 *  Chave = id HTML da seção (o `secao` se repete: prova e perguntas dividem o fundo de por-que e pra-quem).
 *  borda = onde a nuvem encosta; altura em vh; densidade 0–1 (discreta, para não competir com o texto). */
export const divisoresMeioTom: Record<string, { borda: 'topo' | 'base'; alturaVh: number; densidade: number }> = {
  // v11 (D8): vazio — o texto agora corre sobre as zonas de viagem e as nuvens de meio-tom ficariam atrás dele.
  // O código dos divisores continua em Secao.astro; para voltar, repor as entradas (solucoes, por-que, pra-quem, contato).
};

export const motion = {
  /** Loop exibido enquanto a seção está parada, quando o manifest não define um vídeo próprio. */
  // v11 (pedido do Tony): o loop do pássaro se coçando (L2) aparece UMA vez, em "O problema", onde ele pousa no fio.
  // As outras seções correm sobre os vídeos do scroll (ou o degradê provisório de S5–S9).
  loopPorSecao: {
    problema: 'L2',
  } as Partial<Record<SectionId, 'L0' | 'L2' | 'LF'>>,
  /** Altura mínima da zona de viagem por segundo de vídeo, quando há texto correndo por cima (v11: 8 s → 400vh = 4 telas,
   *  o mínimo pedido pelo Tony). A zona cresce além disso se o texto que passa por cima for mais longo (src/lib/filme.ts).
   *  Histórico: 18 (8 s → 144vh) → 33 (264vh) → 50. */
  travelVhPerSecond: 50,
  /** v11: zonas sem texto por cima (a viagem do hero, S1→S2). Fica igual ao mínimo do Tony (4 telas por 8 s); o plano
   *  sugeria 40 para encurtar a página — ver DECISIONS.md (05/11, v11 fase 0). */
  travelVhPerSecondSemTexto: 50,
  /** v11 (D10): alpha máximo das nuvens de meio-tom do degradê provisório (S5–S9), para o texto correr por cima. */
  placeholderNuvensAlpha: { desktop: 0.22, mobile: 0.12 },
  /** Suavização do filme: o quadro exibido persegue a posição real do scroll com amortecimento exponencial
   *  (independe da taxa de quadros). `tauMs` = tempo para cobrir ~63% da distância; maior = mais macio e mais
   *  atrasado. O celular tem só 12 fps nos quadros e toque nativo (sem inércia do Lenis), então amortece mais.
   *  `misturaQuadros` = crossfade entre o quadro N e o N+1 conforme a fração (só se o vizinho já estiver
   *  decodificado; não aumenta a memória). Desligado no celular: a 12 fps a asa anda muito entre dois quadros e a
   *  mistura mostra uma asa "fantasma". `paradaPx` = distância (px) abaixo da qual o filme encosta no alvo e para. */
  suavizacao: { tauMs: { desktop: 140, mobile: 190 }, misturaQuadros: { desktop: true, mobile: false }, paradaPx: 0.4 },
  /** Opções do Lenis (rolagem da página): `lerp` é o amortecimento da roda (menor = mais macio); `wheelMultiplier` 1
   *  = distância natural da roda, para quem lê o texto não sentir a página pesada. */
  lenis: { lerp: 0.1, wheelMultiplier: 1 },
  /** Fusão de emenda: abaixo deste SSIM, os primeiros quadros do trecho seguinte são fundidos. */
  seamBlend: { enabled: true, threshold: 0.85, frames: 3 },
  fps: { desktop: 24, mobile: 12 },
  /** Largura de viewport abaixo da qual usamos o conjunto mobile. */
  mobileBreakpoint: 820,
  maxDevicePixelRatio: 1.5,
  /** Memória do motor: trechos guardados comprimidos (atual, o da frente e o de trás) e quadros decodificados de
   *  cada vez (um quadro desktop decodificado ocupa ~4,7 MB; no celular ~1,2 MB). */
  frameCache: { chapters: 3, decoded: { desktop: 24, mobile: 48 } },
  /** Cores do degradê placeholder (padrão vibrante do MOTION.md). */
  placeholderColors: ['#0099FF', '#36ADFF', '#E9F5FF', '#6CC4FF', '#0089E6', '#FFFFFF', '#4FB6FF', '#BFE3FF', '#0077D9', '#A8D8FF'],
  /** Andorinha guia no primeiro quadro do L0 (fração do quadro): corpo/cabeça, medido na máscara do rembg
   *  (caixa x 0,518–0,779, y 0,350–0,654). */
  guideBird: { x: 0.6, y: 0.47 },
  /** Posição de cada loop no recorte "cover", na semântica do CSS `object-position` (no celular corta as laterais):
   *  vídeo, pôster no canvas, máscara do ROV e anéis usam a mesma conta. */
  loopFocus: { L0: [0.62, 0.5], L2: [0.66, 0.5], LF: [0.5, 0.5] } as Record<'L0' | 'L2' | 'LF', [number, number]>,
  transitions: {
    /** Troca loop de vídeo ↔ filme do scroll:
     *  'rolagem' = o loop é desenhado no próprio canvas e se desintegra no filme conforme a rolagem
     *  (faixa própria de scroll, reversível); 'nuvem' = cobertura branca de meio-tom por tempo (legado). */
    modo: 'rolagem' as 'rolagem' | 'nuvem',
    /** Percurso próprio de scroll (em vh) para cada transição loop ↔ filme, somado à zona sem roubar do filme. */
    percursoVh: 200,
    /** v11: transição PRETA (números do Gemini 4 Argon, qa/tarefas/v11-argon.md). Cor do preto, janela de t em que a
     *  tela fica só preta, semente laranja da cena nova, poeira de meio-tom (pontos), arrasto máximo (px CSS a 1440 de
     *  largura; o efeito escala pela largura e pela resolução) e a partir de que t o motor volta a pintar o quadro
     *  extremo em resolução integral (saída) / até que t ele ainda aparece (chegada). */
    corPreto: '#03060C',
    janelaPreto: [0.4, 0.64] as [number, number],
    sementeLaranja: true,
    poeira: { desktop: 150, mobile: 50 },
    arrastoMaxPx: { saida: 68, chegada: 52 },
    integralSaida: { desktop: 0.78, mobile: 0.7 },
    integralChegada: 0.1,
    /** Resolução das camadas do efeito em relação aos pixels CSS; o fundo final continua nítido. */
    resolucaoEfeito: { desktop: 0.5, mobile: 0.34 },
    barrasGlitch: { desktop: 28, mobile: 9 },
    feixesLuz: { desktop: 22, mobile: 12 },
    /** Limite de alpha da textura que reúne névoa focal e feixes, mantendo a imagem visível através do clarão. */
    alphaLuz: 0.72,
    coverMs: 350,
    revealMs: 450,
    shortTotalMs: 500,
    flashInMs: 250,
    flashOutMs: 400,
  },
} as const;
