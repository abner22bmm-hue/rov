// Roteiro da viagem 3D (/teste-3d/viagem/): fonte única dos trechos do scroll, da ordem das estações,
// dos textos, dos arquivos e dos níveis de qualidade. Todos os módulos de src/scripts/viagem/ leem daqui;
// mudar um trecho, um texto ou uma posição é mudar só este arquivo.

/**
 * Duração de cada trecho, em alturas de tela de rolagem. As estações dos robôs têm 1,6 tela cada; a trilha cresce
 * quando entra um trecho novo, as estações não encurtam.
 */
export const TELAS_POR_TRECHO = {
  porta: 1,
  travessia: 0.6,
  atendimento: 1.6,
  pagamento: 1.6,
  agenda: 1.6,
  rematricula: 1.6,
  tela: 2,
  vitrine: 3.4,
};

/** Altura da trilha de rolagem da seção, em múltiplos da altura da tela. */
export const TRILHA_TELAS = Object.values(TELAS_POR_TRECHO).reduce((soma, telas) => soma + telas, 0);

/** Quanto um trecho de p dura em relação ao layout original de 10 telas (para durações dadas em p). */
export const FATOR_TRECHO = 10 / TRILHA_TELAS;

/** Trechos do progresso p (0 a 1) da seção, derivados das telas de cada um. Cada um é [início, fim). */
export const TRECHOS = (() => {
  let acumulado = 0;
  const trechos = {};
  for (const [nome, telas] of Object.entries(TELAS_POR_TRECHO)) {
    const inicio = acumulado / TRILHA_TELAS;
    acumulado += telas;
    trechos[nome] = [inicio, nome === 'vitrine' ? 1 : acumulado / TRILHA_TELAS];
  }
  return trechos;
})();

// Mundo em metros, y para cima, a câmera avança para -z. A porta fica em z = 0 com o vão aceso para dentro.
// ponytail: posições fixas pensadas para 16:9; a integração ajusta enquadramento por proporção na câmera, não aqui.
export const MUNDO = {
  porta: { posicao: [0, 0, 0] },
  sala: { largura: 30, profundidade: 70, altura: 12 },
  // Câmera de cada estação: de onde olha quando o robô está em destaque (t = 1 na estação).
  tela: { posicao: [0, 4.2, -58], largura: 16, altura: 9 },
  // Palco da vitrine: no chão, entre a Rematrícula e o telão (que se apaga quando a vitrine entra). A câmera
  // enquadra a página em montagem (`pagina`, largura e altura em m) e depois o notebook com o celular (`grupo`).
  vitrine: { posicao: [0, 0, -54.5], foco: [0, 1.0], pagina: 2.8, paginaAltura: 1.9, grupo: 4.3, grupoAltura: 2.5 },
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

/**
 * Textos da porta, do telão e da vitrine (os botões vêm de src/lib/site.ts: links.whatsapp e links.diagnostico).
 * Os da vitrine só repetem o que já está em src/pages/solucoes/site.astro (lead, entregas e chamada).
 */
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
  vitrine: {
    rotulo: 'Site institucional',
    titulo: 'Um site que apresenta a sua empresa e leva o cliente até você.',
    texto: 'Rápido, claro e feito para o celular, com o WhatsApp sempre à mão e publicado no domínio da sua empresa.',
    chamada: 'Vamos conversar sobre o site da sua empresa?',
  },
};

/**
 * Páginas reais do site da ROV mostradas no telão (capturadas do build por scripts/capturar-site-viagem.mjs).
 * A home (`/`) não entra: ela é a própria viagem. Cada página precisa de um primeiro trecho de caminho diferente
 * (`/solucoes/`, `/agentes/`...), porque o telão acha o arquivo `site-<primeiro trecho>-<largura>.webp`.
 */
export const PAGINAS_TELA = ['/solucoes/', '/agentes/', '/sobre/', '/contato/'];

/**
 * Capturas reais que a vitrine mostra nos aparelhos. Mostram a página do site institucional (`/solucoes/site/`, a
 * que a ROV vende), que não está no telão: o notebook, no computador; o celular, na versão de celular da mesma
 * página, como o visitante a vê. `pagina` é o nome do arquivo `site-<pagina>-<largura>.webp` e `url` é a página
 * capturada (`scripts/capturar-site-viagem.mjs` tira também estas capturas).
 *
 * `recorte` é a região da captura que vira textura: [x, y, largura, altura] em px do arquivo de 1440 (o de 720 usa a
 * metade). O notebook (página de 1440 px de largura) rola de cima para baixo até o fim do recorte: vai do topo da
 * página até o fim da seção "O que você recebe" (texto, foto e lista), que é o que fica na tela quando ele para.
 * O celular usa `viewport` [largura, altura, escala]: a página renderizada em 390 x 840 px com escala 1,6, no formato
 * exato da tela dele, sem rolagem (a primeira tela do celular). O arquivo "1440" dele tem 624 x 1344 px: a largura é
 * a da tela do aparelho, não 1440.
 */
export const CAPTURAS_VITRINE = {
  notebook: { pagina: 'solucoes-site', url: '/solucoes/site/', recorte: [0, 0, 1440, 1410] },
  celular: { pagina: 'solucoes-site-celular', url: '/solucoes/site/', viewport: [390, 840, 1.6], recorte: [0, 0, 624, 1344] },
};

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
