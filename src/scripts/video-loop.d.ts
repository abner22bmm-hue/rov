export function initLoops(opcoes: {
  regime: 'SERENO' | 'INTENSO';
  raiz?: ParentNode;
  seletor?: string;
}): { destruir(): void };
