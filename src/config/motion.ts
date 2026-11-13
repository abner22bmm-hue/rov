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
  /** Sobrescreve dimensões/qualidade WebP apenas para este trecho (sem alterar o padrão dos demais). */
  webp?: {
    desktop?: { w?: number; h?: number; q?: number };
    mobile?: { w?: number; h?: number; q?: number };
  };
  /** v12: quadros iniciais a descartar na normalização (sobra preta da edição; só os de luminância média < 25).
   *  Conta quadros do fps normalizado (o maior entre desktop e mobile). */
  pularInicio?: number;
  /** v12: ritmo deste trecho, em vh de scroll por segundo de vídeo (sobrepõe `travelVhPerSecond[SemTexto]`). */
  vhPorSegundo?: number;
  /** v12 fase 3: não funde o começo deste trecho com o fim do anterior (o 1º quadro precisa ser o do vídeo, puro). */
  semEmenda?: boolean;
  /** v12 fase 3: gera também o 1º quadro como keyframe (`<id>-inicio-*.webp`), para o fundo estático da seção que o usa. */
  keyframeInicio?: boolean;
  /** v12 fase 3: seletor (dentro da zona) de um elemento; o filme só começa quando ele chega ao topo da tela. Até lá o
   *  quadro 0 fica parado (a seção presa "Como funciona", cujo croqui é o quadro 0). */
  iniciaEm?: string;
  /** v12 (06/11): nome do vídeo em assets/videos/ (sem extensão) quando difere do `id`. Dois trechos podem recortar o MESMO arquivo
   *  (S5 e S6 dividem `S5.mp4`, o S5 estendido), cada um com o seu `recorte`. */
  arquivo?: string;
  /** v12 (06/11): só os quadros de `de` a `ate` (ambos inclusive, base 0) do vídeo normalizado, depois do `pularInicio`. O pipeline
   *  recorta sem cortar o arquivo. Um quadro de corte compartilhado (o `ate` de um trecho = o `de` do seguinte) faz a emenda contínua.
   *  Conta quadros do fps normalizado (o maior entre desktop e mobile; com `fps: 'nativo'`, os quadros do vídeo). */
  recorte?: { de: number; ate: number };
  /** v12 fase 3: loop de onde a zona sai (a faixa de saída), quando não é o da seção anterior no manifest. */
  loopInicio?: LoopId;
  /** v12 fase 3: no começo do trecho (progresso < `ate`) o fundo é claro e o texto fica escuro (o papel do croqui). */
  temaAte?: { tema: Theme; ate: number };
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
  /** Quanto do anel vira a 2ª cor (0 = só a 1ª, 1 = metade/metade ao longo da onda; padrão 1). Laranja sutil = ~0,3. */
  laranja?: number;
  /** Centro do anel: fração da IMAGEM do loop (a andorinha); a conversão para a tela usa a mesma conta de cover do loop.
   *  Sem ele, vale `liquida.centros[loop]`. */
  centro?: [number, number];
}

export type LoopId = 'L0' | 'L3' | 'LF';

export interface LoopConfig {
  id: LoopId;
  file: string;
  section: SectionId;
}

