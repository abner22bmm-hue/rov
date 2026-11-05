// Configuração do filme de fundo: ordem dos trechos e loops, seções, ritmo do scroll e placeholders.
// Fonte: docs/MOTION.md. O motor (src/scripts/engine/) lê daqui e do manifest gerado por `npm run frames`.

export type SectionId =
  | 'hero'
  | 'transicao'
  | 'problema'
  | 'rov-faz'
  | 'modulos'
  | 'como-funciona'
  | 'reativacao'
  | 'solucoes'
  | 'por-que'
  | 'pra-quem'
  | 'contato'
  | 'rodape';

export type Theme = 'light-on-dark' | 'dark-on-light';

export interface ChapterConfig {
  /** Nome do arquivo em assets/videos/ sem extensão (S1, S2…). */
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
  /** v12: quadros por segundo extraídos deste trecho, por tela; o que faltar usa `motion.fps`. `'nativo'` = todos os
   *  quadros do vídeo de origem, nas duas telas. O cue (`frame`) conta quadros do conjunto desktop já com esse fps. */
  fps?: { desktop?: number | 'nativo'; mobile?: number | 'nativo' } | 'nativo';
  /** v12: quadros iniciais a descartar na normalização (sobra preta da edição; só os de luminância média < 25).
   *  Conta quadros do fps normalizado (o maior entre desktop e mobile). */
  pularInicio?: number;
  /** v12: ritmo deste trecho, em vh de scroll por segundo de vídeo (sobrepõe `travelVhPerSecond[SemTexto]`). */
  vhPorSegundo?: number;
}

/** fps com que o pipeline extrai os quadros do trecho na tela dada (número ou 'nativo'). */
export function fpsDoTrecho(c: Pick<ChapterConfig, 'fps'>, tela: 'desktop' | 'mobile'): number | 'nativo' {
  if (c.fps === 'nativo') return 'nativo';
  return c.fps?.[tela] ?? motion.fps[tela];
}

/** v12: estilo de UMA transição líquida (WebGL), pedido por faixa em `motion.transitions.liquida.porFaixa`.
 *  Cores: `'#rrggbb'` ou o nome de um token do tokens.css (`'--ink'`, `'--cloud'`…). */
export interface EstiloLiquido {
  /** 'abrir': origem → cobertura → destino (a transição normal). 'fechar': o líquido fecha sobre a origem (a frente vem das
   *  bordas para o centro) e a tela termina inteira na cor de cobertura; não há destino. Reversível nas duas. */
  forma: 'abrir' | 'fechar';
  /** Cor da cobertura (padrão `--ink`). */
  cobertura: string;
  /** Cores do anel: do azul para o laranja, ao longo da onda. */
  anel: [string, string];
  /** Força do anel e do brilho (0 = sem anel, 1 = cheio). Cobertura clara pede ~0,4 (anel sutil). */
  intensidadeAnel?: number;
  /** Centro do anel: fração da IMAGEM do loop (a andorinha); a conversão para a tela usa a mesma conta de cover do loop.
   *  Sem ele, vale `liquida.centros[loop]`. */
  centro?: [number, number];
}

export interface LoopConfig {
  id: 'L0' | 'L2' | 'LF';
  file: string;
  section: SectionId;
}

