// Funções compartilhadas: Mercado Pago + armazenamento das cartas (Netlify Blobs)
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { emailLigado, enviarCartaPorEmail, enviarParaDono } from "./correio.mjs";

export const PRECO = Number(process.env.PRECO || "24.99"); // valor cobrado de verdade (carta Padrão); 24,99 desde 18/12 noite (23,99 de 09/12 17h a 18/12; 24,99 de 08/12 18h a 09/12; 22,99 antes)
export const PRECO_NATAL = Number(process.env.PRECO_NATAL || "25.99"); // 17/12: Carta Natalina (pacote único, 7 dias; voz 2,99 e para sempre 1,99)
export const PRECO_ANO = Number(process.env.PRECO_ANO || "25.99"); // 26/12: Carta de Ano Novo (pacote único, 7 dias; voz 3,99 e para sempre 3,99, como a Natalina)
export const PRECO_PREMIUM = Number(process.env.PRECO_PREMIUM || "27.99"); // carta Premium; 27,99 desde 09/12 17h (era 29,99 e vitalícia)
// Premium por 27,99 de 26/11 até domingo 29/11 (meia-noite de MS); volta sozinha a 29,99.
// Promoções com hora marcada (horário de MS = UTC-4); as mesmas janelas ficam em PROMOS no carta_tpl.html (texto do site).
// Histórico: 26/11 Premium 27,99; 29/11 25,99 até 3h; 30/11 relâmpago 12,99/15,99 das 11h às 16h.
export const PROMOS = [
  { de: Date.parse("2026-11-30T22:00:00Z"), ate: Date.parse("2026-12-01T02:00:00Z"), padrao: 22.99, premium: 27.99 }, // 30/11 18h–22h: Premium 27,99
  { de: Date.parse("2026-12-01T02:00:00Z"), ate: Date.parse("2026-12-01T04:00:00Z"), padrao: 14.99, premium: 17.99 }, // 30/11 22h–24h: relâmpago
  { de: Date.parse("2026-12-01T04:00:00Z"), ate: Date.parse("2026-12-02T02:30:00Z"), padrao: 15.99, premium: 21.99 }, // 01/12 0h até 22h30 MS: Esquenta de Natal
  { de: Date.parse("2026-12-02T04:30:00Z"), ate: Date.parse("2026-12-02T16:00:00Z"), padrao: 17.99, premium: 21.99 }, // 02/12 0h30 até meio-dia MS: Esquenta de Natal
  { de: Date.parse("2026-12-02T18:45:00Z"), ate: Date.parse("2026-12-03T01:40:00Z"), padrao: 19.99, premium: 24.99 }, // 02/12 14h45 até 21h40 MS: Esquenta de Natal
  { de: Date.parse("2026-12-03T04:30:00Z"), ate: Date.parse("2026-12-03T16:00:00Z"), padrao: 19.99, premium: 24.99 }, // 03/12 0h30 até meio-dia MS: Esquenta de Natal
  { de: Date.parse("2026-12-03T18:30:00Z"), ate: Date.parse("2026-12-03T23:00:00Z"), padrao: 19.99, premium: 24.99 }, // 03/12 14h30 até 19h MS
  // 04/12 (sexta): Semana da Gratidão, 0h30–4h e 8h–15h. Depois disso, sem promoções (pedido do dono, 04/12).
  { de: Date.parse("2026-12-04T04:30:00Z"), ate: Date.parse("2026-12-04T08:00:00Z"), padrao: 17.99, premium: 22.99 },
  { de: Date.parse("2026-12-04T12:00:00Z"), ate: Date.parse("2026-12-04T19:00:00Z"), padrao: 17.99, premium: 22.99 },
  // 04/12 22h30: oferta relâmpago até a meia-noite (pedido do dono)
  { de: Date.parse("2026-12-05T02:25:00Z"), ate: Date.parse("2026-12-05T04:00:00Z"), padrao: 19.99, premium: 24.99 },
];
const promoAgora = () => PROMOS.find(p => Date.now() >= p.de && Date.now() < p.ate);
export const precoPadrao = () => (promoAgora() || {}).padrao || PRECO;
export const precoPremium = () => (promoAgora() || {}).premium || PRECO_PREMIUM;
export const DIAS_PADRAO = 7; // a carta Padrão fica no ar por 7 dias depois do pagamento (pedidos desde 01/12; de 26/11 a 01/12 guardam 15; de 10/11 a 26/11 guardam 30; os anteriores, 90); a Premium é vitalícia
export const diasDe = reg => (reg && reg.diasPadrao) || 90; // pedido sem diasPadrao é de antes de 10/11: 3 meses, como foi vendido
export const planoDe = p => p === "premium" ? "premium" : p === "natal" ? "natal" : p === "ano" ? "ano" : "padrao";
export const festa = p => p === "natal" || p === "ano"; // 26/12: Natalina e Carta de Ano Novo funcionam igual (7 fotos, desejo, oração)
// adicionais avulsos da carta Padrão (order bump). A Premium já vem com todos.
// "grandes" (fotos maiores) não é mais oferecido no site, mas continua valendo para os pedidos antigos.
// A abertura de cinema já inclui as fotos a mais (4 polaroides), então "fotos" não é cobrado junto com "cine".
export const EXTRAS = { esa: 3.99, /* 29/12: era 4,99 */ est: 4.99, vit: 3.99, filme: 3.99, cine: 4.99, fotos: 3.99, album: 2.99, cabine: 2.99, grandes: 1.99, audio: 3.99, chave: 2.99, baloes: 2.99 }; // baloes = motivos em balões no lugar do pote (01/01: 2,99 na Padrão, 1,99 na Premium) // 29/12: chave = abertura "Chave do coração", 2,99 em todas as cartas (1,99 na Premium, CHAVE_PREMIUM); // cabine e álbum: 1,99 desde 27/11 (eram 4,99); áudio 4,99 desde 06/12
// adicionais cobrados também na Premium (06/12: mensagem em áudio)
export const EXTRAS_PREMIUM = ["audio", "vit", "est", "esa", "chave", "baloes"], EXTRAS_NATAL = ["audio", "vit", "album", "chave"], EXTRAS_ANO = ["audio", "vit", "chave"]; // 26/12: esa = Estética Ano Novo (3,99 na Padrão, 2,99 na Premium) // 09/12: "para sempre" virou adicional também na Premium
export const VIT_PREMIUM = 2.99, EST_PREMIUM = 2.99, ESA_PREMIUM = 2.99; // 22/12: Estética Natalina (carta abre como a Carta de Natal): 4,99 na Padrão (EXTRAS.est), 2,99 na Premium
export const BALOES_PREMIUM = 1.99; // 01/01: Motivos em balões na Premium (na Padrão, EXTRAS.baloes)
export const CHAVE_PREMIUM = 1.99; // 29/12: Chave do coração na Premium (pedido do dono)
export const AUDIO_PREMIUM = 2.99; // 09/12: voz na Premium por 2,99 (na Padrão segue EXTRAS.audio) // "para sempre" na Premium (na Padrão segue EXTRAS.vit)
export const VIT_NATAL = 3.99, AUDIO_NATAL = 3.99, ALBUM_NATAL = 2.99; // 21/12: álbum de Natal 2,99 (pedido do dono); // 20/12: para sempre 3,99 (era 2,99 desde 17/12) e voz 3,99 (pedido do dono) // 17/12: adicionais da Carta Natalina
export const VIT_ANO = 3.99, AUDIO_ANO = 3.99; // 26/12: adicionais da Carta de Ano Novo
export const precoExtra = (k, plano) => k === "chave" ? (planoDe(plano) === "premium" ? CHAVE_PREMIUM : EXTRAS.chave) : planoDe(plano) === "ano" ? (k === "vit" ? VIT_ANO : k === "audio" ? AUDIO_ANO : 0) : planoDe(plano) === "natal" ? (k === "vit" ? VIT_NATAL : k === "audio" ? AUDIO_NATAL : k === "album" ? ALBUM_NATAL : 0) : planoDe(plano) === "premium" && k === "baloes" ? BALOES_PREMIUM : planoDe(plano) === "premium" && k === "vit" ? VIT_PREMIUM : planoDe(plano) === "premium" && k === "audio" ? AUDIO_PREMIUM : planoDe(plano) === "premium" && k === "est" ? EST_PREMIUM : planoDe(plano) === "premium" && k === "esa" ? ESA_PREMIUM : EXTRAS[k];
export const extrasDe = (lista, plano) => {
  if (!Array.isArray(lista)) return [];
  if (planoDe(plano) === "ano") return EXTRAS_ANO.filter(k => lista.includes(k));
  if (planoDe(plano) === "natal") return EXTRAS_NATAL.filter(k => lista.includes(k)); // 21/12: Natalina: voz, para sempre e álbum de Natal
  if (lista.includes("esa") || lista.includes("est")) lista = lista.filter(k => k !== "baloes"); // as estéticas já trocam o pote
  if (planoDe(plano) === "premium") return EXTRAS_PREMIUM.filter(k => lista.includes(k)); // a Natalina tem os mesmos adicionais da Premium (voz e para sempre)
  const v = Object.keys(EXTRAS).filter(k => lista.includes(k));
  return v.includes("cine") ? v.filter(k => k !== "fotos") : v;
};
// 13/12: desconto do remarketing: quem entrou pelo anúncio com ?volta=1 tem R$ 4 a menos só na carta (não nos adicionais)
// por 48 h desde a 1ª entrada pelo link (o site manda a hora dessa entrada em "volta"; mesmo valor em VOLTA_DESC no carta_tpl.html)
export const DESCONTO_VOLTA = 4;
export const VOLTA_ATE = Date.parse("2027-01-02T03:59:59Z"); // 15/12 (pedido do dono): desconto do remarketing vale até o fim de 1º/01 (MS), mesmo passadas as 48 h
export const voltaValida = t => { const n = Number(t); return n > 0 && n <= Date.now() + 10 * 60e3 && (Date.now() - n < 48 * 3600e3 || Date.now() < VOLTA_ATE); };
export const valorDo = (plano, extras = [], volta = false) => Math.round(((planoDe(plano) === "premium" ? precoPremium() : planoDe(plano) === "natal" ? PRECO_NATAL : planoDe(plano) === "ano" ? PRECO_ANO : precoPadrao())
  - (volta && !festa(plano) ? DESCONTO_VOLTA : 0)
  + extrasDe(extras, plano).reduce((s, k) => s + precoExtra(k, plano), 0)) * 100) / 100;
