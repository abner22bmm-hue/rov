// Formulário de contato: máscara de WhatsApp, validação, webhook opcional e abertura do WhatsApp.
import { copy } from '../../content/copy';
import { site, linkWhatsApp, preencher } from '../../config/site';
import { animarEnvio } from './constellation-form';

const LIMITE = { nome: 80, negocio: 160 } as const;
const TEMPO_WEBHOOK = 6000;
const ESPERA_MAXIMA_WEBHOOK = 1500;
const ESPERA_ANIMACAO = 1500;

// eslint-disable-next-line no-control-regex
const CONTROLE = /[\u0000-\u001F\u007F-\u009F]/g;

/** Tira caracteres de controle e espaços extras e corta no limite. */
function limpar(valor: string, limite: number): string {
  return valor.replace(CONTROLE, ' ').replace(/\s+/g, ' ').trim().slice(0, limite);
}

/** Dígitos do telefone nacional (sem 55 colado na frente, no máximo 11). */
function digitosNacionais(texto: string): string {
  let d = texto.replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  return d.slice(0, 11);
}

function formatarTelefone(d: string): string {
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = `(${d.slice(0, 2)}) `;
  const resto = d.slice(2);
  if (d.length <= 6) return ddd + resto;
  const corte = d.length === 11 ? 5 : 4;
  return `${ddd}${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

function posicaoAposDigitos(valor: string, quantos: number): number {
  if (quantos <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < valor.length; i++) {
    if (/\d/.test(valor[i]!)) vistos++;
    if (vistos === quantos) return i + 1;
  }
  return valor.length;
}

const DDDS = new Set(
  '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '),
);

function telefoneValido(d: string): boolean {
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS.has(d.slice(0, 2))) return false;
  if (d.length === 11 && d[2] !== '9') return false;
  return !/^(\d)\1+$/.test(d.slice(2));
}

type Campo = 'nome' | 'whatsapp' | 'negocio';

export function init(root: HTMLElement): { destroy(): void } {
  const form = root as HTMLFormElement;
  const entradas = {
    nome: form.querySelector<HTMLInputElement>('input[name="nome"]'),
    whatsapp: form.querySelector<HTMLInputElement>('input[name="whatsapp"]'),
    negocio: form.querySelector<HTMLInputElement>('input[name="negocio"]'),
  };
  const botaoEl = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const statusEl = form.querySelector<HTMLElement>('[data-form-status]');
  if (!entradas.nome || !entradas.whatsapp || !entradas.negocio || !botaoEl || !statusEl) {
    return { destroy() {} };
  }
  const botao: HTMLButtonElement = botaoEl;
  const status: HTMLElement = statusEl;
  const campos = { nome: entradas.nome, whatsapp: entradas.whatsapp, negocio: entradas.negocio };
  const ordem: Campo[] = ['nome', 'whatsapp', 'negocio'];
  const erros = copy.contato.erros;
  const erroDe = (c: Campo) => form.querySelector<HTMLElement>(`#${campos[c].id}-erro`);

  const novalidateOriginal = form.getAttribute('novalidate');
  const textoBotao = botao.textContent ?? '';
  form.setAttribute('novalidate', '');
  let enviando = false;
  let destruido = false;
  let controlador: AbortController | null = null;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const pausar = (ms: number) =>
    new Promise<void>((resolver) => {
      const t = setTimeout(() => { timers.delete(t); resolver(); }, ms);
      timers.add(t);
    });
  const limparTimers = () => { timers.forEach(clearTimeout); timers.clear(); };
  const fieldset = form.querySelector<HTMLFieldSetElement>('fieldset[data-campos]');
  if (fieldset) fieldset.disabled = false;

  // ---- Máscara do WhatsApp ----
  const tel = campos.whatsapp;
  tel.maxLength = 18;
  let digitosAntes = digitosNacionais(tel.value).length;

  function aplicarMascara(evento?: Event): void {
    const tipo = (evento as InputEvent | undefined)?.inputType ?? '';
    const cursor = tel.selectionStart ?? tel.value.length;
    const fim = tel.selectionEnd ?? cursor;
    let digitosAteCursor = tel.value.slice(0, cursor).replace(/\D/g, '').length;
    let d = digitosNacionais(tel.value);
    // Apagar só um símbolo da máscara não pode ser desfeito por ela: remove o dígito vizinho.
    // (Com seleção, o navegador já tirou o trecho e os dígitos mudaram.)
    if (tipo.startsWith('delete') && d.length === digitosAntes && cursor === fim) {
      if (tipo === 'deleteContentForward') {
        if (digitosAteCursor < d.length) d = d.slice(0, digitosAteCursor) + d.slice(digitosAteCursor + 1);
      } else if (digitosAteCursor > 0) {
        const alvo = digitosAteCursor - 1;
        d = d.slice(0, alvo) + d.slice(alvo + 1);
        digitosAteCursor = alvo;
      }
    }
    const formatado = formatarTelefone(d);
    if (formatado !== tel.value) {
      tel.value = formatado;
      const pos = posicaoAposDigitos(formatado, Math.min(digitosAteCursor, d.length));
      try { tel.setSelectionRange(pos, pos); } catch { /* alguns tipos de campo não aceitam */ }
    }
    digitosAntes = d.length;
    atualizarValidadeTelefone();
  }

  function atualizarValidadeTelefone(): void {
    tel.setCustomValidity(telefoneValido(digitosNacionais(tel.value)) ? '' : erros.whatsapp);
  }

  // ---- Validação ----
  function mensagemDe(c: Campo): string {
    const el = campos[c];
    if (c === 'whatsapp') {
      atualizarValidadeTelefone();
      return el.validity.customError ? erros.whatsapp : '';
    }
    return limpar(el.value, LIMITE[c]).length === 0 ? erros[c] : '';
  }

  function marcar(c: Campo, mensagem: string): void {
    const el = campos[c];
    const alvo = erroDe(c);
    if (alvo) alvo.textContent = mensagem;
    if (mensagem) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }

  function validar(): boolean {
    let primeiro: Campo | null = null;
    let primeiraMensagem = '';
    for (const c of ordem) {
      const m = mensagemDe(c);
      marcar(c, m);
      if (m && !primeiro) { primeiro = c; primeiraMensagem = m; }
    }
    if (primeiro) {
      status.textContent = primeiraMensagem;
      campos[primeiro].focus();
      return false;
    }
    return true;
  }

  function aoDigitar(evento: Event): void {
    const c = (evento.target as HTMLInputElement).name as Campo;
    if (!(c in campos)) return;
    if (campos[c].getAttribute('aria-invalid') === 'true' && !mensagemDe(c)) {
      marcar(c, '');
      if (ordem.every((x) => campos[x].getAttribute('aria-invalid') !== 'true')) status.textContent = '';
    }
  }

  // ---- Envio ----
  async function enviarWebhook(carga: Record<string, string>): Promise<void> {
    const url = site.leadWebhook;
    if (!url.startsWith('https://')) return;
    controlador = new AbortController();
    const prazo = setTimeout(() => controlador?.abort(), TEMPO_WEBHOOK);
    try {
      const resposta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(carga),
        keepalive: true,
        credentials: 'omit',
        signal: controlador.signal,
      });
      if (!resposta.ok) console.warn(`[formulario] webhook respondeu ${resposta.status}`);
    } catch (erro) {
      console.warn('[formulario] webhook falhou', erro);
    } finally {
      clearTimeout(prazo);
    }
  }

  function abrirWhatsApp(url: string): void {
    const celular = matchMedia('(max-width: 819px)').matches;
    if (celular) { location.assign(url); return; }
    const janela = window.open(url, '_blank');
    if (janela) janela.opener = null;
    else location.assign(url);
  }

  function ocupado(sim: boolean): void {
    enviando = sim;
    botao.disabled = sim;
    if (sim) botao.setAttribute('aria-busy', 'true');
    else botao.removeAttribute('aria-busy');
    botao.textContent = sim ? copy.contato.enviando : textoBotao;
  }

  async function aoEnviar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    if (enviando) return;
    if (!validar()) return;
    ocupado(true);
    status.textContent = copy.contato.enviando;
    const nome = limpar(campos.nome.value, LIMITE.nome);
    const negocio = limpar(campos.negocio.value, LIMITE.negocio);
    const digitos = digitosNacionais(campos.whatsapp.value);
    const webhook = enviarWebhook({ nome, whatsapp: `55${digitos}`, negocio, origem: 'site', data: new Date().toISOString() });
    try {
      // A constelação pausa fora da tela: nunca esperar por ela além do limite.
      await Promise.race([animarEnvio(form).catch(() => undefined), pausar(ESPERA_ANIMACAO)]);
      // O webhook usa keepalive (sobrevive à troca de página); esperamos só um instante por ele.
      await Promise.race([webhook, pausar(ESPERA_MAXIMA_WEBHOOK)]);
      if (destruido) return;
      const mensagem = preencher(copy.contato.mensagemWhatsApp, { nome, negocio, whatsapp: formatarTelefone(digitos) });
      abrirWhatsApp(linkWhatsApp(site.contactNumber, mensagem));
      form.reset();
      digitosAntes = 0;
      ordem.forEach((c) => marcar(c, ''));
      status.textContent = copy.contato.sucesso;
    } finally {
      limparTimers();
      if (!destruido) ocupado(false);
    }
  }

  tel.addEventListener('input', aplicarMascara);
  form.addEventListener('input', aoDigitar);
  form.addEventListener('submit', aoEnviar);
  atualizarValidadeTelefone();

  return {
    destroy() {
      destruido = true;
      limparTimers();
      if (fieldset) fieldset.disabled = true;
      controlador?.abort();
      tel.removeEventListener('input', aplicarMascara);
      form.removeEventListener('input', aoDigitar);
      form.removeEventListener('submit', aoEnviar);
      tel.setCustomValidity('');
      ordem.forEach((c) => marcar(c, ''));
      status.textContent = '';
      ocupado(false);
      if (novalidateOriginal === null) form.removeAttribute('novalidate');
      else form.setAttribute('novalidate', novalidateOriginal);
    },
  };
}
