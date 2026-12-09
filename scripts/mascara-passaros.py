#!/usr/bin/env python3
"""Máscara dos pássaros (andorinhas) por quadro, para os trechos S7 e S8 do filme de fundo.

Método (híbrido):
  1. `prob`   : segmentação de objeto saliente ISNet (rembg, modelo isnet-general-use) em cada quadro desktop (1440x810),
                guardada como mapa de probabilidade 8 bits (cache). Recupera asas, caudas e corpos mesmo com céu escuro.
  2. `mascara`: refino clássico: (a) limiar da probabilidade (baixo, para favorecer recall); (b) diferença de cor (Lab) contra
                um modelo de céu liso ajustado por quadro (polinômio de 2ª ordem, robusto) na faixa do céu, para recuperar
                pedaços que o ISNet perdeu (pássaro pequeno, pontas de cauda); (c) remove estrelas e constelações (estruturas
                finas/pequenas sem conexão com um pássaro); (d) componentes conexos -> pássaros; destaque = maior área.
                Saída: máscara "núcleo" (sem margem) e máscara com margem (dilatada), caixas e áreas. PNGs de rótulos: 0 fundo, 1 destaque, 2 demais.
                Cada pássaro: separação por watershed na transformada de distância. Destaque = maior área (+ qualquer pássaro com >= 60 % dela).
                O celular usa os quadros 2i do desktop reduzidos pela metade (mesmo vídeo; 24 fps nativos x 48 interpolados).
  3. `folhas` : folhas de contato com caixas.
Uso:
  python3 scripts/mascara-passaros.py prob     [--trechos S7,S8] [--cache DIR] [--fatia i/n]
  python3 scripts/mascara-passaros.py mascara  [--trechos S7,S8] [--cache DIR] [--saida qa/analise-v18]
  python3 scripts/mascara-passaros.py folhas   [--saida qa/analise-v18]
Dependências: numpy, opencv-python-headless, Pillow, rembg, onnxruntime (modelo isnet-general-use.onnx em ~/.u2net/).
"""
import argparse, json, os, sys, glob
import numpy as np, cv2

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAMES = os.path.join(RAIZ, 'public', 'frames')
MARGEM_DESKTOP = 12      # px de quadro (1440x810) de margem de segurança
LIMIAR_PROB = 0.30       # probabilidade mínima do ISNet para entrar no núcleo
TAMANHOS = {'desktop': (1440, 810), 'mobile': (720, 405)}


def listar(trecho, tela):
    arqs = sorted(glob.glob(os.path.join(FRAMES, tela, trecho, '*.webp')))
    # S6 só interessa pelo último quadro (o fundo parado sob "Soluções" = 1º quadro do S7)
    return arqs[-1:] if trecho == 'S6' else arqs


def ler_rgb(caminho):
    return cv2.cvtColor(cv2.imread(caminho), cv2.COLOR_BGR2RGB)


# ----------------------------------------------------------------------------------------------------------- etapa 1
def etapa_prob(args):
    from rembg import new_session, remove
    sess = new_session('isnet-general-use')
    for trecho in args.trechos:
        arqs = listar(trecho, 'desktop')
        i, n = (int(x) for x in args.fatia.split('/'))
        os.makedirs(os.path.join(args.cache, trecho), exist_ok=True)
        for k, a in enumerate(arqs):
            if k % n != i:
                continue
            dst = os.path.join(args.cache, trecho, os.path.basename(a).replace('.webp', '.png'))
            if os.path.exists(dst):
                continue
            m = np.array(remove(ler_rgb(a), session=sess, only_mask=True))
            cv2.imwrite(dst, m)
        print('prob ok', trecho, args.fatia, flush=True)


# ----------------------------------------------------------------------------------------------------------- etapa 2
def horizonte(img):
    """Fração da altura (0..1) em que o céu liso acaba (saturação mediana da linha cai pela metade: névoa/nuvens)."""
    s = cv2.cvtColor(img, cv2.COLOR_RGB2HSV)[..., 1].astype(np.float32) / 255
    med = np.convolve(np.median(s[::4, ::8], axis=1), np.ones(5) / 5, mode='same')
    topo = np.median(med[2:10])
    idx = np.nonzero(med[:-3] < 0.5 * topo)[0]
    return float(idx[0] * 4 / img.shape[0]) if len(idx) else 1.0


