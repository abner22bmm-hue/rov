// Lista única das imagens planejadas para o gerador de imagens do Codex (limite do projeto: 45).
// Ordem = prioridade de geração. `assets.mjs` gera os prompts em midia-originais/img/prompts/ e o ASSETS.md.
export const ESTILO =
  'Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.';

export const IMAGENS = [
  // ---------- Site: 7 imagens de seção (16:10; derivados 800x500 e 1600x1000) ----------
  { nome: 'problema', uso: 'site, seção "problema" (public/media/img/problema-800/1600.webp)', formato: 'paisagem 16:10',
    cena: 'Recepção de uma clínica boutique brasileira à noite, fechada e vazia. Sobre o balcão de madeira escura, um único celular com a tela acesa ilumina suavemente o entorno; o resto do ambiente está em penumbra grafite quente. Sensação de mensagem esperando resposta. Lente 35 mm, altura dos olhos, espaço negativo escuro no terço esquerdo.' },
  { nome: 'sobre', uso: 'site, página Sobre (public/media/img/sobre-*.webp)', formato: 'paisagem 16:10',
    cena: 'Porta de entrada de um pequeno escritório elegante em uma cidade do interior do Brasil ao anoitecer; a porta aberta deixa sair uma luz âmbar quente e uniforme sobre a calçada; fachada em tons grafite quentes, uma planta em vaso ao lado da porta. Convidativo e calmo. Sem pessoas.' },
  { nome: 'solucao-site', uso: 'site, solução Site (public/media/img/solucao-site-*.webp)', formato: 'paisagem 16:10',
    cena: 'Mesa de trabalho em estúdio claro pela manhã, paredes off-white, luz do dia suave pela janela. Um notebook aberto mostra uma página de site completamente desfocada, sem texto legível, ao lado de uma xícara de café e um caderno fechado. Composição limpa, muito espaço livre.' },
  { nome: 'solucao-agente', uso: 'site, solução Agente de IA (public/media/img/solucao-agente-*.webp)', formato: 'paisagem 16:10',
    cena: 'Balcão de mármore claro de uma clínica de estética de alto padrão no fim da tarde, luz âmbar quente. Um celular apoiado em pé mostra uma conversa totalmente desfocada, sem texto legível. Ao fundo, sala de espera elegante e vazia, fora de foco.' },
  { nome: 'solucao-site-e-agente', uso: 'site, solução Site + Agente (public/media/img/solucao-site-e-agente-*.webp)', formato: 'paisagem 16:10',
    cena: 'Mesa de madeira em um showroom de móveis à noite, abajur com luz âmbar quente. Sobre a mesa, um notebook aberto e um celular ao lado, ambos com telas acesas e desfocadas, sem texto legível. Fundo em penumbra grafite quente.' },
  { nome: 'agente-atendimento-whatsapp', uso: 'site, página do agente de atendimento no WhatsApp (public/media/img/agente-atendimento-whatsapp-*.webp)', formato: 'paisagem 16:10',
    cena: 'Mão de uma pessoa segurando um celular em um ateliê elegante; a tela ilumina a mão com luz suave, interface desfocada sem texto nem números. Rosto fora do quadro. Luz âmbar quente ao fundo, profundidade de campo rasa.' },
  { nome: 'contato', uso: 'site, página Contato (public/media/img/contato-*.webp)', formato: 'paisagem 16:10',
    cena: 'Fachada de vidro de um pequeno negócio brasileiro ao anoitecer, porta entreaberta, interior aceso com luz âmbar quente; calçada limpa e seca com reflexo suave. Sensação de convite à conversa. Sem pessoas.' },

  // ---------- Instagram: fotos usadas pelos layouts "blocos" e "citação" (compose-instagram.mjs), se existirem ----------
  // Os layouts "número" e "lista" (P04, P06, P10, P12) são só tipográficos e não pedem foto.
  { nome: 'ig-vitrine', uso: 'Instagram, capa do carrossel P01 "Prazer, ROV" (bloco superior 1080x700)', formato: 'paisagem 3:2',
    cena: 'Rua tranquila de uma cidade brasileira à noite; uma única vitrine acesa com luz âmbar quente entre fachadas escuras. Calçada seca, sem pessoas, sem letreiros.' },
  { nome: 'ig-mesa-dupla', uso: 'Instagram, capa do carrossel P07 "Site + agente" (bloco 888x480)', formato: 'paisagem 16:9',
    cena: 'Notebook aberto e celular lado a lado sobre mesa de madeira clara, telas acesas e desfocadas, luz âmbar de abajur no fim da tarde.' },
  { nome: 'ig-luminaria', uso: 'Instagram, post único P03 "Visão" (faixa superior 1080x560)', formato: 'paisagem 16:9',
    cena: 'Detalhe de uma luminária de parede acesa com luz âmbar quente em parede escura e texturizada de um showroom; muito espaço escuro ao redor.' },
  { nome: 'ig-atelie', uso: 'Instagram, post único P09 "Missão" (faixa superior 1080x500)', formato: 'paisagem 16:9',
    cena: 'Mãos de uma empreendedora organizando peças em uma pequena loja-ateliê pela manhã, luz do dia suave, rosto fora do quadro.' },
];

export function promptCodex(img) {
  return [
    `Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato ${img.formato}.`,
    `Cena: ${img.cena}`,
    `Estilo: ${ESTILO}`,
    `Salve o arquivo final como ${img.nome}.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.`,
  ].join('\n');
}
