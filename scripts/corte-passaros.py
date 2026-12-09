#!/usr/bin/env python3
"""v18: gera src/data/corte-passaros.json a partir das máscaras dos pássaros (qa/analise-v18/mascaras, máscara "margem").

O que sai (e para que serve; ver src/scripts/effects/coluna-livre.ts):
  - `livre.x`      : fração da LARGURA DO QUADRO a partir da qual nenhum pássaro passa em S6 (último quadro), S7 e S8
                     (o maior x de qualquer pássaro, com a margem de 12 px de quadro, é ~0,665). Modo A ("coluna livre"):
                     a coluna de conteúdo começa em `livre.x` + `livre.respiroPx` (já na tela, depois do cover + focus).
  - `corte-passaros-perfil.json` (arquivo à parte, carregado só no modo B): para cada quadro do trecho (conjunto mobile,
                     720×405) e para cada uma das `bins` faixas verticais de largura do quadro, a borda INFERIOR do pássaro mais
                     baixo (qualquer pássaro, com margem), em 1/255 da altura do quadro; 0 = nenhum pássaro na faixa. É base64 de
                     bytes (quadro-major: byte [i * bins + b]). Em tempo de execução o efeito escolhe as faixas que aparecem na
                     tela (o cover do celular corta as laterais: só o miolo do quadro aparece), toma o máximo e converte para px.
                     Por que por faixa e não um número por quadro: o corte depende da proporção da tela e do `focus`; o bando é
                     largo, mas o celular só mostra uma fatia. Separado do principal para o desktop (modo A) não baixar 80 KB.
  - `secoes`       : trecho em que cada seção corre (o corte vale por quadro exibido, não por seção; ver DECISIONS.md).
  - `resumo`       : cortes calculados para as telas de teste (fração da altura da tela), para conferência humana.

Uso:  python3 scripts/corte-passaros.py [--mascaras qa/analise-v18/mascaras] [--saida src/data/corte-passaros.json]
      (escreve também src/data/corte-passaros-perfil.json, ao lado)
Dependências: numpy, opencv-python-headless (as mesmas de scripts/mascara-passaros.py).
"""
import argparse, base64, json, os, datetime
import numpy as np, cv2

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BINS = 144
QUADRO = {'largura': 1440, 'altura': 810}   # o conjunto mobile (720×405) é o mesmo quadro na metade
TRECHOS = ('S6', 'S7', 'S8')
SECOES = {'solucoes': 'S6', 'por-que': 'S7', 'prova': 'S7', 'pra-quem': 'S8', 'perguntas': 'S8'}
TELAS = {'390x844': (390, 844), '360x780': (360, 780), '412x915': (412, 915), '768x1024': (768, 1024)}
RESPIRO_PX = 24


def ler_trecho(pasta, trecho):
    d = os.path.join(pasta, 'mobile', trecho, 'margem')
    arqs = sorted(a for a in os.listdir(d) if a.endswith('.png'))
    perfil = np.zeros((len(arqs), BINS), np.uint8)
    xmax = 0.0
    for i, a in enumerate(arqs):
        m = cv2.imread(os.path.join(d, a), 0)
        h, w = m.shape
        vivo = m > 0   # qualquer pássaro (1 = destaque, 2 = demais); o destaque troca de pássaro e some do cover do celular
        if not vivo.any():
            continue
        colunas = np.where(vivo.any(axis=0))[0]
        xmax = max(xmax, (colunas[-1] + 1) / w)
        for b in range(BINS):
            x0, x1 = int(b * w / BINS), int((b + 1) * w / BINS)
            ys = np.where(vivo[:, x0:x1].any(axis=1))[0]
            if len(ys):
                perfil[i, b] = min(255, int(np.ceil((ys[-1] + 1) / h * 255)))
    return perfil, xmax


def cover(fw, fh, cw, ch, foco=(0.5, 0.5)):
    s = max(cw / fw, ch / fh)
    dw, dh = fw * s, fh * s
    return s, min(0, max(cw - dw, cw / 2 - foco[0] * dw)), min(0, max(ch - dh, ch / 2 - foco[1] * dh)), dw, dh