def modelo_ceu(img, hor):
    """Ajuste robusto de um céu liso (Lab, polinômio de 2ª ordem em x,y) usando só a metade de cima. Devolve o mapa Lab previsto."""
    h, w, _ = img.shape
    sm = cv2.resize(img, (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(sm, cv2.COLOR_RGB2LAB).astype(np.float32)
    hh, ww = lab.shape[:2]
    yy, xx = np.mgrid[0:hh, 0:ww]
    x, y = xx / ww, yy / hh
    A = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1).reshape(-1, 6)
    topo = (y.reshape(-1) < max(0.08, min(0.55, hor - 0.03)))
    wgt = topo.astype(float)
    for _ in range(6):
        res = np.zeros((hh * ww, 3))
        for c in range(3):
            v = lab[..., c].reshape(-1)
            co = np.linalg.lstsq(A * wgt[:, None], v * wgt, rcond=None)[0]
            res[:, c] = A @ co - v
        d = np.sqrt((res ** 2).sum(1))
        s = np.median(d[wgt > 0]) * 1.5 + 1
        wgt = ((d < s * 2) & topo).astype(float)
    pred = np.stack([(A @ np.linalg.lstsq(A * wgt[:, None], lab[..., c].reshape(-1) * wgt, rcond=None)[0]).reshape(hh, ww)
                     for c in range(3)], -1)
    return cv2.resize(pred, (w, h), interpolation=cv2.INTER_CUBIC), lab.shape


def estruturas_finas(m, raio):
    """Parte da máscara que sobrevive a uma abertura de `raio` (corpos e asas, não fios nem pontos)."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * raio + 1, 2 * raio + 1))
    return cv2.morphologyEx(m, cv2.MORPH_OPEN, k)


def sem_estruturas_finas(m, espessura_min=12.0, area_min=400):
    """Remove componentes que não têm "massa" de pássaro: estrelas, constelações (linhas de 3-4 px com halo), ruído.
    Todo pássaro tem espessura máxima >= ~23 px (corpo/asa); as caudas finas ficam porque pertencem ao componente do pássaro."""
    n, lab_cc, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    dist = cv2.distanceTransform(m, cv2.DIST_L2, 3)
    out = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < area_min:
            continue
        sel = lab_cc == i
        if dist[sel].max() < espessura_min:
            continue
        out[sel] = 1
    return out


def segmentar(img, prob):
    """img RGB 1440x810, prob uint8 (ISNet). Devolve máscara núcleo uint8 0/1 (sem margem)."""
    h, w = prob.shape
    base = sem_estruturas_finas((prob >= int(255 * LIMIAR_PROB)).astype(np.uint8))
    # refino por cor: pontas finas de cauda/asa que o ISNet atenua. Só entra o que está colado ao pássaro (<= 7 px) e difere
    # claramente de um céu liso ajustado ao quadro (nunca cria componentes novos, então estrelas/constelações não entram)
    hor = horizonte(img)
    pred, _ = modelo_ceu(img, hor)
    lab = cv2.cvtColor(img, cv2.COLOR_RGB2LAB).astype(np.float32)
    d = cv2.GaussianBlur(np.sqrt(((lab - pred) ** 2).sum(-1)), (0, 0), 1.0)
    ceu = np.zeros((h, w), np.uint8)
    ceu[: int(h * max(0.0, min(0.55, hor - 0.03)))] = 1
    # (i) pontas finas coladas ao pássaro (<= 7 px) que diferem claramente do céu
    perto = cv2.dilate(base, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    nucleo = base | ((d > 18) & (ceu > 0) & (perto > 0)).astype(np.uint8)
    # (ii) pássaros que o ISNet perdeu (corpo claro/translúcido sobre céu escuro, vistos em S7 ~ quadros 233-250): semente = diferença
    # forte (d > 28) que sobrevive a uma abertura de 6 px (tira estrelas e constelações, que são linhas de 3-4 px com halo),
    # com área >= 2500 e espessura >= 14; cresce até 40 px dentro de d > 18
    forte = cv2.morphologyEx(((d > 28) & (ceu > 0)).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    sementes = sem_estruturas_finas(forte, 14.0, 2500)
    if sementes.any():
        cand = ((d > 18) & (ceu > 0)).astype(np.uint8) | sementes
        cresce = sementes.copy()
        k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        for _ in range(20):
            cresce = cv2.dilate(cresce, k5) & cand
        nucleo = nucleo | cresce
    nucleo = sem_estruturas_finas(nucleo)
    # fecha buracos pequenos e suaviza
    out = cv2.morphologyEx(nucleo, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    inv = (1 - out).astype(np.uint8)
    n, lab_cc, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 600:
            out[lab_cc == i] = 1
    return out


def caixa(m):
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return None
    return [int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]


def separar(nucleo):
    """Divide a máscara em pássaros individuais (watershed sobre a transformada de distância, marcadores = máximos
    com altura >= 6 px e raio >= 8 px: corpos/cabeças grossas; caudas e pontas de asa finas herdam o rótulo mais próximo).
    Devolve a imagem de rótulos (0 = fundo, 1..n)."""
    from skimage.morphology import h_maxima
    from skimage.segmentation import watershed
    dist = cv2.GaussianBlur(cv2.distanceTransform(nucleo, cv2.DIST_L2, 5), (0, 0), 2)
    mk = h_maxima(dist, 6.0) & (dist > 8)
    _, marcadores = cv2.connectedComponents(mk.astype(np.uint8))
    lab = watershed(-dist, marcadores, mask=nucleo > 0)
    # componentes sem marcador (pássaros pequenos/finos demais): rótulos próprios
    resto = ((nucleo > 0) & (lab == 0)).astype(np.uint8)
    n, extra = cv2.connectedComponents(resto)
    lab = np.where(extra > 0, extra + lab.max(), lab)
    return lab.astype(np.int32)


def passaros(nucleo, margem_px):
    """Pássaros (rótulos do watershed) ordenados por área: o 1º (maior = mais perto da câmera) é o destaque."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * margem_px + 1, 2 * margem_px + 1))
    comMargem = cv2.dilate(nucleo, k)
    lab = separar(nucleo)
    areas = np.bincount(lab.ravel(), minlength=int(lab.max()) + 1)
    areas[0] = 0
    if areas.max() > 0:
        # o watershed às vezes separa a cauda bifurcada do próprio pássaro: pedaços pequenos (< 30 % do maior) colados no maior
        # (a <= 3 px) viram parte do destaque. Conservador: nunca diminui o destaque.
        g = int(areas.argmax())
        vizinhanca = cv2.dilate((lab == g).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
        for i in range(1, len(areas)):
            if i != g and 0 < areas[i] < 0.3 * areas[g] and ((lab == i) & vizinhanca).sum() > 15:
                lab[lab == i] = g
        areas = np.bincount(lab.ravel(), minlength=int(lab.max()) + 1)
        areas[0] = 0
    lista = []
    for i in range(1, int(lab.max()) + 1):
        a = int(areas[i])
        if a < 300:
            continue
        lista.append({'area': a, 'caixa': caixa(lab == i), 'id': i})
    lista.sort(key=lambda p: -p['area'])
    # destaque = o maior (mais perto da câmera) + qualquer outro com >= 60 % da área dele (empate técnico: protege os dois)
    for p in lista:
        p['destaque'] = bool(p['area'] >= 0.6 * lista[0]['area'])
    return comMargem, lab, lista


def etapa_mascara(args):
    saida = os.path.join(args.saida, 'mascaras')
    resultado = {'versao': 1, 'margemDesktopPx': MARGEM_DESKTOP, 'margemMobilePx': MARGEM_DESKTOP // 2, 'trechos': {}}
    for trecho in args.trechos:
        arqs = listar(trecho, 'desktop')
        dados = {'desktop': [], 'mobile': []}
        for tela in ('desktop', 'mobile'):
            os.makedirs(os.path.join(saida, tela, trecho, 'nucleo'), exist_ok=True)
            os.makedirs(os.path.join(saida, tela, trecho, 'margem'), exist_ok=True)
        for k, a in enumerate(arqs):
            nome = os.path.basename(a).replace('.webp', '.png')
            k_real = int(nome[:4]) - 1  # índice do quadro no trecho (base 0)
            prob = cv2.imread(os.path.join(args.cache, trecho, nome), 0)
            img = ler_rgb(a)
            nucleo = segmentar(img, prob)
            for tela in ('desktop', 'mobile'):
                if tela == 'mobile':
                    # S7/S8: o celular tem 24 fps nativos = quadros pares dos 48 fps do desktop; S6: mesmo índice.
                    if trecho != 'S6' and k_real % 2 != 0:
                        continue
                    nuc = cv2.resize(nucleo, TAMANHOS['mobile'], interpolation=cv2.INTER_AREA)
                    nuc = (nuc > 0).astype(np.uint8)
                    mg = MARGEM_DESKTOP // 2
                    idx = k_real if trecho == 'S6' else k_real // 2
                else:
                    nuc, mg, idx = nucleo, MARGEM_DESKTOP, k_real
                comMargem, lab, lista = passaros(nuc, mg)
                # pássaros = componentes do NÚCLEO; destaque = maior; caixas com margem
                aves = []
                for p in lista:
                    x, y, ww, hh = p['caixa']
                    H, W = nuc.shape
                    x0, y0, x1, y1 = max(0, x - mg), max(0, y - mg), min(W, x + ww + mg), min(H, y + hh + mg)
                    aves.append({'destaque': p['destaque'], 'area': p['area'], 'caixa': p['caixa'], 'caixaMargem': [x0, y0, x1 - x0, y1 - y0]})
                # caixa (com margem) da união dos pássaros em destaque
                dd = [a for a in aves if a['destaque']]
                cx0 = min(a['caixaMargem'][0] for a in dd) if dd else None
                dados[tela].append({'quadro': idx, 'quadroArquivo': idx + 1, 'nPassaros': len(aves),
                                    'caixaDestaqueMargem': ([cx0, min(a['caixaMargem'][1] for a in dd), max(a['caixaMargem'][0] + a['caixaMargem'][2] for a in dd) - cx0,
                                                             max(a['caixaMargem'][1] + a['caixaMargem'][3] for a in dd) - min(a['caixaMargem'][1] for a in dd)] if dd else None),
                                    'passaros': aves})
                base = f'{idx + 1:04d}.png'
                # PNGs de rótulos: 0 = fundo, 1 = pássaro em destaque, 2 = demais pássaros (núcleo e com margem)
                dest_ids = [p['id'] for p in lista if p['destaque']]
                validos = np.isin(lab, [p['id'] for p in lista])
                nl = np.where(np.isin(lab, dest_ids), 1, np.where(validos, 2, 0)).astype(np.uint8)
                kk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * mg + 1, 2 * mg + 1))
                m1 = cv2.dilate((nl == 1).astype(np.uint8), kk)
                m2 = cv2.dilate((nl == 2).astype(np.uint8), kk)
                ml = np.where(m1 > 0, 1, np.where(m2 > 0, 2, 0)).astype(np.uint8)
                cv2.imwrite(os.path.join(saida, tela, trecho, 'nucleo', base), nl)
                cv2.imwrite(os.path.join(saida, tela, trecho, 'margem', base), ml)
            if k % 50 == 0:
                print(trecho, k, len(arqs), flush=True)
        resultado['trechos'][trecho] = dados
    with open(os.path.join(args.saida, 'mascaras.json'), 'w') as f:
        json.dump(resultado, f, separators=(',', ':'))
    print('mascaras.json ok')


# ----------------------------------------------------------------------------------------------------------- etapa 3
def etapa_folhas(args):
    dados = json.load(open(os.path.join(args.saida, 'mascaras.json')))
    for tela in ('desktop', 'mobile'):
        for trecho, d in dados['trechos'].items():
            if trecho == 'S6':
                continue
            fps = 48 if tela == 'desktop' else 24
            passo = fps // 2  # ~0,5 s
            tw, th = (360, 203) if tela == 'desktop' else (360, 203)
            esc = tw / TAMANHOS[tela][0]
            n = len(d[tela])
            idxs = list(range(0, n, passo))
            cols = 4
            linhas = (len(idxs) + cols - 1) // cols
            folha = np.zeros((linhas * th, cols * tw, 3), np.uint8)
            for j, i in enumerate(idxs):
                reg = d[tela][i]
                arq = os.path.join(FRAMES, tela, trecho, f"{(i if tela == 'mobile' else i) + 1:04d}.webp")
                img = cv2.imread(arq)
                mk = cv2.imread(os.path.join(args.saida, 'mascaras', tela, trecho, 'nucleo', f'{i + 1:04d}.png'), 0)
                ov = img.copy()
                ov[mk == 1] = (0.55 * ov[mk == 1] + 0.45 * np.array([0, 0, 255])).astype(np.uint8)
                ov[mk == 2] = (0.55 * ov[mk == 2] + 0.45 * np.array([0, 200, 255])).astype(np.uint8)
                ov = cv2.resize(ov, (tw, th), interpolation=cv2.INTER_AREA)
                for q, p in enumerate(reg['passaros']):
                    x, y, w, h = [v * esc for v in p['caixaMargem']]
                    cor = (0, 0, 255) if p.get('destaque') else (0, 255, 255)
                    cv2.rectangle(ov, (int(x), int(y)), (int(x + w), int(y + h)), cor, 1)
                t = f"{trecho} q{i + 1} t={i / fps:.1f}s"
                cv2.putText(ov, t, (4, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 2, cv2.LINE_AA)
                cv2.putText(ov, t, (4, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 1, cv2.LINE_AA)
                folha[(j // cols) * th:(j // cols + 1) * th, (j % cols) * tw:(j % cols + 1) * tw] = ov
            cv2.imwrite(os.path.join(args.saida, f'{trecho}-{tela}.jpg'), folha, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print('folhas ok')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('etapa', choices=['prob', 'mascara', 'folhas'])
    ap.add_argument('--trechos', default='S7,S8')
    ap.add_argument('--cache', default=os.path.join(RAIZ, 'qa', 'analise-v18', '.cache-prob'))
    ap.add_argument('--saida', default=os.path.join(RAIZ, 'qa', 'analise-v18'))
    ap.add_argument('--fatia', default='0/1')
    args = ap.parse_args()
    args.trechos = args.trechos.split(',')
    {'prob': etapa_prob, 'mascara': etapa_mascara, 'folhas': etapa_folhas}[args.etapa](args)


if __name__ == '__main__':
    main()
