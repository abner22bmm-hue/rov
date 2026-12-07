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

export type LoopId = 'L0' | 'L3' | 'L4' | 'LF';

export interface LoopConfig {
  id: LoopId;
  file: string;
  section: SectionId;
  /** Duração do crossfade de fechamento do loop em segundos (padrão 1 s em extract-frames.mjs). */
  fadeSegundos?: number;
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
  // v13 (Briefing 2 — voo nas nuvens, 16/11/2026) + v14 (07/12/2026, voo com o bando): UM arquivo, `S5.mp4` (1920×1080, 30 fps,
  // 24,03 s, 721 quadros), montado com:
  //  - quadros 0–480 iguais aos da v13 (`versao-anterior/v13/S5.mp4`): `novos/S5-croqui-frontal.mp4` (0–192) + `novos/S5b-voo-nuvens.mp4`
  //    (1–192), ambos com crop de 2 px inferior, convertidos juntos a 30 fps, emenda direta sem crossfade no quadro 240;
  //  - crossfade `xfade=fade` de 0,4 s (quadros 480–492) para `novos/S6-voo-bando.mp4` (HEVC 24 fps, 193 quadros, mesmo crop de 2 px,
  //    convertido a 30 fps): a MESMA andorinha segue de lado sobre as nuvens e o bando se junta a ela. Substitui a subida pelo céu
  //    azul até "VOE MAIS ALTO" (quadros 160–432 do S5 v12b), que saltava para outra cena (cidade, fio de poste) sem ligação visual.
  // Dividido por configuração (`recorte`, sem cortar o arquivo) em uma única zona de viagem contínua (`S5,S5b,S6` → `solucoes`):
  //  - S5  = quadros 0–240 (241 quadros, 8,03 s): quadro 0 = fundo de "Como funciona" (`iniciaEm`), rasgo do papel e
  //          andorinha frontal sobre nuvens e floresta; segue sem parar para o S5b (`section: null`).
  //  - S5b = quadros 240–480 (241 quadros, 8,03 s): emenda contínua no quadro 240; a andorinha vira de lado e voa para a
  //          direita sobre o mar de nuvens até o quadro 480 (limpo, antes do crossfade). Segue para o S6 (`section: null`).
  //  - S6  = quadros 480–720 (241 quadros, 8,03 s): inicia no quadro 480 (emenda contínua), crossfade de 0,4 s para o voo com o
  //          bando, que entra pela esquerda. O quadro 720 (o bando sobre as nuvens, céu claro no topo) é o fundo parado de "Soluções".
  // 30 fps nativo nas duas telas; ritmo de 60 vh por segundo (~1443 vh de viagem com conteúdo contínuo por cima).
  // Foco 50 % / 50 % nos três: é o contrato do croqui (cover centralizado) e não pode saltar nas emendas.
  // Tema: o papel e as nuvens claras têm luminância alta no topo sob o header (→ `dark-on-light`) nos três trechos.
  {
    id: 'S5',
    section: null,
    placeholderSeconds: 8.03,
    focus: [0.5, 0.5],
    fps: 'nativo',
    recorte: { de: 0, ate: 240 },
    vhPorSegundo: 60,
    semEmenda: true,
    keyframeInicio: true,
    iniciaEm: '[data-croqui-fim]',
    loopInicio: 'L3',
    theme: 'dark-on-light',
    temaAte: { tema: 'dark-on-light', ate: 0.5 },
  },
  {
    id: 'S5b',
    arquivo: 'S5',
    recorte: { de: 240, ate: 480 },
    section: null,
    placeholderSeconds: 8.03,
    focus: [0.5, 0.5],
    fps: 'nativo',
    vhPorSegundo: 60,
    semEmenda: true,
    theme: 'dark-on-light',
  },
  {
    id: 'S6',
    arquivo: 'S5',
    recorte: { de: 480, ate: 720 },
    section: 'solucoes',
    placeholderSeconds: 8.03,
    focus: [0.5, 0.5],
    fps: 'nativo',
    vhPorSegundo: 60,
    semEmenda: true,
    theme: 'dark-on-light',
  },
  // v15 (07/12/2026): após S6 ("Soluções") entram L4 (loop 3D ROV + bando), S7 (mergulho pelas nuvens) e S8 (pouso na Agência ROV):
  //  - L4 (`novos/L0b-loop-rov-bando-1080p.mp4`, crossfade 0,25 s) toca atrás de "Por que a ROV" e "Prova".
  //  - S7 (`novos/S-mergulho-nuvens-1080p.mp4`, 10,04 s, 24 fps, 241 quadros) nasce do 1º quadro de L4 (`semEmenda`, saída WebGL)
  //    e leva "Pra quem é" e "Perguntas" através das nuvens até a floresta. Topo claro sob o header (`dark-on-light`) após 7%.
  //  - S8 (`novos/S-pouso-agencia-rov-1080p.mp4`, 8,04 s, 24 fps, 193 quadros) continua o mergulho (`S7 → S8`, fusão de 3 quadros na emenda),
  //    rasa a copa e pousa no telhado da "AGÊNCIA ROV" para "Contato" (`light-on-dark` após 9%, sobre a floresta/clareira).
  {
    id: 'S7',
    section: 'pra-quem',
    placeholderSeconds: 10.04,
    focus: [0.5, 0.5],
    fps: 'nativo',
    vhPorSegundo: 50,
    semEmenda: true,
    loopInicio: 'L4',
    theme: 'dark-on-light',
    temaAte: { tema: 'light-on-dark', ate: 0.07 },
  },
  {
    id: 'S8',
    section: 'contato',
    placeholderSeconds: 8.04,
    focus: [0.5, 0.5],
    fps: 'nativo',
    vhPorSegundo: 50,
    theme: 'light-on-dark',
    temaAte: { tema: 'dark-on-light', ate: 0.09 },
  },
];