def corte_tela(perfil, cw, ch):
    """Borda inferior (fração da altura da TELA) do pássaro mais baixo entre as faixas visíveis, por quadro (0 = nenhum)."""
    s, dx, dy, dw, dh = cover(QUADRO['largura'], QUADRO['altura'], cw, ch)
    f0, f1 = max(0.0, -dx / dw), min(1.0, (cw - dx) / dw)
    b0, b1 = int(np.floor(f0 * BINS)), int(np.ceil(f1 * BINS))
    base = perfil[:, b0:b1].max(axis=1) / 255.0
    return np.where(base > 0, (dy + base * dh) / ch, 0.0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mascaras', default=os.path.join(RAIZ, 'qa', 'analise-v18', 'mascaras'))
    ap.add_argument('--saida', default=os.path.join(RAIZ, 'src', 'data', 'corte-passaros.json'))
    args = ap.parse_args()

    trechos, livre_por_trecho, perfis, perfis_b64 = {}, {}, {}, {}
    for t in TRECHOS:
        perfil, xmax = ler_trecho(args.mascaras, t)
        perfis[t] = perfil
        livre_por_trecho[t] = round(float(xmax), 4)
        b64 = base64.b64encode(perfil.tobytes()).decode('ascii')
        trechos[t] = {'quadros': int(perfil.shape[0])}
        if t == 'S6':
            trechos[t]['perfil'] = b64   # 1 quadro (144 bytes): "Soluções" precisa dele de forma síncrona (--corte-solucoes)
        else:
            perfis_b64[t] = b64

    x_livre = max(livre_por_trecho.values())
    resumo = {}
    for nome, (cw, ch) in TELAS.items():
        resumo[nome] = {}
        for t in TRECHOS:
            c = corte_tela(perfis[t], cw, ch)
            com = c[c > 0]
            resumo[nome][t] = {
                'semPassaroEmQuadros': int((c == 0).sum()),
                'min': round(float(com.min()), 3) if len(com) else 0,
                'mediana': round(float(np.median(com)), 3) if len(com) else 0,
                'max': round(float(com.max()), 3) if len(com) else 0,
            }

    saida = {
        'versao': 1,
        'gerado': datetime.date.today().isoformat(),
        'fonte': 'qa/analise-v18/mascaras (máscara com margem, conjunto mobile 720×405) — scripts/corte-passaros.py',
        'quadro': QUADRO,
        'livre': {
            'x': round(max(0.67, x_livre), 4),
            'xMaxPassaros': x_livre,
            'xMaxPorTrecho': livre_por_trecho,
            'respiroPx': RESPIRO_PX,
            'larguraMaximaRem': 34,
        },
        'bins': BINS,
        'trechos': trechos,
        'secoes': SECOES,
        'resumo': {'nota': 'fração da altura da tela abaixo da qual NÃO há pássaro (por quadro); 0 = nenhum pássaro nas faixas visíveis', 'telas': resumo},
    }
    os.makedirs(os.path.dirname(args.saida), exist_ok=True)
    with open(args.saida, 'w') as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)
        f.write('\n')
    arq_perfil = os.path.join(os.path.dirname(args.saida), 'corte-passaros-perfil.json')
    with open(arq_perfil, 'w') as f:
        json.dump({'versao': 1, 'bins': BINS, 'trechos': perfis_b64}, f, separators=(',', ':'))
        f.write('\n')
    print(f'ok: {args.saida} ({os.path.getsize(args.saida) / 1024:.1f} KB) + {arq_perfil} ({os.path.getsize(arq_perfil) / 1024:.1f} KB); livre.x = {saida["livre"]["x"]}')
    for nome, por in resumo.items():
        print(' ', nome, {t: (v['min'], v['mediana'], v['max'], v['semPassaroEmQuadros']) for t, v in por.items()})


if __name__ == '__main__':
    main()
