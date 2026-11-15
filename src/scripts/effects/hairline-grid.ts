/** Grade fixa; os marcadores pertencem às seções e rolam naturalmente com elas. */
export function init(root: HTMLElement): { destroy(): void } {
  const style = document.createElement('style');
  style.textContent = `
    .rov-grade { position: fixed; inset: 0; pointer-events: none; z-index: var(--z-grid); contain: layout style; }
    .rov-grade__colunas, .rov-grade__estrelas { box-sizing: border-box; width: 100%; max-width: var(--max-w); padding-inline: var(--gutter); margin-inline: auto; }
    .rov-grade__colunas { height: 100%; }
    .rov-grade__interior { position: relative; height: 100%; }
    .rov-grade__linha { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--hairline); }
    .rov-grade__estrelas { position: absolute; inset: 0 0 auto; height: 0; pointer-events: none; z-index: var(--z-grid); contain: layout style; }
    .rov-grade__estrela { position: absolute; top: 0; width: 7px; height: 7px; transform: translate3d(-50%, -50%, 0); fill: var(--hairline); opacity: .6; }
    @media (max-width: 819px) { .rov-grade, .rov-grade__estrelas { display: none; } }
  `;
  const overlay = document.createElement('div');
  overlay.className = 'rov-grade';
  overlay.setAttribute('aria-hidden', 'true');
  const colunas = document.createElement('div');
  colunas.className = 'rov-grade__colunas';
  const interior = document.createElement('div');
  interior.className = 'rov-grade__interior';
  const posicoes = ['0%', '33.333333%', '66.666667%', '100%'];
  for (const posicao of posicoes) {
    const linha = document.createElement('div');
    linha.className = 'rov-grade__linha';
    linha.style.left = posicao;
    interior.append(linha);
  }
  colunas.append(interior);
  overlay.append(colunas);
  root.append(style, overlay);

  const marcadores: HTMLElement[] = [];
  for (const secao of root.querySelectorAll<HTMLElement>('[data-section]')) {
    const grupo = document.createElement('div');
    grupo.className = 'rov-grade__estrelas';
    grupo.setAttribute('aria-hidden', 'true');
    const area = document.createElement('div');
    area.className = 'rov-grade__interior';
    for (const posicao of posicoes) {
      const estrela = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      estrela.setAttribute('viewBox', '0 0 7 7');
      estrela.setAttribute('class', 'rov-grade__estrela');
      estrela.style.left = posicao;
      const forma = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      forma.setAttribute('d', 'M3.5 0C3.1 2.2 2.2 3.1 0 3.5c2.2.4 3.1 1.3 3.5 3.5.4-2.2 1.3-3.1 3.5-3.5C4.8 3.1 3.9 2.2 3.5 0Z');
      estrela.append(forma);
      area.append(estrela);
    }
    grupo.append(area);
    secao.append(grupo);
    marcadores.push(grupo);
  }
  return { destroy() { overlay.remove(); style.remove(); marcadores.forEach((grupo) => grupo.remove()); } };
}