// o pedido tem este recurso? (Premium tem tudo; Padrão só os adicionais que comprou)
// brindes dados pelo dono a pedidos específicos (adicional liberado sem cobrar)
export const BRINDES = { "SNAtDuvZMgO7": ["fotos"] }; // 08/12: mais 3 polaroides (6 no varal), presente do dono
export function comBrindes(id, reg) { if (reg && BRINDES[id]) reg.extras = [...new Set([...(Array.isArray(reg.extras) ? reg.extras : []), ...BRINDES[id]])]; return reg; }
export const temRecurso = (reg, k) => !!reg && ((reg.plano === "premium" && !EXTRAS_PREMIUM.includes(k)) || (Array.isArray(reg.extras) && reg.extras.includes(k)));
// a carta como vai para o site: o servidor marca o que o pedido liberou (pl = Premium, ex = adicionais)
export function cartaEntregue(reg, carta = reg.carta) {
  const ex = extrasDe(reg.extras, reg.plano);
  if (reg.plano === "premium") return ex.length ? { ...carta, pl: "p", ex } : { ...carta, pl: "p" };
  if (reg.plano === "natal") return ex.length ? { ...carta, pl: "n", ex } : { ...carta, pl: "n" };
  if (reg.plano === "ano") return ex.length ? { ...carta, pl: "a", ex } : { ...carta, pl: "a" };
  return ex.length ? { ...carta, ex } : carta;
}
// a carta Padrão (só pedidos com plano, feitos depois que os pacotes existiram) expira em 7 dias desde 01/12 (15 de 26/11 a 01/12; 30 nos pedidos de 10/11 a 26/11; 90 nos de antes) depois do pagamento,
// a não ser que tenha comprado o adicional "carta vitalícia"
export function expirou(reg) {
  /* 09/12: Premium de pedidos novos (premiumExpira) também fica 7 dias, a não ser que tenha "para sempre"; as Premium antigas seguem vitalícias */
  if (!reg || temRecurso(reg, "vit") || !temPrazo(reg)) return false;
  return Date.now() > inicioPrazo(reg) + diasDe(reg) * 864e5;
}
// 17/12: carta trancada até uma data (Carta Natalina só no Natal): os dias no ar começam a contar quando ela abre
export const inicioPrazo = reg => { const pg = reg.pagoEm || reg.criado || 0, ab = reg.carta && typeof reg.carta.ab === "string" ? Date.parse(reg.carta.ab) : NaN; return ab > pg ? ab : pg; };
// pedidos que ficam 7 dias no ar (a não ser com "para sempre"): Padrão, Premium nova (premiumExpira) e Natalina
export const temPrazo = reg => !!reg && (reg.plano === "padrao" || festa(reg.plano) || (reg.plano === "premium" && !!reg.premiumExpira));
export const DESCRICAO = "Carta com Propósito";
export const DIAS_PARA_EDITAR = 7;
// cartas que o dono liberou para editar sem prazo (06/12: carta do Mauricio, a da música cortada)
export const EDITAR_SEM_PRAZO = new Set(["OQPebwkYwWL5"]);
export const editarAteDe = (id, desde) => EDITAR_SEM_PRAZO.has(id) ? desde + 100 * 365 * 864e5 : desde + DIAS_PARA_EDITAR * 864e5;
const MP = "https://api.mercadopago.com";

