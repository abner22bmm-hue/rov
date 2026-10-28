// Roteiro da viagem 3D (/teste-3d/viagem/): fonte única dos trechos do scroll, da ordem das estações,
// dos textos, dos arquivos e dos níveis de qualidade. Todos os módulos de src/scripts/viagem/ leem daqui;
// mudar um trecho, um texto ou uma posição é mudar só este arquivo.

/** Trechos do progresso p (0 a 1) da seção. Cada um é [início, fim). */
export const TRECHOS = {
  porta: [0, 0.1],
  travessia: [0.1, 0.16],
  atendimento: [0.16, 0.32],
  pagamento: [0.32, 0.48],
  agenda: [0.48, 0.64],
  rematricula: [0.64, 0.8],
  tela: [0.8, 1],
};

/** Altura da trilha de rolagem da seção, em múltiplos da altura da tela. */
export const TRILHA_TELAS = 10;

// Mundo em metros, y para cima, a câmera avança para -z. A porta fica em z = 0 com o vão aceso para dentro.
// ponytail: posições fixas pensadas para 16:9; a integração ajusta enquadramento por proporção na câmera, não aqui.
export const MUNDO = {
  porta: { posicao: [0, 0, 0] },
  sala: { largura: 30, profundidade: 70, altura: 12 },
  // Câmera de cada estação: de onde olha quando o robô está em destaque (t = 1 na estação).
  tela: { posicao: [0, 4.2, -58], largura: 16, altura: 9 },
};

/** Clipes de captura de movimento (só esqueleto) usados por todos os robôs. */
export const ANIMACOES = '/media/3d/robo-animacoes.glb';

/**
 * Estações dos robôs, na ordem da viagem. `base` é o clipe parado em laço; `gesto` é o clipe guiado
 * pelo scroll na estação (null = gesto feito em código). `posicao` é o ponto no chão onde o robô fica de frente para +z
 * (para a câmera que chega). `modulo` é o arquivo em src/scripts/viagem/robos/.
 * Textos: só do portfólio da ROV (Ativo ou Aprovado), sem percentual, número de resultado ou case.
 */
export const ESTACOES = [
  {
    id: 'atendimento',
    modulo: 'atendimento',
    base: 'ouvir',
    gesto: 'telefone',
    glb: '/media/3d/robo-atendimento.glb',
    posicao: [-1.6, 0, -12],
    rotulo: 'Agente',
    nome: 'Agente de Atendimento',
    frase: 'Responde todo contato no WhatsApp em segundos, 24 horas por dia.',
  },
  {
    id: 'pagamento',
    modulo: 'pagamento',
    base: 'ouvir',
    gesto: 'relogio',
    glb: '/media/3d/robo-pagamento.glb',
    posicao: [1.6, 0, -22],
    rotulo: 'Módulo',
    nome: 'Pagamento em Dia',
    frase: 'Lembra o cliente antes do vencimento e no dia, com link de pagamento ou Pix.',
  },
  {
    id: 'agenda',
    modulo: 'agenda',
    base: 'ouvir',
    gesto: 'mao-aberta',
    glb: '/media/3d/robo-agenda.glb',
    posicao: [-1.6, 0, -32],
    rotulo: 'Módulo',
    nome: 'Agenda Sem Falta + Pós-venda',
    frase:
      'Confirma o horário, remarca na hora e oferece a vaga cancelada para quem está na lista de espera. Depois do atendimento, pergunta a nota e convida para avaliar no Google.',
  },
  {
    id: 'rematricula',
    modulo: 'rematricula',
    base: 'ouvir',
    gesto: null,
    glb: '/media/3d/robo-rematricula.glb',
    posicao: [1.6, 0, -42],
    rotulo: 'Campanha',
    nome: 'Rematrícula',
    frase: 'Envia o link de rematrícula, lembra quem ainda não concluiu e mostra ao diretor, todo dia, quantas famílias faltam.',
    nota: 'Para escolas e cursos que já são clientes da ROV.',
  },
];

/** Textos da porta e do telão (os botões vêm de src/lib/site.ts: links.whatsapp e links.diagnostico). */
export const TEXTOS = {
  porta: {
    titulo: 'A sua empresa atende quando ninguém mais está atendendo.',
    texto:
      'A ROV coloca inteligência artificial para trabalhar no atendimento de pequenas e médias empresas: um agente que responde no seu WhatsApp a qualquer hora e um site que apresenta o seu negócio do jeito certo.',
  },
  tela: {
    titulo: 'A ROV também entrega o seu site',
    texto: 'Um site rápido e claro, que apresenta a sua empresa e leva o visitante direto para o WhatsApp.',
  },
};

/** Páginas reais do site da ROV mostradas no telão (capturadas do build por scripts/capturar-site-viagem.mjs). */
export const PAGINAS_TELA = ['/', '/solucoes/', '/agentes/', '/contato/'];

/**
 * Níveis de qualidade. A integração escolhe o inicial pelo aparelho e a guarda de desempenho desce um nível
 * por vez (alto → médio → baixo → imagens fixas) sem mexer no layout.
 */
export const QUALIDADE = {
  alto: { razaoPixels: 2, particulas: 6000, sombras: 2048, posProcessamento: true, bloom: 1 },
  medio: { razaoPixels: 1.5, particulas: 2500, sombras: 1024, posProcessamento: true, bloom: 0.5 },
  baixo: { razaoPixels: 1, particulas: 900, sombras: 0, posProcessamento: false, bloom: 0 },
};

/** Orçamento por quadro no nível alto (o baixo usa metade). */
export const ORCAMENTO = { chamadas: 70, triangulos: 350000, quadroMs: 16 };

/** Limite da guarda de desempenho: mediana de 30 quadros acima disto desce um nível. */
export const GUARDA_MS = 50;

const limitar = (x) => Math.min(1, Math.max(0, x));

/** Progresso local (0 a 1) de p dentro de um trecho. */
export function local(p, [inicio, fim]) {
  return limitar((p - inicio) / (fim - inicio));
}

/** Suavização padrão dos movimentos (smoothstep). */
export function suave(t) {
  const x = limitar(t);
  return x * x * (3 - 2 * x);
}

/** Trecho em que p está (o último quando p = 1). */
export function trechoDe(p) {
  const nomes = Object.keys(TRECHOS);
  return nomes.find((n) => p >= TRECHOS[n][0] && p < TRECHOS[n][1]) ?? nomes[nomes.length - 1];
}
