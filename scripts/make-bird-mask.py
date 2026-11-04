"""Máscara das andorinhas do hero (docs/MOTION.md, efeito 0).

Entrada : assets/keyframes/from-video/L0-inicio.png (reserva: assets/keyframes/K0.png)
Saída   : public/masks/L0-birds.png (preto e branco, branco = andorinha, mesmo tamanho da entrada)
          public/masks/L0-texto.png (RGBA preto; alfa 255 onde NÃO há andorinha, para mask-image)

Usa rembg (modelo u2net) em passadas, uma andorinha por passada (precisa de scipy, que o rembg já instala). Sem rembg, explica como instalar e sai com código 2.
Uso: python3 scripts/make-bird-mask.py [--quantas 2] [--dilatar 12] [--suavizar 2]
"""
import argparse
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

try:
    import rembg  # noqa: F401
    from rembg import new_session, remove
except ImportError:
    print('[mask] rembg não está instalado. Instale com:\n'
          '         pip install "rembg[cpu]"\n'
          '       e rode de novo (npm run mask). Nada foi gerado; o build não depende disso.')
    sys.exit(2)

import numpy as np
from PIL import Image, ImageFilter


def componentes(binaria):
    """Rotula componentes conectados (scipy se houver; senão flood-fill em numpy/PIL)."""
    try:
        from scipy import ndimage
        rot, n = ndimage.label(binaria)
        return rot, n
    except ImportError:
        h, w = binaria.shape
        rot = np.zeros((h, w), dtype=np.int32)
        n = 0
        for y, x in zip(*np.nonzero(binaria)):
            if rot[y, x]:
                continue
            n += 1
            pilha = [(y, x)]
            rot[y, x] = n
            while pilha:
                cy, cx = pilha.pop()
                for ny in (cy - 1, cy, cy + 1):
                    for nx in (cx - 1, cx, cx + 1):
                        if 0 <= ny < h and 0 <= nx < w and binaria[ny, nx] and not rot[ny, nx]:
                            rot[ny, nx] = n
                            pilha.append((ny, nx))
        return rot, n


def ndimage_dilata(mask, it):
    try:
        from scipy import ndimage
        return ndimage.binary_dilation(mask, iterations=it)
    except ImportError:
        im = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(it * 2 + 1))
        return np.asarray(im) > 0


def ndimage_vizinho(mask):
    """Índices (y, x) do pixel fora da máscara mais próximo de cada pixel."""
    from scipy import ndimage
    return ndimage.distance_transform_edt(mask, return_distances=False, return_indices=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--quantas', type=int, default=2, help='quantas andorinhas manter (maiores áreas); padrão 2')
    ap.add_argument('--dilatar', type=int, default=12, help='dilatação em px; padrão 12')
    ap.add_argument('--suavizar', type=float, default=2, help='raio do GaussianBlur em px; padrão 2')
    ap.add_argument('--limiar', type=float, default=0.2, help='limiar da máscara do rembg (0 a 1); padrão 0.2 (0.5 corta a cauda e as pontas das asas)')
    ap.add_argument('--area-minima', type=int, default=1500, help='área mínima (px) para contar como andorinha')
    args = ap.parse_args()

    entrada = RAIZ / 'assets/keyframes/from-video/L0-inicio.png'
    if not entrada.exists():
        entrada = RAIZ / 'assets/keyframes/K0.png'
    if not entrada.exists():
        print('[mask] nenhuma imagem de entrada (L0-inicio.png ou K0.png). Rode "npm run frames" antes.')
        sys.exit(1)
    saida = RAIZ / 'public/masks/L0-birds.png'
    saida.parent.mkdir(parents=True, exist_ok=True)

    img = Image.open(entrada).convert('RGB')
    W, H = img.size
    print(f'[mask] entrada: {entrada.relative_to(RAIZ)} ({W}x{H})')

    sessao = new_session('u2net')
    # O u2net só destaca o objeto mais saliente por passada. Para separar as andorinhas, pega-se o maior
    # componente, apaga-se esse pássaro da imagem (preenchendo com o céu vizinho) e roda-se de novo.
    trabalho = np.asarray(img).copy()
    final = np.zeros((H, W), dtype=bool)
    achados = []  # (área, caixa) de cada andorinha, da maior passada para a menor
    n_total = 0
    for passada in range(args.quantas):
        alfa = remove(Image.fromarray(trabalho), session=sessao, only_mask=True)
        alfa = np.asarray(alfa.convert('L'), dtype=np.float32) / 255.0
        rot, n = componentes(alfa >= args.limiar)
        if n == 0:
            break
        areas = np.bincount(rot.ravel(), minlength=n + 1)
        areas[0] = 0
        i = int(areas.argmax())
        if areas[i] < args.area_minima:
            break
        if passada == 0:
            n_total = n
        k = rot == i
        ys, xs = np.nonzero(k)
        achados.append((int(areas[i]), xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        final |= k
        k = ndimage_dilata(k, 6)
        idx = ndimage_vizinho(k)
        trabalho = np.where(k[..., None], trabalho[idx[0], idx[1]], trabalho)
    if not achados:
        print('[mask] o rembg não achou nenhuma andorinha. Máscara não gerada.')
        sys.exit(1)
    print(f'[mask] componentes na 1ª passada: {n_total}; andorinhas separadas: {len(achados)}')
    for rank, (ar, x0, y0, x1, y1) in enumerate(achados, 1):
        print(f'[mask] andorinha {rank}: área {ar} px ({ar / (W * H) * 100:.2f}% do quadro), '
              f'x={x0 / W:.3f} y={y0 / H:.3f} w={(x1 - x0) / W:.3f} h={(y1 - y0) / H:.3f} '
              f'(centro {(x0 + x1) / 2 / W:.3f}, {(y0 + y1) / 2 / H:.3f}) — fração do quadro')
    m = Image.fromarray((final * 255).astype(np.uint8), 'L')
    if args.dilatar > 0:
        k = args.dilatar * 2 + 1
        m = m.filter(ImageFilter.MaxFilter(k if k % 2 else k + 1))
    if args.suavizar > 0:
        m = m.filter(ImageFilter.GaussianBlur(args.suavizar))
    m.save(saida, optimize=True)

    # Inverso em RGBA: preto, alfa 255 onde NÃO há andorinha (mask-image em modo alfa da camada do ROV)
    texto = saida.with_name('L0-texto.png')
    inv = Image.eval(m, lambda v: 255 - v)
    rgba = Image.merge('RGBA', (Image.new('L', m.size, 0),) * 3 + (inv,))
    rgba.save(texto, optimize=True)
    print(f'[mask] gravado {texto.relative_to(RAIZ)} ({saida.stat().st_size / 1024:.0f} KB e {texto.stat().st_size / 1024:.0f} KB)')



if __name__ == '__main__':
    main()