export const loja = () => getStore({ name: "cartas", consistency: "strong" });
// Pix gerados e ainda não pagos (chave p/<id>), para o lembrete automático por e-mail (functions/lembrete.mjs)
export const pendentes = () => getStore({ name: "pendentes", consistency: "strong" });

// Página /meuacesso: guarda quais cartas cada e-mail comprou (store "acessos", chave e/<hash do e-mail>).
// O e-mail não fica escrito aqui, só o hash dele.
export const acessos = () => getStore({ name: "acessos", consistency: "strong" });
export const chaveEmail = email => "e/" + sha(email);
export async function guardarNoAcesso(email, id) {
  const k = chaveEmail(email), atual = (await acessos().get(k, { type: "json" }).catch(() => null)) || { ids: [] };
  if (atual.ids.includes(id)) return;
  atual.ids.push(id);
  await acessos().setJSON(k, atual);
}

export function resposta(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function idValido(id) { return typeof id === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(id); }

export function enderecoSite(req) {
  return (process.env.URL || new URL(req.url).origin).replace(/\/$/, "");
}

// confere se a carta tem um formato razoável e não é grande demais.
// O que é do Premium (mais polaroides e o mini filme) só fica se o pedido for Premium ou tiver o adicional.
// 25/12: vozes novas ficam no próprio site (/f/<id>), o Cloudinary foi desativado
const VOZ_SITE = /^https:\/\/cartacomproposito\.com\.br\/f\/[A-Za-z0-9]{12,40}\.(webm|m4a|mp4|ogg|wav|mp3|aac)$/;
export function limparCarta(c, plano, extras = []) {
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  if (!Array.isArray(c.v) || !c.v.length || typeof c.p !== "string" || !c.p.trim()) return null;
  const texto = JSON.stringify(c);
  if (texto.length > 20000) return "grande";
  const limpa = JSON.parse(texto);
  delete limpa.pl; delete limpa.ex; // quem diz o que está liberado é o pedido, nunca a carta
  const premium = planoDe(plano) === "premium", natal = festa(planoDe(plano)), ex = extrasDe(extras, plano); // 26/12: a Carta de Ano Novo segue a Natalina
  // 17/12: Carta Natalina: 7 fotos na árvore (reaproveitadas no presente e no filme) e o desejo da estrela (dj)
  if (natal) { if (typeof limpa.dj === "string") limpa.dj = limpa.dj.slice(0, 300); else delete limpa.dj; } else delete limpa.dj;
  const nfu = natal ? 7 : premium ? 6 : ex.includes("cine") ? 7 : ex.includes("fotos") ? 6 : 3;
  if (Array.isArray(limpa.fu)) limpa.fu = limpa.fu.slice(0, nfu);
  if (Array.isArray(limpa.fc)) limpa.fc = limpa.fc.slice(0, nfu);
  if (!natal && (premium || ex.includes("filme")) && Array.isArray(limpa.mf)) limpa.mf = limpa.mf.slice(0, premium ? 7 : 3); else delete limpa.mf;
  // cabine de fotos (16/11): até 4 fotos só dela
  if (!natal && (premium || ex.includes("cabine")) && Array.isArray(limpa.cb)) limpa.cb = limpa.cb.slice(0, 4); else delete limpa.cb;
  // 29/12: foto própria da Chave do coração, só se o pedido tem ela
  if (!(ex.includes("chave") && typeof limpa.cf === "string" && /^[\w\/.-]{1,200}$/.test(limpa.cf))) delete limpa.cf;
  const cp = limpa.cp; if (!(ex.includes("chave") && Array.isArray(cp) && cp.length === 3 && cp.every(Number.isFinite) && cp[0] >= 0 && cp[0] <= 100 && cp[1] >= 0 && cp[1] <= 100 && cp[2] >= 100 && cp[2] <= 300)) delete limpa.cp; // enquadramento da foto: lado, altura e zoom
  // mensagem em áudio (06/12): só o endereço do Cloudinary da conta, e só se o pedido comprou o áudio
  if (!(ex.includes("audio") && typeof limpa.au === "string" && (/^https:\/\/res\.cloudinary\.com\/kmd9kglx\/(video|raw)\/upload\/[\w\/.,-]+$/.test(limpa.au) || VOZ_SITE.test(limpa.au)))) delete limpa.au;
  return limpa;
}

export async function mp(caminho, { metodo = "GET", corpo, idem } = {}) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta a variável MP_ACCESS_TOKEN no Netlify");
  const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  if (idem) headers["X-Idempotency-Key"] = idem;
  const r = await fetch(MP + caminho, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("Mercado Pago", r.status, JSON.stringify(j).slice(0, 500)); throw new Error("mp " + r.status); }
  return j;
}

