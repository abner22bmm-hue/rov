// Trajetória da andorinha guia no S1, para o rastro laranja (src/scripts/effects/orange-trail.ts).
// v12 (05/11/2026): vazio de propósito. A viagem nova (S1: nuvens → cidade → rua → placa da loja) não tem a andorinha
// guia à vista na maior parte do trecho, e a trilha medida no S1 antigo (144 quadros, mergulho nas nuvens) desenharia uma
// linha laranja sem relação com o vídeo. Com menos de 2 pontos o efeito não monta (nenhum SVG, nenhum ouvinte).
// Para religar: medir a andorinha no S1 novo (quadros do conjunto desktop, 60 fps, 0..837; x/y em fração do quadro
// 1440x810) e listar os pontos aqui; a versão antiga está no git (commit 2f642c9).
export const trilhaS1: { quadro: number; x: number; y: number }[] = [];