/** Ordem do filme. A ordem desta lista é a verdade (não a ordem alfabética dos arquivos). */
export const chapters: ChapterConfig[] = [
  // v12 (05/11/2026): UM vídeo substitui a viagem inteira do hero (antigos S1 + S1b + S2, em assets/videos/versao-anterior/v11/):
  // nuvens → cidade ao pôr do sol → rua → a andorinha pousa na placa de uma loja de portas fechadas.
  // v12 (13/11/2026, novos/S1-novo-1105.mp4): versão nova em 1920×1080, 50 fps, 15,18 s, 759 quadros (H.264; áudio AAC descartado
  // na extração; a versão anterior de 60 fps / 838 quadros está preservada em assets/videos/versao-anterior/v12b/S1.mp4).
  // Sem quadros pretos no começo (luminância média ~168 já no quadro 0), então não há `pularInicio`.
  // Os 759 quadros entram a 50 fps nas duas telas (100% das poses únicas, incluindo a rampa de 31–38 fps em 6–8 s, sem
  // deriva de fase 25 fps sobre a cadência 2-2-2-3). No celular, 640×360 em q:74 mantém o conjunto em ~11,9 MB (< 12 MB)
  // com menor custo de decodificação por quadro e sem alterar os demais trechos.
  // Ritmo ajustado para `vhPorSegundo: 80` (15,18 s × 80 = 1214 vh ≈ 12,1 telas de filme, mantendo o conforto de ~12 telas).
  // Cue `pouso-no-fio` (acende o "visto" da conversa em "O problema"): quadro 685 (base 0, ~13,70 s), em que as garras tocam
  // e firmam na borda da placa azul (conferido quadro a quadro; a andorinha ainda bate as asas nos quadros seguintes).
  {
    id: 'S1',
    section: 'problema',
    placeholderSeconds: 15.18,
    focus: [0.58, 0.38],
    fps: { desktop: 50, mobile: 50 },
    webp: { mobile: { w: 640, h: 360, q: 74 } },
    vhPorSegundo: 80,
    cues: [{ frame: 685, name: 'pouso-no-fio' }],
  },
  // v12 fase 3: S3 e S4 saíram do fluxo (os arquivos continuam em assets/videos). "A ROV responde" e "Módulos" correm sobre o
  // loop L3 (a mesa); depois dele vem o S5.
  // S5 estendido ("Voe mais alto", 06/11/2026): UM arquivo, `S5.mp4` (1920×1080, 30 fps, 14,43 s, 433 quadros; o anterior, 24 fps e
  // 143 quadros, está em assets/videos/versao-anterior/v12a/; a cópia original continua em assets/videos/novos/). É dividido por
  // configuração (`recorte`, sem cortar o arquivo) no quadro 160 (5,33 s), igual ao último quadro do S5 antigo (SSIM 0,92 contra
  // o vizinho 0,89; o melhor de 155–165):
  //  - S5 = quadros 0–160: croqui → o papel rasga → andorinha real no poste. O quadro 0 é o fundo de "Como funciona" (o motor o segura
  //    enquanto a seção está presa: `iniciaEm`) e o 160, o de "Reativação" (parado).
  //  - S6 = quadros 160–432: a andorinha sai voando, atravessa as nuvens e chega ao bando com o letreiro "VOE MAIS ALTO" (embutido no
  //    vídeo, exceção à regra 2 pedida pelo Tony). O 432 é o fundo de "Soluções" (parado). Quadro 160 = primeiro de S6 (emenda contínua).
  // 30 fps nativo nas duas telas; ritmo de 85 vh por segundo, como o S1. Sem emenda: o 1º quadro do S5 é o papel puro.
  // Foco 50 % / 50 % nos dois: é o contrato do croqui (cover centralizado) e não pode mudar na emenda S5 → S6 (o recorte do celular
  // saltaria). O papel domina até o quadro ~80 de 160 (progresso 0,5).
  {
    id: 'S5',
    section: 'reativacao',
    placeholderSeconds: 6,
    focus: [0.5, 0.5],
    fps: 'nativo',
    recorte: { de: 0, ate: 160 },
    vhPorSegundo: 85,
    semEmenda: true,
    keyframeInicio: true,
    iniciaEm: '[data-croqui-fim]',
    loopInicio: 'L3',
    temaAte: { tema: 'dark-on-light', ate: 0.5 },
  },
  // O céu azul do fim do vídeo tem nuvens claras e a luminância média passaria do limite do pipeline: o tema (links do header
  // brancos) é fixo em light-on-dark, da "Reativação" até "Soluções".
  {
    id: 'S6',
    arquivo: 'S5',
    recorte: { de: 160, ate: 432 },
    section: 'solucoes',
    placeholderSeconds: 9,
    focus: [0.5, 0.5],
    fps: 'nativo',
    vhPorSegundo: 85,
    semEmenda: true,
    theme: 'light-on-dark',
    // O quadro 160 segue parado até a "Reativação" sair inteira da tela (o marco fica no topo da zona vazia, index.astro).
    iniciaEm: '[data-subida-ini]',
  },
  { id: 'S7', section: 'por-que', placeholderSeconds: 8 },
  { id: 'S8', section: 'pra-quem', placeholderSeconds: 8 },
  { id: 'S9', section: 'contato', placeholderSeconds: 8 },
];

export const loops: LoopConfig[] = [
  { id: 'L0', file: 'L0-hero-loop', section: 'hero' },
  // v12 fase 3: o L2 (fio) saiu do fluxo (o arquivo continua em assets/videos). O L3 (a mesa) toca atrás de "A ROV responde" e de "Módulos".
  { id: 'L3', file: 'L3-mesa-loop', section: 'rov-faz' },
  { id: 'LF', file: 'LF-footer-loop', section: 'rodape' },
];

/** Divisores de meio-tom nas bordas das seções (MOTION efeito 3): só nas emendas em que o fundo fica liso.
 *  Chave = id HTML da seção (o `secao` se repete: prova e perguntas dividem o fundo de por-que e pra-quem).
 *  borda = onde a nuvem encosta; altura em vh; densidade 0–1 (discreta, para não competir com o texto). */
export const divisoresMeioTom: Record<string, { borda: 'topo' | 'base'; alturaVh: number; densidade: number }> = {
  // v11 (D8): vazio — o texto agora corre sobre as zonas de viagem e as nuvens de meio-tom ficariam atrás dele.
  // O código dos divisores continua em Secao.astro; para voltar, repor as entradas (solucoes, por-que, pra-quem, contato).
};

/**
 * v12 fase 3: o fundo entre o fim do S1 (a loja fechada, parada sob "O problema") e o S5, amarrado ao DOM:
 *   fim do S1 → faixa `fechar` (líquida 'fechar-branco', o S1 fecha em branco) → branco parado (o título de "A ROV
 *   responde" entra) → o L3 aparece do branco (`aparecer`, pelo scroll) → o L3 toca em loop → faixa de saída do L3 (a
 *   zona do S5, estilo 'papel') → croqui (quadro 0 do S5 parado) → o S5 toca.
 */