// ===== Plano B: PagBank (só Pix), para usar se o Mercado Pago der problema =====
// Liga com as variáveis PAGAMENTO=pagbank e PAGBANK_TOKEN no Netlify (PAGBANK_SANDBOX=1 para testar).
// Sem elas, tudo continua no Mercado Pago. O PagBank exige o CPF de quem paga; o CPF vai só para o PagBank
// e não fica guardado na carta. O cartão fica escondido enquanto o plano B estiver ligado.
export const usaReserva = () => process.env.PAGAMENTO === "pagbank" && !!process.env.PAGBANK_TOKEN;
const PB = () => process.env.PAGBANK_SANDBOX ? "https://sandbox.api.pagseguro.com" : "https://api.pagseguro.com";
export async function pagbank(caminho, { metodo = "GET", corpo, idem } = {}) {
  const token = process.env.PAGBANK_TOKEN;
  if (!token) throw new Error("Falta a variável PAGBANK_TOKEN no Netlify");
  const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" };
  if (idem) headers["x-idempotency-key"] = idem;
  const r = await fetch(PB() + caminho, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("PagBank", r.status, JSON.stringify(j).slice(0, 500)); throw new Error("pagbank " + r.status); }
  return j;
}
export function cpfValido(v) {
  const c = String(v || "").replace(/\D/g, "");
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return "";
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]) ? c : "";
}
// pedido do PagBank pago: alguma cobrança com status PAID e o valor certo
async function pagoNoPagBank(id, reg, valorPedido) {
  const o = await pagbank("/orders/" + encodeURIComponent(reg.pbOrder));
  if (o.reference_id !== id) return null;
  const c = (o.charges || []).find(x => x.status === "PAID" && Number((x.amount || {}).value) >= Math.round(valorPedido * 100) - 1);
  return c ? (c.id || o.id) : null;
}