/** Ordem do filme. A ordem desta lista é a verdade (não a ordem alfabética dos arquivos). */
export const chapters: ChapterConfig[] = [
  // v12 (05/11/2026): UM vídeo substitui a viagem inteira do hero (antigos S1 + S1b + S2, em assets/videos/versao-anterior/v11/):
  // nuvens → cidade ao pôr do sol → rua → a andorinha pousa na placa de uma loja de portas fechadas. 1920×1080, 60 fps,
  // 909 quadros. Os 2 primeiros são pretos (luminância média 16): descartados (`pularInicio`). Todos os outros entram
  // (907 quadros): 60 fps no desktop e 30 fps no celular (a 60 fps o celular passaria de 21 MB; a 30 fica em ~11 MB).
  // O scroll anda devagar (85 vh por segundo de vídeo ≈ 13 telas), ver DECISIONS.md.
  // Cue `pouso-no-fio` (acende o "visto" da conversa em "O problema"): quadro 844 do conjunto extraído = quadro 846 do
  // vídeo, em que as garras tocam a placa (conferido em contact sheet; o antigo S2 usava o quadro 94).
  {
    id: 'S1',
    section: 'problema',
    placeholderSeconds: 15,
    focus: [0.58, 0.38],
    fps: { desktop: 60, mobile: 30 },
    pularInicio: 2,
    vhPorSegundo: 85,
    cues: [{ frame: 844, name: 'pouso-no-fio' }],
  },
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
  /** Andorinha guia no primeiro quadro do L0 (v12: vídeo novo; fração do quadro, perto do corpo da andorinha da frente). */
  guideBird: { x: 0.44, y: 0.38 },
  /** Posição de cada loop no recorte "cover", na semântica do CSS `object-position` (no celular corta as laterais):
   *  vídeo, pôster no canvas, máscara do ROV e anéis usam a mesma conta. */
  loopFocus: { L0: [0.6, 0.5], L2: [0.66, 0.5], LF: [0.5, 0.5] } as Record<'L0' | 'L2' | 'LF', [number, number]>,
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
    /** v12: estilo da transição loop ↔ filme. 'liquida' = WebGL "liquid ripple" (src/scripts/engine/transicao-liquida.ts);
     *  'preta' = a transição preta da v11 em Canvas 2D (desintegrar.ts), que também é o fallback sem WebGL ou com o
     *  contexto perdido. Para reverter tudo: 'preta'. */
    estilo: 'liquida' as 'liquida' | 'preta',
    liquida: {
      /** Estilos nomeados. Cada transição aponta para um deles em `porFaixa` (ou usa 'padrao'). Cores = tokens.css. */
      estilos: {
        padrao: { forma: 'abrir', cobertura: '--ink', anel: ['--sky', '--orange'], intensidadeAnel: 1 },
        // Pronto para a fase 3 (fluxo branco até o vídeo da mesa): fecha em branco, anel azul-claro e laranja sutil.
        'fechar-branco': { forma: 'fechar', cobertura: '--cloud', anel: ['#6CC4FF', '--orange'], intensidadeAnel: 0.45 },
        'fechar-ink': { forma: 'fechar', cobertura: '--ink', anel: ['--sky', '--orange'], intensidadeAnel: 1 },
      } as Record<string, EstiloLiquido>,
      /** Estilo por faixa; a chave é `<trecho>:<saida|chegada>:<loop>` (ex.: 'S1:saida:L0', 'S1:chegada:L2', 'S3:saida:L2').
       *  Faixa que não está aqui usa 'padrao'. Em ?debug=1, `?liquida=<estilo>` força um estilo em todas as faixas. */
      porFaixa: {} as Record<string, string>,
      /** Centro do anel por loop: a andorinha, em fração da imagem do loop (L0 = `guideBird`; L2 = a andorinha no fio). */
      centros: { L0: [0.44, 0.38], L2: [0.66, 0.38], LF: [0.5, 0.45] } as Record<'L0' | 'L2' | 'LF', [number, number]>,
      /** Janela de t em que a tela fica toda na cor de cobertura ('abrir'): a frente da cobertura chega ao canto em
       *  janela[0] e a do destino parte em janela[1]. */
      janelaCobertura: [0.44, 0.56] as [number, number],
      /** Onda do PageTransitionShader: amplitude (fração da altura), frequência (rad por unidade), velocidade
       *  (multiplicada por u_time = t × tempoPorT, então anda com o scroll, nunca com o relógio). */
      onda: { amplitude: 0.04, frequencia: 28, velocidade: 8 },
      tempoPorT: 6,
      /** Força da separação de canais R/G/B (1 = a calculada a partir da onda). */
      aberracao: 0.7,
      /** Amplitude do ruído fluido (3 oitavas) na borda do anel, só perto da frente. */
      bordaFluida: 0.07,
      /** Quanto a frente passa além da tela antes/depois ('abrir'), para sair limpa nas pontas. */
      larguraMacia: 0.3,
      /** Perto de t = 0 e t = 1 (±extremo) o motor pinta o quadro nítido sozinho; o shader já está sem onda ali. */
      extremo: 0.012,
      /** Janela de t em que o tema do texto fica claro-sobre-escuro ('abrir' com cobertura escura). */
      janelaTema: [0.34, 0.66] as [number, number],
      /** Resolução do canvas WebGL em relação aos pixels CSS (o fundo nítido continua em resolução integral). É a de
       *  partida: se o desenho passar de `orcamentoMs` (média móvel de CPU), desce ×0,85 por vez até `resolucaoMin`. */
      resolucao: { desktop: 0.75, mobile: 0.6 },
      orcamentoMs: 6,
      resolucaoMin: 0.3,
    },
    coverMs: 350,
    revealMs: 450,
    shortTotalMs: 500,
    flashInMs: 250,
    flashOutMs: 400,
  },
} as const;