export const loops: LoopConfig[] = [
  { id: 'L0', file: 'L0-hero-loop', section: 'hero' },
  // v12 fase 3: o L2 (fio) saiu do fluxo (o arquivo continua em assets/videos). O L3 (a mesa) toca atrás de "A ROV responde" e de "Módulos".
  { id: 'L3', file: 'L3-mesa-loop', section: 'rov-faz' },
  // v15 (07/12/2026): L4 (novos/L0b-loop-rov-bando-1080p.mp4) fecha em 0,25 s para evitar dupla exposição das asas.
  { id: 'L4', file: 'L4-rov-bando-loop', section: 'por-que', fadeSegundos: 0.25 },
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

/** v15: pontes de chegada direta (sem tela branca) entre um trecho parado (`S6`) e um loop de meio de página (`L4`). */
export const pontes = [
  { depoisDe: 'S6', loop: 'L4' as LoopId, faixa: '[data-faixa="L4"]' },
] as const;

export const motion = {
  /** Loop exibido enquanto a seção está parada, quando o manifest não define um vídeo próprio. v12 fase 3: o L3 (a mesa)
   *  serve "A ROV responde" e "Módulos"; v15: L4 serve "Por que a ROV" e "Prova". */
  loopPorSecao: {
    'rov-faz': 'L3',
    modulos: 'L3',
    'por-que': 'L4',
  } as Partial<Record<SectionId, LoopId>>,
  /** Tema do texto sobre cada loop quando difere do calculado pelo manifest (a mesa é clara). */
  temaDoLoop: { L3: 'dark-on-light', L4: 'light-on-dark' } as Partial<Record<LoopId, Theme>>,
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
  loopFocus: { L0: [0.6, 0.5], L3: [0.5, 0.5], L4: [0.5, 0.5], LF: [0.5, 0.5] } as Record<LoopId, [number, number]>,
  transitions: {
    /** Troca loop de vídeo ↔ filme do scroll:
     *  'rolagem' = o loop é desenhado no próprio canvas e se desintegra no filme conforme a rolagem
     *  (faixa própria de scroll, reversível); 'nuvem' = cobertura branca de meio-tom por tempo (legado). */
    modo: 'rolagem' as 'rolagem' | 'nuvem',
    /** Percurso próprio de scroll (em vh) para cada transição loop ↔ filme, somado à zona sem roubar do filme.
     *  SINCRONIA OBRIGATÓRIA com `.faixa-fechar` em `src/pages/index.astro` (`height: 120vh;`). */
    percursoVh: 120,
    /** Fallback Canvas 2D (também usado quando `estilo: 'preta'` ou sem WebGL): parâmetros compartilhados com a estética digital. */
    corPreto: '#03060C',
    janelaPreto: [0.4, 0.64] as [number, number],
    sementeLaranja: true,
    poeira: { desktop: 150, mobile: 50 },
    arrastoMaxPx: { saida: 46, chegada: 34 },
    integralSaida: { desktop: 0.88, mobile: 0.84 },
    integralChegada: 0.001,
    /** Resolução das camadas do efeito Canvas 2D em relação aos pixels CSS; as pontas seguem em resolução integral. */
    resolucaoEfeito: { desktop: 0.6, mobile: 0.45 },
    barrasGlitch: { desktop: 26, mobile: 14 },
    /** Estilo da transição loop ↔ filme. 'liquida' = transição tecnológica/robótica WebGL 1 (src/scripts/engine/transicao-liquida.ts)
     *  com fallback digital 2D fiel por estilo em `desintegrar.ts`; 'preta' força diretamente o motor 2D. */
    estilo: 'liquida' as 'liquida' | 'preta',
    liquida: {
      /** Estilos nomeados. Cada transição aponta para um deles em `porFaixa` (ou usa 'padrao'). Cores = tokens.css. */
      estilos: {
        padrao: { forma: 'abrir', cobertura: '--ink', anel: ['--sky', '--orange'], intensidadeAnel: 1 },
        // v12 fase 3: ligado em 'S1:chegada:L3' (o fim da loja fechada desmonta digitalmente até branco puro --cloud).
        'fechar-branco': { forma: 'fechar', cobertura: '--cloud', anel: ['#6CC4FF', '--orange'], intensidadeAnel: 0.55, laranja: 0.45 },
        'fechar-ink': { forma: 'fechar', cobertura: '--ink', anel: ['--sky', '--orange'], intensidadeAnel: 1 },
        // v13: do L3 (a mesa) para o croqui frontal. Cobertura = #E0DDDF (medido no quadro 0 do S5 novo), feixe azul do croqui com laranja sutil.
        papel: { forma: 'abrir', cobertura: '#E0DDDF', anel: ['--croqui-linha', '--orange'], intensidadeAnel: 0.65, laranja: 0.28 },
      } as Record<string, EstiloLiquido>,
      /** Estilo por faixa; a chave é `<trecho>:<saida|chegada>:<loop>`. Faixa que não está aqui usa 'padrao'.
       *  Em ?debug=1, `?liquida=<estilo>` força um estilo em todas as faixas. */
      porFaixa: {
        'S1:chegada:L3': 'fechar-branco',
        'S5:saida:L3': 'papel',
      } as Record<string, string>,
      /** Centro óptico da transição por loop: posição da andorinha em fração da imagem do loop. */
      centros: { L0: [0.44, 0.38], L3: [0.43, 0.5], L4: [0.39, 0.46], LF: [0.5, 0.45] } as Record<LoopId, [number, number]>,
      /** Janela central da virada óptica (`abrir`): troca por faixas horizontais + feixe óptico limpo. */
      janelaCobertura: [0.44, 0.56] as [number, number],
      /** Ponto de t a partir do qual o modo 'fechar' estabiliza em 100% da cor de cobertura (`#FDFDFE`). */
      fecharEstavelT: 0.72,
      /** Tamanho da célula da matriz digital em pixels CSS lógicos (mantém densidade constante em qualquer DPR/escala). */
      celulaPx: { desktop: 10, mobile: 8 },
      /** Deslocamento máximo horizontal das fatias robóticas e da franja cromática R/B em pixels CSS. */
      arrastoGlitchPx: { desktop: 46, mobile: 28 },
      aberracaoPx: { desktop: 9, mobile: 6 },
      /** Parâmetros legados mantidos por compatibilidade de assinatura/telemetria. */
      onda: { amplitude: 0.04, frequencia: 28, velocidade: 8 },
      tempoPorT: 6,
      aberracao: 1,
      bordaFluida: 0.07,
      larguraMacia: 0.3,
      /** Em t <= extremo e t >= 1 - extremo o motor entrega o quadro 1:1 integral com 0% de artefatos. */
      extremo: 0.001,
      /** Janela de t em que o tema do texto segue a cobertura ('abrir' com cobertura escura). */
      janelaTema: [0.34, 0.66] as [number, number],
      /** Resolução fixa do canvas WebGL em relação aos pixels CSS (determinística para reversibilidade ao scroll;
       *  as pontas seguem em resolução integral e 0,30/0,25 alinha exatamente 3×3 / 2×2 px por célula digital). */
      resolucao: { desktop: 0.3, mobile: 0.25 },
      /** Celular: durante o shader da faixa, o canvas principal desce ao tamanho do buffer WebGL (cópia 1:1, o compositor
       *  amplia por CSS) em vez de reamostrar 0,25× → tela inteira na CPU a cada quadro. Pontas e filme seguem no DPR. */
      canvasReduzido: { desktop: false, mobile: true },
      orcamentoMs: 6,
      resolucaoMin: 0.25,
    },
    coverMs: 350,
    revealMs: 450,
    shortTotalMs: 500,
    flashInMs: 250,
    flashOutMs: 400,
  },
} as const;