// procura no Mercado Pago um pagamento aprovado para esta carta
// Pix: API de Orders (reg.mpOrder). Cartão: Checkout Pro (busca de pagamentos por external_reference).
// Depois de pago, manda o e-mail com o link e o QR code (se a pessoa pediu e se ainda não foi).
// 13/12: com "fundo" (context.waitUntil do status), responde "pago" na hora e manda Meta, aviso do dono e e-mail depois, em segundo plano
export async function confirmarPagamento(id, reg, { email = true, fundo } = {}) {
  // 29/12: a compra não chegou à Meta na hora? tenta de novo (até 47 h: depois disso a Meta não junta mais com o aviso do navegador)
  if (reg.pago && !reg.metaOk && Date.now() - reg.pagoEm > 60e3 && Date.now() - reg.pagoEm < 47 * 36e5) { const de = avisarMeta(id, reg).catch(e => console.error("Meta CAPI", e.name)); if (fundo) fundo(de); else await de; }
  if (reg.pago) { if (email) { if (fundo) fundo(mandarEmail(id, reg)); else await mandarEmail(id, reg); } return true; }
  const valorPedido = Number(reg.valor) || 17.99; // pedidos antigos foram criados a 17,99
  let aprovado = null;
  if (reg.pbOrder) { // pedido feito pelo plano B (PagBank)
    try { aprovado = await pagoNoPagBank(id, reg, valorPedido); } catch (e) {}
    if (!aprovado) return false;
  }
  if (!aprovado && reg.mpOrder) {
    try {
      const o = await mp("/v1/orders/" + encodeURIComponent(reg.mpOrder));
      if (o.external_reference === id && o.status === "processed" && Number(o.total_amount) >= valorPedido - 0.01) aprovado = o.id;
    } catch (e) {}
  }
  if (!aprovado) {
    try {
      const j = await mp("/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(id));
      const ok = (j.results || []).find(p => p.status === "approved" && p.external_reference === id && Number(p.transaction_amount) >= valorPedido - 0.01);
      if (ok) aprovado = ok.id;
    } catch (e) {}
  }
  if (!aprovado) return false;
  const tok = Math.random().toString(36).slice(2);
  reg.pago = true; reg.pagoEm = Date.now(); reg[reg.pbOrder ? "pbId" : "mpId"] = aprovado; reg.avisoTok = tok;
  await loja().setJSON("c/" + id, reg);
  const depois = async () => {
    try { await avisarMeta(id, reg); } catch (e) { console.error("Meta CAPI", e.message); }
    await Promise.all([avisarDono(id, reg, tok).catch(e => console.error("Aviso de venda", e.message)), emailDono(id, reg)]); // 29/12: juntos, um não atrasa o outro
    if (email) await mandarEmail(id, reg);
  };
  console.log("pago-origem", id, reg.origem || "direto", "valor=" + reg.valor, "clique=" + (reg.nav && reg.nav.fbc ? "sim" : "nao"), "anuncio=" + (reg.anuncio || "-")); // 16/12: venda que veio do anúncio do TikTok ou da Meta
  if (reg.volta) console.log("pago-volta", id, "valor=" + reg.valor); // 14/12: venda com o desconto do remarketing (sem dados do comprador)
  if (fundo) fundo(depois()); else await depois();
  return true;
}

// ===== Renovar a carta Padrão que passou do prazo: "Tornar ela para sempre" (26/11) =====
// Pix separado, com external_reference "<id>.renova". Pago: a carta ganha o "vit" e volta a abrir para sempre.
export const PRECO_RENOVA = 9.97;
export const ANO_NO_AR = true; // 1º/01 (pedido do dono): Ano Novo sem data para acabar (renovar já com a Estética Ano Novo); para tirar: false aqui e em fonte/carta_tpl.html
export const podeEsaRenova = reg => !!reg && ANO_NO_AR && (planoDe(reg.plano) === "padrao" || planoDe(reg.plano) === "premium") && !temRecurso(reg, "esa");
export const ESA_RENOVA = 2.99; // 29/12 (pedido do dono): na renovação a Estética Ano Novo sai por 2,99 em qualquer carta (na Padrão era 4,99)
export const precoEsaRenova = () => ESA_RENOVA;
export const refRenova = id => id + "_renova"; // 06/12: era ".renova", mas o Mercado Pago não aceita ponto na referência (só letras, números, - e _)
export async function confirmarRenovacao(id, reg) {
  if (!reg || !temPrazo(reg)) return false;
  if (temRecurso(reg, "vit")) return true;
  const ref = refRenova(id);
  let aprovado = null, pago = 0;
  if (reg.renova && reg.renova.order) {
    try {
      const o = await mp("/v1/orders/" + encodeURIComponent(reg.renova.order));
      if (o.external_reference === ref && o.status === "processed" && Number(o.total_amount) >= PRECO_RENOVA - 0.01) { aprovado = o.id; pago = Number(o.total_amount); }
    } catch (e) {}
  }
  if (!aprovado) {
    try {
      const j = await mp("/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(ref));
      const ok = (j.results || []).find(p => p.status === "approved" && p.external_reference === ref && Number(p.transaction_amount) >= PRECO_RENOVA - 0.01);
      if (ok) { aprovado = ok.id; pago = Number(ok.transaction_amount); }
    } catch (e) {}
  }
  if (!aprovado) return false;
  const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null) || reg;
  if (temRecurso(atual, "vit")) return true;
  const valorPago = pago || PRECO_RENOVA, comEsa = !!(atual.renova && atual.renova.esa) && !temRecurso(atual, "esa") && valorPago >= (atual.renova.valor || 0) - 0.01; // um Pix antigo sem a estética renova, mas não dá a estética
  atual.extras = [...(Array.isArray(atual.extras) ? atual.extras : []), "vit", ...(comEsa ? ["esa"] : [])]; // 28/12: renovada com a Estética Ano Novo
  if (comEsa && atual.carta) atual.carta.sv = 1; // 01/01: sem nada escrito de virada de ano
  atual.renova = { ...(atual.renova || {}), pagoEm: Date.now(), mpId: aprovado, valor: valorPago };
  await loja().setJSON("c/" + id, atual);
  try {
    const topico = (process.env.NTFY_TOPICO || "").trim();
    if (topico) {
      const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
      const q = new URLSearchParams({ title: "Obrigado Deus 💌🙏🏻", priority: "high", click: site + "/c/" + id });
      await mandarNtfy(topico, q, { body: "Carta renovada para sempre" + (comEsa ? " com a Estética Celebração 🎆" : "") + " 💰R$ " + Number(valorPago).toFixed(2).replace(".", ",") + " 💸\nToque para ver 👀" });
    }
  } catch (e) { console.error("Aviso de renovação", e.message); }
  return true;
}

// ===== Mensagem em áudio depois de pagar (06/12) =====
// Pix separado de 3,99 (era 4,99 até 07/12), com external_reference "<id>_voz". A carta com o áudio fica guardada em reg.vozPendente;
// quando o Pix cai, o pedido ganha o "audio" e a carta passa a ter a voz.
export const refVoz = id => id + "_voz"; // o Mercado Pago não aceita ponto na referência
export const audioValido = u => typeof u === "string" && (/^https:\/\/res\.cloudinary\.com\/kmd9kglx\/(video|raw)\/upload\/[\w\/.,-]+$/.test(u) || VOZ_SITE.test(u));
export async function confirmarVoz(id, reg) {
  if (!reg || !reg.pago) return false;
  if (temRecurso(reg, "audio")) return true;
  if (!reg.vozPendente || !audioValido(reg.vozPendente.au)) return false;
  const ref = refVoz(id), preco = precoExtra("audio", reg.plano);
  let aprovado = null;
  if (reg.voz && reg.voz.order) {
    try {
      const o = await mp("/v1/orders/" + encodeURIComponent(reg.voz.order));
      if (o.external_reference === ref && o.status === "processed" && Number(o.total_amount) >= preco - 0.01) aprovado = o.id;
    } catch (e) {}
  }
  if (!aprovado) {
    try {
      const j = await mp("/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(ref));
      const ok = (j.results || []).find(p => p.status === "approved" && p.external_reference === ref && Number(p.transaction_amount) >= preco - 0.01);
      if (ok) aprovado = ok.id;
    } catch (e) {}
  }
  if (!aprovado) return false;
  const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null) || reg;
  if (temRecurso(atual, "audio")) return true;
  const pend = atual.vozPendente || reg.vozPendente;
  atual.extras = [...(Array.isArray(atual.extras) ? atual.extras : []), "audio"];
  atual.carta = { ...(atual.carta || {}), au: pend.au };
  if (pend.sa) atual.carta.sa = 1; else delete atual.carta.sa;
  atual.voz = { ...(atual.voz || {}), pagoEm: Date.now(), mpId: aprovado, valor: preco };
  delete atual.vozPendente;
  await loja().setJSON("c/" + id, atual);
  try {
    const topico = (process.env.NTFY_TOPICO || "").trim();
    if (topico) {
      const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
      const q = new URLSearchParams({ title: "Obrigado Deus 💌🙏🏻", priority: "high", click: site + "/c/" + id });
      await mandarNtfy(topico, q, { body: "Voz adicionada na carta 🎙️ 💰R$ " + preco.toFixed(2).replace(".", ",") + " 💸\nToque para ver 👀" });
    }
  } catch (e) { console.error("Aviso da voz", e.message); }
  return true;
}

// cartão: o pagamento mais recente deste pedido foi recusado pelo Mercado Pago (antifraude, saldo etc.)?
export async function cartaoRecusado(id) {
  const j = await mp("/v1/payments/search?sort=date_created&criteria=desc&external_reference=" + encodeURIComponent(id));
  const p = (j.results || []).find(x => x.external_reference === id);
  return !!p && p.status === "rejected";
}

// 29/12: o ntfy grátis tem limite por endereço de internet, e o do Netlify é dividido com outros sites: às vezes ele recusa (429).
// Antes o site não conferia a resposta e o aviso sumia calado. Agora confere, tenta até 3 vezes e anota no log ("ntfy ok" / "ntfy recusou 429").
// Com NTFY_TOKEN (conta do dono no ntfy, opcional) o limite passa a ser o da conta dele, não o do endereço dividido.
export async function mandarNtfy(topico, q, { body, headers = {} }) {
  const token = (process.env.NTFY_TOKEN || "").trim(), qual = (String(q.get("click") || "").match(/\/c\/([\w-]+)/) || [])[1] || "";
  let comToken = !!token;
  for (let t = 0; t < 3; t++) {
    if (t) await new Promise(r => setTimeout(r, t * 1500));
    try {
      const r = await fetch("https://ntfy.sh/" + encodeURIComponent(topico) + "?" + q, { method: "POST", headers: comToken ? { ...headers, Authorization: "Bearer " + token } : headers, body, signal: AbortSignal.timeout(4000) });
      if (r.ok) { console.log("ntfy ok", qual, t ? "tentativa=" + (t + 1) : ""); return true; }
      console.error("ntfy recusou", r.status, qual);
      if (comToken && (r.status === 401 || r.status === 403)) comToken = false; // código errado ou vencido: manda sem ele
    } catch (e) { console.error("ntfy sem resposta", e.name, qual); }
  }
  return false;
}
// Toque no celular do dono a cada venda, pelo app ntfy (variável NTFY_TOPICO no Netlify).
// Se o status e o webhook confirmarem ao mesmo tempo, só quem gravou por último avisa (avisoTok).
// Não manda nome nem e-mail de quem comprou.
const NOME_AD = { vit: "para sempre", audio: "voz", cabine: "cabine de fotos", album: "álbum de ouro", filme: "mini filme", fotos: "fotos extras", cine: "abertura de cinema", grandes: "fotos grandes", est: "estética de Natal", esa: "estética Celebração", chave: "chave do coração", baloes: "motivos em balões" };
async function avisarDono(id, reg, tok) {
  const topico = (process.env.NTFY_TOPICO || "").trim();
  if (!topico) return;
  await new Promise(r => setTimeout(r, 800));
  const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null);
  if (atual && atual.avisoTok && atual.avisoTok !== tok) return;
  const premium = planoDe(reg.plano) === "premium";
  const valor = (Number(reg.valor) || PRECO).toFixed(2).replace(".", ",");
  const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
  const nAd = extrasDe(reg.extras, reg.plano).length;
  const tipo = premium ? "PREMIUM" : nAd ? "PADRÃO + ADICIONAL" : "PADRÃO";
  const q = new URLSearchParams({ title: "Obrigado Deus 💌🙏🏻", priority: "high", click: site + "/c/" + id });
  await mandarNtfy(topico, q, {
    // 14/12: venda com o desconto do remarketing (?volta=1) ganha uma linha própria no aviso
    // 14/12: com o desconto do remarketing, a linha diz também quais adicionais a pessoa levou junto
    // 15/12: na Premium, diz cada adicional pelo nome ("Premium + voz + para sempre"); antes escrevia "+ áudio" para qualquer adicional
    body: `${reg.plano === "ano" ? "🎆 Celebração" + extrasDe(reg.extras, reg.plano).map(k => " + " + (NOME_AD[k] || k)).join("") : reg.plano === "natal" ? "🎄 Natalina" + extrasDe(reg.extras, reg.plano).map(k => " + " + (k === "album" ? "álbum de Natal" : NOME_AD[k] || k)).join("") : premium ? "Premium" + extrasDe(reg.extras, reg.plano).map(k => " + " + (NOME_AD[k] || k)).join("") : nAd ? "Padrão + " + nAd + (nAd > 1 ? " adicionais" : " adicional") : "Padrão"} 💰R$ ${valor} 💸${reg.volta ? "\n🎁 com desconto do remarketing (−R$ " + DESCONTO_VOLTA + ")" + (nAd ? " + " + extrasDe(reg.extras, reg.plano).map(k => NOME_AD[k] || k).join(", ") : " · sem adicional") : ""}${reg.origem === "tiktok" ? "\n📱 veio do anúncio do TikTok" : ""}${reg.anuncio ? "\n📣 anúncio: " + reg.anuncio : ""}\nToque para ver 👀`,
  });
}