export const fluxo = {
  /** Trecho cujo último quadro fica parado sob "O problema" e depois fecha em branco. */
  depoisDe: 'S1',
  /** Loop que aparece do branco. */
  loop: 'L3' as LoopId,
  /** Espaçador (index.astro) que é a faixa de `fechar`: t vai de 0 a 1 enquanto ele passa pela tela. */
  fechar: '[data-faixa="fechar"]',
  /** O L3 aparece enquanto o título de "A ROV responde" sobe na tela: t = 0 com o topo dele a `deVh` do topo da tela e t = 1
   *  com o topo a `ateVh`. Antes disso o branco fica parado. */
  aparecer: { alvo: '[data-rovfaz-titulo]', deVh: 42, ateVh: 12 },
} as const;

export const motion = {
  /** Loop exibido enquanto a seção está parada, quando o manifest não define um vídeo próprio. v12 fase 3: o L3 (a mesa)
   *  serve "A ROV responde" e "Módulos"; "O problema" corre sobre o último quadro do S1 (nenhum loop). */
  loopPorSecao: {
    'rov-faz': 'L3',
    modulos: 'L3',
  } as Partial<Record<SectionId, LoopId>>,
  /** Tema do texto sobre cada loop quando difere do calculado pelo manifest (a mesa é clara). */
  temaDoLoop: { L3: 'dark-on-light' } as Partial<Record<LoopId, Theme>>,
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
   *  atrasado. No desktop, o Lenis já suaviza a roda (`lerp: 0.1`), então `45 ms` reduz atraso composto mantendo saltos de
   *  barra macios; no celular (toque nativo sem Lenis, com S1 a 50 fps e S5–S6 a 30 fps), `75 ms` responde rápido sem engasgar.
   *  `misturaQuadros` = crossfade entre o quadro N e o N+1 conforme a fração (só se o vizinho já estiver
   *  decodificado; não aumenta a memória). Desligado no celular: dobra preenchimentos com alpha no canvas e gera dupla imagem em movimentos rápidos quando parado no meio do passo.
   *  `paradaPx` = distância (px) abaixo da qual o filme encosta no alvo e para. */
  suavizacao: { tauMs: { desktop: 45, mobile: 75 }, misturaQuadros: { desktop: true, mobile: false }, paradaPx: 0.4 },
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
   *  cada vez (um quadro desktop decodificado ocupa ~4,7 MB; no celular ~0,9–1,2 MB). */
  frameCache: { chapters: 3, decoded: { desktop: 40, mobile: 56 } },
  /** Cores do degradê placeholder (padrão vibrante do MOTION.md). */
  placeholderColors: ['#0099FF', '#36ADFF', '#E9F5FF', '#6CC4FF', '#0089E6', '#FFFFFF', '#4FB6FF', '#BFE3FF', '#0077D9', '#A8D8FF'],
  /** Andorinha guia no primeiro quadro do L0 (v12: vídeo novo; fração do quadro, perto do corpo da andorinha da frente). */
  guideBird: { x: 0.44, y: 0.38 },
  /** Posição de cada loop no recorte "cover", na semântica do CSS `object-position` (no celular corta as laterais):
   *  vídeo, pôster no canvas, máscara do ROV e anéis usam a mesma conta. */
  loopFocus: { L0: [0.6, 0.5], L3: [0.5, 0.5], LF: [0.5, 0.5] } as Record<LoopId, [number, number]>,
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
        // v12 fase 3: ligado em 'S1:chegada:L3' (o fim da loja fechada fecha em branco).
        'fechar-branco': { forma: 'fechar', cobertura: '--cloud', anel: ['#6CC4FF', '--orange'], intensidadeAnel: 0.45, laranja: 0.45 },
        'fechar-ink': { forma: 'fechar', cobertura: '--ink', anel: ['--sky', '--orange'], intensidadeAnel: 1 },
        // v12 fase 3: do L3 (a mesa) para o croqui. Cobertura = o papel do quadro 0 do S5 (medido: #F4F4F0; o token --papel,
        // #F8F6F7, é um pouco mais claro e deixaria uma emenda), anel = o azul do croqui com laranja bem sutil.
        papel: { forma: 'abrir', cobertura: '#F4F4F0', anel: ['--croqui-linha', '--orange'], intensidadeAnel: 0.6, laranja: 0.28 },
      } as Record<string, EstiloLiquido>,
      /** Estilo por faixa; a chave é `<trecho>:<saida|chegada>:<loop>` (ex.: 'S1:saida:L0', 'S1:chegada:L2', 'S3:saida:L2').
       *  Faixa que não está aqui usa 'padrao'. Em ?debug=1, `?liquida=<estilo>` força um estilo em todas as faixas. */
      porFaixa: {
        'S1:chegada:L3': 'fechar-branco',
        'S5:saida:L3': 'papel',
      } as Record<string, string>,
      /** Centro do anel por loop: a andorinha, em fração da imagem do loop (L0 = `guideBird`; L3 = a andorinha na mesa). */
      centros: { L0: [0.44, 0.38], L3: [0.43, 0.5], LF: [0.5, 0.45] } as Record<LoopId, [number, number]>,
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
