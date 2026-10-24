// Motor de cena dos Reels em motion design. Roda no Chrome headless (puppeteer).
// Tudo é função do tempo t (sem animação CSS, sem relógio): ROV.seek(t) desenha o quadro t de forma determinística.
// Camadas: cenas (clipes e cartões grafite) com máscara de entrada (arco ou painel), borda âmbar do arco, painel, texto.
(() => {
  const W = 1080, H = 1920;
  const C = { amber: '#D9952B', graphite: '#17140F', off: '#F6F1E7', muted: '#CFC5B3' };
  const SEGURA = { top: 220, bottom: 1500, left: 60, right: 1020 };
  const ZOOM = 0.05; // push-in de 1,00 a 1,05 ao longo de 5 s de clipe
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const prog = (t, a, d) => clamp((t - a) / d);
  const expoOut = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const quadIn = (p) => p * p;
  const el = (tag, css, parent, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (parent) parent.appendChild(e); return e; };

  // arco (porta): base horizontal em `base`, largura w, altura total h, topo em semicírculo
  const arcoPath = (g) => {
    const r = Math.max(g.w, 0) / 2, h = Math.max(g.h, r), top = g.base - h;
    return `path('M ${g.cx - r} ${g.base} L ${g.cx - r} ${top + r} A ${r} ${r} 0 0 1 ${g.cx + r} ${top + r} L ${g.cx + r} ${g.base} Z')`;
  };
  const lerpG = (a, b, e) => ({ cx: lerp(a.cx, b.cx, e), base: lerp(a.base, b.base, e), w: lerp(a.w, b.w, e), h: lerp(a.h, b.h, e) });
  const COBRE = { cx: 540, base: 1960, w: 1400, h: 2700 }; // arco que cobre o quadro inteiro
  const PORTA0 = { cx: 540, base: 1150, w: 0, h: 0 }; // porta nasce no centro do quadro
  const BORDA = 14; // borda âmbar (luz no batente)

  // ---------- logo: arco acende (contorno, depois o âmbar sobe), letras sobem por máscara ----------
  let nLk = 0;
  function criaLockup(parent, L, T, h) {
    const k = h / 40, id = nLk++;
    const box = el('div', `position:absolute;left:${L}px;top:${T}px;width:${132 * k}px;height:${h}px;transform-origin:0 0`, parent);
    const svg = sv('svg', { viewBox: '0 0 132 40', width: 132 * k, height: h, overflow: 'visible' }, box);
    const defs = sv('defs', {}, svg);
    const cpF = sv('clipPath', { id: `f${id}` }, defs);
    const rectF = sv('rect', { x: 0, y: 35.5, width: 40, height: 0 }, cpF);
    const fill = sv('path', { d: S.logo.arco, fill: C.amber, 'clip-path': `url(#f${id})` }, svg);
    const linha = sv('path', { d: S.logo.arco, fill: 'none', stroke: C.amber, 'stroke-width': 0.8, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, svg);
    const letras = S.logo.letras.map((d, i) => {
      const cp = sv('clipPath', { id: `l${id}_${i}` }, defs);
      const g = sv('g', { 'clip-path': `url(#l${id}_${i})` }, svg);
      const p = sv('path', { d, fill: C.off }, g);
      return { cp, p };
    });
    // máscara de cada letra: a caixa da própria letra; a letra entra de baixo
    for (const lt of letras) {
      const bb = lt.p.getBBox();
      sv('rect', { x: bb.x - 1, y: 0, width: bb.width + 2, height: bb.y + bb.height + 0.4 }, lt.cp);
      lt.dy = bb.height + 3;
    }
    const geo = { cx: L + 14 * k, base: T + 35 * k, w: 20 * k, h: 31 * k }; // arco do símbolo em px do quadro
    return { box, rectF, fill, linha, letras, geo, L, T, h };
  }
  function animaLockup(lk, tau) {
    const pl = expoOut(prog(tau, 0, 0.4));
    lk.linha.setAttribute('stroke-dashoffset', String(1 - pl));
    lk.linha.style.opacity = String(1 - prog(tau, 0.65, 0.2));
    const e = inOut(prog(tau, 0.15, 0.5));
    const y = lerp(35.5, 3.5, e);
    lk.rectF.setAttribute('y', String(y)); lk.rectF.setAttribute('height', String(35.5 - y));
    lk.letras.forEach((lt, i) => {
      const p = expoOut(prog(tau, 0.38 + 0.09 * i, 0.5));
      lt.p.setAttribute('transform', `translate(0 ${((1 - p) * lt.dy).toFixed(3)})`);
    });
  }

  // ---------- texto: parágrafos quebrados em linhas fixas (medidas uma vez), revelados por máscara ----------
  function paragrafo(parent, cls, txt) {
    const p = el('div', '', parent); p.className = cls;
    // quebra manual: '\n' no roteiro define as linhas (a conferência de órfã continua valendo)
    if (txt.includes('\n')) { p.innerHTML = txt.split('\n').map((l) => l.split(' ').map((w) => `<span class="w">${w}</span>`).join(' ')).join('<br>'); return p; }
    // as duas últimas palavras andam juntas (espaço fixo): a última linha nunca fica com uma palavra só
    // e palavras de até 2 letras (o, a, de, um...) seguem com a palavra seguinte, para não sobrar no fim da linha
    const ws = [];
    for (const w of txt.split(' ')) { const u = ws.at(-1); if (u && /^([a-zà-ú]{1,2}|[A-ZÀ-Ú])$/.test(u.split(' ').at(-1))) ws[ws.length - 1] = `${u} ${w}`; else ws.push(w); }
    if (ws.length > 2) ws.splice(-2, 2, `${ws.at(-2)} ${ws.at(-1)}`);
    p.innerHTML = ws.map((w) => `<span class="w">${w}</span>`).join(' ');
    return p;
  }
  function fixaLinhas(p) {
    const linhas = [];
    for (const s of p.querySelectorAll('.w')) {
      const y = Math.round(s.offsetTop);
      if (!linhas.length || linhas.at(-1).y !== y) linhas.push({ y, w: [] });
      linhas.at(-1).w.push(s.textContent);
    }
    p.innerHTML = '';
    p.style.textWrap = 'nowrap';
    return linhas.map((l) => { const m = el('div', '', p); m.className = 'ln'; const s = el('span', '', m, l.w.join(' ')); return { m, s, n: l.w.join(' ').split(/[  ]+/).length }; });
  }
  // caixa da tinta de uma linha já assentada (sem transform): linha de base por um marcador, métricas reais da fonte no canvas
  const cv = document.createElement('canvas').getContext('2d');
  function tinta(span) {
    const cs = getComputedStyle(span);
    cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    cv.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = cv.measureText(cs.textTransform === 'uppercase' ? span.textContent.toUpperCase() : span.textContent);
    const mk = el('i', 'display:inline-block;width:0;height:0;vertical-align:baseline', span);
    const base = mk.getBoundingClientRect().bottom; mk.remove();
    const r = span.getBoundingClientRect();
    return { top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent, left: r.left - m.actualBoundingBoxLeft, right: r.left + m.actualBoundingBoxRight, r };
  }
  const PAD_MIN = 32; // folga interna mínima entre a tinta do texto e a borda do chip
  function criaBeat(b, i) {
    const box = el('div', '', S.texto); box.className = `beat ${b.lugar}`;
    const bg = b.lugar === 'chip' || b.lugar === 'topo' ? el('div', '', box) : null; if (bg) bg.className = 'bg';
    const tx = el('div', '', box); tx.className = 'tx';
    const ps = [];
    if (b.k) ps.push(['k', paragrafo(tx, 'k', b.k)]);
    if (b.h) ps.push(['h', paragrafo(tx, b.lugar === 'topo' ? 'h hq' : 'h', b.h)]);
    if (b.b) ps.push(['b', paragrafo(tx, b.h && b.lugar === 'chip' ? 'b bs' : 'b', b.b)]);
    if (b.fone) ps.push(['f', paragrafo(tx, 'f', b.fone.replace(/ /g, ' '))]);
    const erros = [], info = [];
    const linhas = [];
    let d = 0.12;
    for (const [tipo, p] of ps) {
      const ls = fixaLinhas(p);
      if (ls.length > 1 && ls.at(-1).n < 2 && tipo !== 'f') erros.push(`beat ${i}: palavra órfã em "${p.textContent}"`);
      if (tipo === 'b' && b.h) d += 0.22; // o apoio entra depois do título
      for (const l of ls) { l.d = d; d += 0.08; linhas.push(l); }
      info.push(`${tipo}:${ls.map((l) => l.n).join('+')}`);
    }
    // posição
    const hgt = box.offsetHeight;
    if (b.lugar === 'chip') box.style.top = `${1450 - hgt}px`;
    else if (b.lugar === 'topo') box.style.top = '250px';
    else box.style.top = '1010px';
    const r = box.getBoundingClientRect();
    if (r.top < SEGURA.top || r.bottom > SEGURA.bottom || r.left < SEGURA.left || r.right > SEGURA.right) erros.push(`beat ${i}: fora da zona segura ${JSON.stringify({ top: r.top, bottom: r.bottom, left: r.left, right: r.right })}`);
    // a linha não pode passar da caixa (a máscara .ln cortaria) nem da zona segura
    for (const l of linhas) if (l.s.getBoundingClientRect().right > Math.min(SEGURA.right, l.m.getBoundingClientRect().right + 0.5)) erros.push(`beat ${i}: linha passa da margem: "${l.s.textContent}"`);
    // a tinta assentada de cada linha (acentos, descendentes como o p de WhatsApp) cabe inteira na máscara .ln
    const tintas = linhas.map((l) => {
      const k = tinta(l.s), m = l.m.getBoundingClientRect();
      if (k.top < m.top - 0.5 || k.bottom > m.bottom + 0.5) erros.push(`beat ${i}: máscara corta a tinta de "${l.s.textContent}" (tinta ${k.top.toFixed(1)}-${k.bottom.toFixed(1)}, máscara ${m.top.toFixed(1)}-${m.bottom.toFixed(1)})`);
      return k;
    });
    // folga interna do chip: da tinta e da caixa de cada linha até a borda do chip, nos 4 lados
    let pad = '';
    if (bg) {
      const c = bg.getBoundingClientRect();
      const gt = Math.min(...tintas.map((k) => k.top)) - c.top, gb = c.bottom - Math.max(...tintas.map((k) => k.bottom));
      const gl = Math.min(...tintas.map((k) => Math.min(k.left, k.r.left))) - c.left, gr = c.right - Math.max(...tintas.map((k) => Math.max(k.right, k.r.right)));
      const g = { topo: gt, base: gb, esq: gl, dir: gr };
      if (Math.min(gt, gb, gl, gr) < PAD_MIN) erros.push(`beat ${i}: folga interna < ${PAD_MIN} px ${JSON.stringify(g)}`);
      pad = ` folga ${Object.entries(g).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(' ')}`;
    }
    // geometria do rótulo (k) e do chip, para medir o contraste no vídeo final
    const rr = (q) => ({ x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) });
    const geo = b.k && bg ? { k: rr(linhas[0].s.getBoundingClientRect()), bg: rr(bg.getBoundingClientRect()) } : null;
    return { b, box, bg, linhas, erros, geo, info: `${info.join(' ')} y ${Math.round(r.top)}-${Math.round(r.bottom)} x ${Math.round(r.left)}-${Math.round(r.right)}${pad}` };
  }
  function animaBeat(o, t) {
    const { b } = o;
    const vis = t >= b.ini && t < b.sai + 0.4;
    o.box.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) return;
    const tau = t - b.ini;
    // saída curta: as linhas somem em 0,2 s (escalonadas 0,025 s) e só então o chip apaga (0,12 s → 0,37 s);
    // o texto nunca fica sozinho, meio apagado, sobre a cena nova
    if (o.bg) {
      const p = expoOut(prog(tau, 0, 0.5));
      o.bg.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(3)}% 0 0 round 22px)`;
      o.bg.style.opacity = String(1 - inOut(prog(t, b.sai + 0.12, 0.25)));
    }
    o.linhas.forEach((l, i) => {
      const p = expoOut(prog(tau, l.d, 0.65));
      const u = prog(t, b.sai + i * 0.025, 0.2);
      const y = (1 - p) * 125 - quadIn(u) * 40;
      l.s.style.transform = `translateY(${y.toFixed(3)}%)`;
      l.s.style.opacity = String(clamp(p * 1.6) * (1 - u));
    });
  }

  // ---------- inicialização ----------
  const S = {};
  window.ROV = {
    async init(spec) {
      Object.assign(S, spec);
      const FONTES = ['500 88px Fraunces', "600 54px 'Instrument Sans'", "500 48px 'Instrument Sans'", "700 38px 'Instrument Sans'"];
      await Promise.all(FONTES.map((f) => document.fonts.load(f)));
      const fontes = FONTES.map((f) => document.fonts.check(f));
      const palco = document.getElementById('palco');
      S.cenas.forEach((c, i) => {
        if (c.entrada && c.entrada.tipo !== 'painel') { c.borda = el('div', `position:absolute;inset:0;background:${C.amber};visibility:hidden;z-index:${2 * i + 1}`, palco); }
        c.layer = el('div', `position:absolute;inset:0;overflow:hidden;visibility:hidden;z-index:${2 * i + 2};background:${C.graphite}`, palco);
        if (c.tipo === 'clipe') {
          c.img = el('img', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:${c.foco || '50% 50%'}`, c.layer);
        } else {
          // lockup centrado (vinheta e cartão final): altura 144 px, centro em y = 800
          const h = 144, w = 132 * h / 40;
          c.lk = criaLockup(c.layer, (W - w) / 2, 800 - h / 2, h);
        }
      });
      S.painel = el('div', `position:absolute;left:0;width:${W}px;background:${C.graphite};z-index:900;visibility:hidden`, palco);
      S.faixa = el('div', `position:absolute;left:0;width:${W}px;height:18px;background:${C.amber}`, S.painel);
      S.texto = el('div', 'position:absolute;inset:0;z-index:1000', palco);
      S.beatsO = S.beats.map(criaBeat);
      return { fontes, beats: S.beatsO.map((o) => o.info), geo: S.beatsO.map((o) => o.geo), erros: S.beatsO.flatMap((o) => o.erros) };
    },
    async seek(t) {
      const loads = [];
      S.painel.style.visibility = 'hidden';
      for (const c of S.cenas) {
        const vis = t >= c.ini && t < c.fim;
        c.layer.style.visibility = vis ? 'visible' : 'hidden';
        if (c.borda) c.borda.style.visibility = 'hidden';
        if (!vis) continue;
        c.layer.style.clipPath = 'none';
        const en = c.entrada;
        if (en && t < en.ini + en.dur) {
          const p = prog(t, en.ini, en.dur);
          if (en.tipo === 'painel') {
            // faixa grafite sobe cobrindo a cena anterior e sai pelo topo revelando a nova; filete âmbar na borda que anda
            S.painel.style.visibility = 'visible';
            if (p < 0.5) {
              const top = lerp(H, 0, inOut(p / 0.5));
              Object.assign(S.painel.style, { top: `${top}px`, height: `${H - top}px` });
              S.faixa.style.top = '0px';
              c.layer.style.visibility = 'hidden';
            } else {
              const bot = lerp(H, 0, inOut((p - 0.5) / 0.5));
              Object.assign(S.painel.style, { top: '0px', height: `${bot}px` });
              S.faixa.style.top = `${bot - 18}px`;
            }
          } else {
            // porta: arco âmbar cresce e a nova cena aparece dentro dele (porta-logo parte do arco do símbolo)
            const e = inOut(p);
            const de = en.tipo === 'porta-logo' ? S.cenas[0].lk.geo : PORTA0;
            const g = lerpG(de, COBRE, e);
            const bordaPx = en.tipo === 'porta-logo' ? lerp(g.w / 2, BORDA, expoOut(prog(p, 0, 0.55))) : BORDA;
            const gi = { cx: g.cx, base: g.base, w: g.w - 2 * bordaPx, h: g.h - bordaPx };
            c.borda.style.visibility = 'visible';
            c.borda.style.clipPath = arcoPath(g);
            c.layer.style.clipPath = gi.w > 0 ? arcoPath(gi) : 'inset(50%)';
          }
        }
        if (c.tipo === 'clipe') {
          const tau = t - c.ini;
          const n = Math.min(c.n, Math.floor(tau * S.fps + 1e-6) + 1);
          const src = `${c.base}${String(n).padStart(4, '0')}.jpg`;
          if (c.img.dataset.src !== src) { c.img.dataset.src = src; c.img.src = src; loads.push(c.img.decode()); }
          c.img.style.transform = `scale(${(1 + ZOOM * tau / 5).toFixed(5)})`;
        } else if (c.papel === 'abertura') {
          animaLockup(c.lk, t);
          const prox = S.cenas[1].entrada;
          if (t >= prox.ini) {
            // porta-logo: a borda âmbar assume o arco; as letras apagam
            c.lk.fill.style.opacity = '0'; c.lk.linha.style.opacity = '0';
            const f = 1 - expoOut(prog(t, prox.ini, 0.35));
            c.lk.letras.forEach((lt) => { lt.p.style.opacity = String(f); });
          }
        } else if (c.papel === 'fim') {
          animaLockup(c.lk, t - c.ini - 0.35);
        }
      }
      for (const o of S.beatsO) animaBeat(o, t);
      await Promise.all(loads);
    },
  };
})();