// ===== Aviso de Pix não pago pelo WhatsApp (o dono manda na mão) =====
// No pagamento, a pessoa pode deixar o WhatsApp (opcional). Se o Pix ficar 4 minutos sem pagar (desde 28/11; o Pix vale 7),
// o dono recebe no ntfy um botão "Mandar WhatsApp", que abre /api/zap (com uma chave do pedido)
// e de lá o WhatsApp da pessoa com a mensagem pronta. O número nunca vai para o ntfy.
// Não usa função agendada: a verificação pega carona nas chamadas do site (pagar e status), no máximo a cada 5 minutos.
export function zapValido(v) {
  let d = String(v || "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return /^55\d{10,11}$/.test(d) ? d : "";
}
const ZAP_ESPERA = 4 * 60e3, ZAP_LIMITE = 24 * 3600e3, ZAP_INTERVALO = 5 * 60e3;
export async function verPendentesZap() {
  const topico = (process.env.NTFY_TOPICO || "").trim();
  if (!topico) return;
  const st = pendentes();
  const ult = await st.get("ultimo", { type: "json" }).catch(() => null);
  if (ult && Date.now() - (ult.t || 0) < ZAP_INTERVALO) return;
  await st.setJSON("ultimo", { t: Date.now() });
  const { blobs } = await st.list({ prefix: "p/" });
  for (const b of blobs) {
    const id = b.key.slice(2), fora = () => st.delete(b.key).catch(() => {});
    try {
      const reg = await loja().get("c/" + id, { type: "json" });
      if (!reg || reg.pago || !reg.whats || reg.zapEm) { await fora(); continue; }
      const idade = Date.now() - (reg.criado || 0);
      if (idade < ZAP_ESPERA) continue;
      if (idade > ZAP_LIMITE) { await fora(); continue; }
      if (await confirmarPagamento(id, reg).catch(() => false)) { await fora(); continue; }
      reg.zapEm = Date.now(); // marca antes, para nunca avisar duas vezes
      await loja().setJSON("c/" + id, reg);
      await fora();
      await avisarZap(id, reg, topico);
    } catch (e) { console.error("zap", id, e.message); }
  }
}
async function avisarZap(id, reg, topico) {
  const premium = planoDe(reg.plano) === "premium";
  const valor = (Number(reg.valor) || PRECO).toFixed(2).replace(".", ",");
  const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
  const link = site + "/api/zap?id=" + encodeURIComponent(id) + "&k=" + encodeURIComponent(reg.zapTok || "");
  const hm = t => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  const hora = hm(reg.criado || Date.now()), vale = hm((reg.criado || Date.now()) + 7 * 60e3);
  const q = new URLSearchParams({ title: "Pix não pago ⏳", tags: "hourglass", click: link });
  await mandarNtfy(topico, q, {
    headers: { Actions: "view, Mandar WhatsApp, " + link },
    body: `Carta ${reg.plano === "ano" ? "de Celebração" : reg.plano === "natal" ? "Natalina" : premium ? "Premium" : "Padrão"} · R$ ${valor} · Pix gerado às ${hora} (Brasília) e ainda não pago. Ele vale até ${vale}.\nToque em "Mandar WhatsApp" para lembrar a pessoa.`,
  });
}

// E-mail com o link e o QR code para quem comprou. Só manda uma vez (e desiste depois de 3 erros);
// "forcar" é o botão "Receber no meu e-mail" da tela da carta paga.
function prazo(p, ms) {
  let t; const limite = new Promise((_, nao) => { t = setTimeout(() => nao(new Error("demorou")), ms); });
  return Promise.race([p, limite]).finally(() => clearTimeout(t));
}
// 22/12 (pedido do dono): e-mail para o dono a cada carta paga, com link, QR code e mensagem pronta (uma vez por carta)
async function emailDono(id, reg) {
  if (!emailLigado() || reg.donoEmailOk) return;
  try {
    const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
    const link = site + "/c/" + id, ct = reg.carta || {};
    let cartao = null; /* o cartão bonito (selo, nome e QR em coração); se não der para desenhar, vai só o QR */
    try { const { cartaoPNG } = await import("./cartao.mjs"); cartao = cartaoPNG({ link, para: ct.p, tema: ct.th, natal: reg.plano === "natal" || temRecurso(reg, "est"), ano: reg.plano === "ano" || temRecurso(reg, "esa") }); } catch (e) { console.error("cartao-dono falhou", e.message); }
    await prazo(enviarParaDono({ link, para: ct.p, valor: reg.valor, plano: reg.plano, cartao }), 15000);
    const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null);
    const r = atual || reg; r.donoEmailOk = Date.now(); reg.donoEmailOk = r.donoEmailOk;
    await loja().setJSON("c/" + id, r);
    console.log("email-dono ok", id);
  } catch (e) { console.error("email-dono falhou", id, e.code || (e.message === "demorou" ? "demorou" : "erro"), e.responseCode || ""); }
}

export async function mandarEmail(id, reg, { forcar = false } = {}) {
  if (!emailLigado() || !reg.pago || !reg.email) return false;
  if (!forcar && (!reg.querEmail || reg.emailOk || (reg.emailErros || 0) >= 3)) return !!reg.emailOk;
  const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null);
  if (atual) Object.assign(reg, atual); // outra chamada pode ter acabado de mandar
  if (!forcar && reg.emailOk) return true;
  try {
    const site = (process.env.URL || "https://cartacomproposito.com.br").replace(/\/$/, "");
    await prazo(enviarCartaPorEmail({ link: site + "/c/" + id, emailDestino: reg.email, para: (reg.carta || {}).p, plano: reg.plano === "padrao" && temRecurso(reg, "vit") ? "vitalicia" : reg.plano, dias: diasDe(reg) }), 9000);
    reg.emailOk = Date.now(); reg.emailEnvios = (reg.emailEnvios || 0) + 1;
  } catch (e) {
    console.error("E-mail da carta não foi", e.code || (e.message === "demorou" ? "demorou" : "erro"), e.responseCode || ""); // sem o endereço de ninguém
    reg.emailErros = (reg.emailErros || 0) + 1;
  }
  await loja().setJSON("c/" + id, reg);
  return !!reg.emailOk;
}

// guarda dados do navegador de quem está comprando, para o Meta reconhecer a compra
// 29/12: "rastro" vem da página (clique no anúncio e código sorteado do aparelho); vale quando o cookie sumiu
export const nomeAnuncio = r => String((r && r.anuncio) || "").replace(/[^\p{L}\p{N} ._\-+()]/gu, "").trim().slice(0, 80) || undefined;
const maisNovo = (a, b) => { // clique do cookie ou o guardado: fica o mais recente (o mesmo clique: o do cookie)
  if (!a || !b) return a || b || undefined;
  const p = x => String(x).split("."), pa = p(a), pb = p(b);
  return pa.slice(3).join(".") !== pb.slice(3).join(".") && Number(pb[2]) > Number(pa[2]) ? b : a;
};
export function dadosNavegador(req, rastro) {
  const r = rastro && typeof rastro === "object" ? rastro : {};
  const h = req.headers, ck = {};
  String(h.get("cookie") || "").split(";").forEach(p => { const i = p.indexOf("="); if (i > 0) ck[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return {
    ip: h.get("x-nf-client-connection-ip") || (h.get("x-forwarded-for") || "").split(",")[0].trim() || undefined,
    ua: (h.get("user-agent") || "").slice(0, 400) || undefined,
    fbp: ck._fbp || undefined,
    fbc: maisNovo(ck._fbc, /^fb\.1\.\d{13}\.[\w.-]{10,480}$/.test(String(r.fbc || "")) ? r.fbc : undefined),
    vid: /^[a-z0-9]{16,40}$/.test(String(r.vid || "")) ? r.vid : undefined,
  };
}

// API de Conversões: o próprio servidor avisa o Meta que a compra foi paga
// (conta a venda mesmo se a pessoa fechou o site antes do Pix cair)
export const sha = v => createHash("sha256").update(String(v).trim().toLowerCase()).digest("hex");
export async function avisarMeta(id, reg) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token || reg.metaOk) return;
  const pixel = process.env.META_PIXEL_ID || "1595171231774957";
  const n = reg.nav || {};
  const user_data = { external_id: n.vid ? [sha(n.vid), sha(id)] : [sha(id)], country: [sha("br")] };
  if (reg.email) user_data.em = [sha(reg.email)];
  if (n.ip) user_data.client_ip_address = n.ip;
  if (n.ua) user_data.client_user_agent = n.ua;
  if (n.fbp) user_data.fbp = n.fbp;
  if (n.fbc) user_data.fbc = n.fbc;
  const corpo = { data: [{
    event_name: "Purchase", event_time: Math.floor((reg.pagoEm || Date.now()) / 1000), event_id: "compra_" + id,
    action_source: "website", event_source_url: (process.env.URL || "https://cartacomproposito.com.br") + "/",
    user_data, custom_data: { currency: "BRL", value: Number(reg.valor) || 17.99, content_name: DESCRICAO },
  }] };
  if (process.env.META_TEST_CODE) corpo.test_event_code = process.env.META_TEST_CODE;
  // 29/12: até 2 tentativas; se as duas falharem, confirmarPagamento tenta de novo mais tarde (o event_id repetido não conta duas vezes)
  let ok = false;
  for (let t = 0; t < 2 && !ok; t++) {
    if (t) await new Promise(f => setTimeout(f, 1000));
    try {
      const r = await fetch("https://graph.facebook.com/v23.0/" + pixel + "/events?access_token=" + encodeURIComponent(token), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(4000),
      });
      ok = r.ok;
      if (!ok) console.error("Meta CAPI", r.status, (await r.text().catch(() => "")).slice(0, 400));
    } catch (e) { console.error("Meta CAPI", e.name); }
  }
  if (!ok) return;
  reg.metaOk = true;
  const atual = await loja().get("c/" + id, { type: "json" }).catch(() => null) || reg; // não apaga uma edição feita enquanto a Meta respondia
  atual.metaOk = true;
  await loja().setJSON("c/" + id, atual);
}

// Spotify só toca 30 segundos para quem não está logado. Procuramos a mesma música no YouTube,
// que toca completa e começa sozinha quando a carta é aberta.
const YT_CHAVE = process.env.YOUTUBE_KEY || "AIzaSyB4hj6bF9qJPjQ_xouOqqlUJ9WlTl5yYb0";
const desfazer = t => String(t || "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
export async function nomeSpotify(tipoId) {
  const m = /^track\/([A-Za-z0-9]{10,40})$/.exec(tipoId || ""); if (!m) return null;
  const url = "https://open.spotify.com/track/" + m[1];
  try {
    const r = await fetch(url, { headers: { "User-Agent": "facebookexternalhit/1.1", "Accept-Language": "pt-BR,pt;q=0.9" } });
    const h = await r.text();
    const tit = desfazer((h.match(/<meta property="og:title" content="([^"]*)"/) || [])[1]);
    const desc = desfazer((h.match(/<meta property="og:description" content="([^"]*)"/) || [])[1]);
    const artista = desc.split("·")[0].trim();
    if (tit) return { musica: tit, artista };
    const t2 = desfazer((h.match(/<title>([^<]*)<\/title>/) || [])[1]);
    const m2 = /^(.*?) - .*? by (.*?) \| Spotify$/.exec(t2); if (m2) return { musica: m2[1], artista: m2[2] };
  } catch (e) {}
  try {
    const j = await (await fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(url))).json();
    if (j && j.title) return { musica: desfazer(j.title), artista: "" };
  } catch (e) {}
  return null;
}
// 06/12: quando o limite diário da chave do YouTube acaba (429/403), busca direto na página de resultados do YouTube, sem chave.
// Antes, a carta com música do Spotify ficava no Spotify, que sem login toca só 30 s do meio da música.
// 31/12: o vídeo deixa tocar fora do YouTube? (só diz "não" quando o YouTube responde isso; na dúvida, deixa passar)
export async function tocaFora(id) {
  try {
    const r = await prazo(fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id)), 2500);
    return !(r && [400, 401, 403, 404].includes(r.status));
  } catch (e) { return true; }
}
export async function buscaSemChave(q, n = 5) {
  let v = await paginaYouTube(q, n + 3); if (!v.length) v = await paginaYouTube(q, n + 3); // às vezes vem vazia: tenta mais uma vez
  const ok = await Promise.all(v.map(x => tocaFora(x.y)));
  return v.filter((_, i) => ok[i]).slice(0, n);
}
async function paginaYouTube(q, n) {
  try {
    const r = await prazo(fetch("https://www.youtube.com/results?hl=pt&gl=BR&search_query=" + encodeURIComponent(q), {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", "Accept-Language": "pt-BR,pt;q=0.9" },
    }), 7000);
    if (!r || !r.ok) return [];
    const h = await r.text(), out = [];
    const re = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[\s\S]{0,2500}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
    let m;
    while ((m = re.exec(h)) && out.length < n) {
      if (out.some(o => o.y === m[1])) continue;
      let t = m[2]; try { t = JSON.parse('"' + t + '"'); } catch (e) {}
      out.push({ y: m[1], t: desfazer(t), c: "", img: "https://i.ytimg.com/vi/" + m[1] + "/default.jpg" });
    }
    return out;
  } catch (e) { console.error("YouTube sem chave", e.message); return []; }
}
export async function buscarYouTube(q) {
  const u = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=5&regionCode=BR&q=" + encodeURIComponent(q) + "&key=" + encodeURIComponent(YT_CHAVE);
  const r = await fetch(u, { headers: { Referer: "https://carta-com-proposito.netlify.app/" } });
  if (!r.ok) { console.error("YouTube busca", r.status); const v = await buscaSemChave(q, 1); return v[0] || null; }
  const j = await r.json();
  const it = (j.items || []).find(x => x.id && x.id.videoId); if (!it) return null;
  return { y: it.id.videoId, t: desfazer(it.snippet.title), c: desfazer(it.snippet.channelTitle) };
}
// várias sugestões para a busca pelo nome da música. Se o limite diário do YouTube acabou, avisa com { limite: true }
export async function sugestoesYouTube(q, n = 6) {
  const u = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&regionCode=BR&relevanceLanguage=pt&maxResults=" + n + "&q=" + encodeURIComponent(q) + "&key=" + encodeURIComponent(YT_CHAVE);
  const r = await fetch(u, { headers: { Referer: "https://carta-com-proposito.netlify.app/" } });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const motivo = (((j.error || {}).errors || [])[0] || {}).reason || "";
    console.error("YouTube sugestões", r.status, motivo);
    if (r.status === 403 || r.status === 429) { const v = await buscaSemChave(q, n); if (v.length) return v; throw Object.assign(new Error("limite"), { limite: true }); }
    throw new Error("youtube " + r.status);
  }
  const j = await r.json();
  return (j.items || []).filter(x => x.id && x.id.videoId).map(x => ({
    y: x.id.videoId, t: desfazer(x.snippet.title), c: desfazer(x.snippet.channelTitle),
    img: (((x.snippet.thumbnails || {}).default || {}).url || "").replace(/^http:/, "https:"),
  }));
}
// nome do vídeo do YouTube (para mostrar a música na carta), sem precisar da chave da API
export async function tituloYouTube(id) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return "";
  try {
    const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id));
    if (!r.ok) return "";
    const j = await r.json(); return desfazer(j.title || "").slice(0, 120);
  } catch (e) { return ""; }
}
export async function spotifyParaYouTube(tipoId) {
  const n = await nomeSpotify(tipoId); if (!n || !n.musica) return null;
  const achou = await buscarYouTube((n.musica + " " + (n.artista || "")).trim());
  return achou ? { ...achou, musica: n.musica, artista: n.artista } : null;
}
