// Página /meuacesso: a pessoa digita o e-mail da compra e vê as cartas pagas (link, QR code e edição por 7 dias)
// 21/12: ou digita o número do comprovante (Pix "mpqrinter…" ou operação do cartão): o pagamento é conferido no Mercado Pago
// e, se for desta loja e estiver aprovado, a carta dele aparece (sem precisar de e-mail)
import { comBrindes, mp, loja, acessos, resposta, chaveEmail, sha, confirmarPagamento, expirou, temRecurso, cartaEntregue, dadosNavegador, diasDe, DIAS_PARA_EDITAR, editarAteDe, temPrazo, inicioPrazo } from "../lib/comum.mjs";

// cartas pagas sem e-mail que o dono ligou ao e-mail da cliente (só o hash do e-mail, sem dado pessoal no código)
const ACESSO_MANUAL = {
  "dbc02f6b9c170c6546f5ba42aa41077fa4efdcbf2d88aa7e0a0fc97f21cbcf70": ["OQPebwkYwWL5"], // 06/12: carta do Mauricio
  "230f2f2e0e0220af6c920493e842cb792845569d6e42048027542e5720853864": ["rGOMt7IEGREs"], // 07/12: carta do Valentim
  "907938eac1c49673cf7bf6e26a7969b4ba9e914f4995b67cd3aa8f10c7e963b6": ["mp:193795747810"], // 08/12: Pix de 26,98 de 06/12 22h30 (Brasília); o id da carta vem do pagamento no Mercado Pago
  "07c060dc266458b31720f28d72818985db277845cd45df87b3ec3ff8ac51e2d8": ["SNAtDuvZMgO7"], // 08/12: carta da Andreza (comprada sem e-mail)
  "2bb6f5b947753d95d615aa7d231458909a4d2649e5fa83e33f526833bccbdc3b": ["4gq_foNGestW"], // 08/12: cartão de crédito de 26,98 (13h28 Brasília)
  "cf71162f0b36f69707164c957989b1017c8f5d46f5364ad0c304e66e9664e185": ["OsBBJxoQjiQQ"], // 09/12: carta da Ingrid (Pix de 32,97, 2h09 Brasília)
  "b3cdf8d97aeb87844d6a767c12ff7c3fe9872917559355a5eddabf56bd2824b7": ["xo7cMmxrUcJ7"], // 10/12: carta da Tainá (Pix de 27,98, 10h49 Brasília)
  "d86147589e8ae2ba74cd59ea89691d747bb87cfb971c116bdbf8fb4d09dfd619": ["vsti5yTUcOzs"], // 10/12: carta da Flor (Pix de 31,97, 11h54 Brasília)
  "c932eb18b13574643e244618eb6e6c96d84b8418361ec48e56c00694ed386838": ["PoByxmSHPT7g"], // 12/12: carta da Julia
  "2c17af2c012cf07d238b82bd0f454f3985a4d752adabf0b8716c90802983f414": ["t-3GKVs1GpXG"], // 12/12: carta da Ana Ramos (cartão de 33,97, 18h02 Brasília)
  "f517adfdf8915338bf8bd9738da2d19b3075b74f57750d922336ecb2c00bc9b5": ["mp:194959804264"], // 12/12: cartão de 27,98 (18h58 Brasília); o id da carta vem do pagamento no Mercado Pago
  "410d180616e55209dbaf17f2e4db94099bda2fa18132ea261c3d5103eb2e2db9": ["la2XmAEJr-4L"], // 14/12: carta da Maddalena (Pix de 30,98, 10h50 Brasília)
  "af2ca18622e72d8012fb33916f2c2bdeb444d998719e3e6499f902ce217fc68c": ["rw2OJDL9nANG"], // 16/12: carta do Mateus (cartão de 23,99, 21h50 Brasília)
  "ec3239c1e915dbc1d9d3bcbd9fe79fa62ed6b01fb17364868b65873ea2cd1515": ["MjZOkpx05Yhw"], // 19/12: cartão de 28,98 (0h19 Brasília, operação 195065771783)
  "8e44bee47aa640e4ed5312bff6dc2fc5e5f69b4f56fb62f264e44e05cf261cfc": ["qVQRWRmHmx2D"], // 19/12: Pix de 28,98 (16h21 Brasília, operação 195179598301)
  "6df15d5dbf0d75338088edf8f0dd52d80af2ce382cecb1345d0277c4192d7e60": ["mp:195388933381"], // 20/12: cartão de 32,97 (20h11 Brasília); o id da carta vem do pagamento no Mercado Pago
  "1c7d39b90a8001b50af1925f0eb105e46b8e2d0542fd7716b6241de723f231aa": ["nSKWyAxqo3hK"], // 22/12: Pix de 28,98 (00h40 Brasília)
  "f06580ebe3d5b9c5935e9f2a32576abfff84df8a9b0215f2b4df882119264387": ["afOzfzNbag9y"], // 23/12: carta do Jadiel (Pix de 35,96, 20/12 11h31 Brasília)
  "ba6d819569e8bea1729a2dedbdfe60782112c64b4cecb29501bf94fc60f4e60a": ["vga9m2DHUPJJ"], // 24/12: carta Premium do Guilherme (Pix de 29,97, 24/12 04h26 Brasília)
  "fef7839726d84be4c6488057b9141ef8b3bc8008e9a53ba56675220f688c12ba": ["928YEgLB7byK"], // 25/12: Pix de 28,98 (12h06 do dono)
  "09b57801ac5b07044477cbd5ad6cee8200e018bc53174be642634585b5787e67": ["mp:197446152518"], // 26/12: Pix de 30,98 (25/12 14h24 Brasília); o id da carta vem do pagamento no Mercado Pago,
  "2264a7dc5138d85eee081a08b52e0c2a0aebe6011556fcceb10b256a8f369b81": ["1z8M6BVftj99"], // 27/12: carta da Juliane (Pix de 28,98, 21h00 Brasília de 26/12)
  "ccf447eb60167120dd6705ac8f5d2857624c9e7fb401c9aac7fab3cbb3dfd63e": ["BUORQsTQeGLU"], // 30/12: Pix de 32,97 (10h08 Brasília)
  "3a3c52c0d886639919fe4822428e67ad4e06defb27804a171876935c963dd6e8": ["OOWaYI2TF9JB"], // 30/12: Pix de 28,97 (21h20 Brasília)
  "9b33708eb5ec37982e0566c0cf6af334007a40a879c6034b6d4a898e83121057": ["9Yq242_ipwAu"], // 30/12: Pix de 29,98 (23h30 Brasília)
  "48ab40e27d3dc0be1c56195feb2018768e26b29820ec3bc27d32811ee3551845": ["aoFLsnO0ncoT"] // 31/12: Pix de 29,98 (09h28 Brasília)
};
const LIMITE_POR_HORA = 40; // consultas por aparelho (IP) por hora

export default async (req) => {
  if (req.method !== "POST") return resposta({ erro: "metodo" }, 405);
  let b; try { b = await req.json(); } catch { return resposta({ erro: "dados" }, 400); }
  const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
  const comps = [...new Set((Array.isArray(b.comprovantes) ? b.comprovantes : []).slice(0, 8).map(numeroComprovante).filter(Boolean))];
  const temEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!temEmail && !comps.length) return resposta({ erro: b.comprovantes ? "comprovante" : "email" }, 400);
  if (!(await dentroDoLimite(req))) return resposta({ erro: "limite" }, 429);
  if (temEmail) await indexarAntigas();

  const ind = (temEmail && (await acessos().get(chaveEmail(email), { type: "json" }).catch(() => null))) || { ids: [] };
  const manuais = [], achados = {};
  for (const n of comps) { /* comprovante: só vale pagamento aprovado desta conta do Mercado Pago */
    try { const p = await mp("/v1/payments/" + n); const ref = String(p.external_reference || "").replace(/[._](voz|renova)$/, "");
      if (p.status === "approved" && /^[A-Za-z0-9_-]{6,20}$/.test(ref)) { manuais.push(ref); achados[n] = ref; } } catch {}
  }
  for (const m of temEmail ? ACESSO_MANUAL[sha(email)] || [] : []) {
    if (!m.startsWith("mp:")) { manuais.push(m); continue; }
    /* "mp:<pagamento>": acha a carta pela referência do pagamento no Mercado Pago */
    try { const p = await mp("/v1/payments/" + m.slice(3)); const ref = String(p.external_reference || "").replace(/[._](voz|renova)$/, ""); if (/^[A-Za-z0-9_-]{6,20}$/.test(ref)) manuais.push(ref); } catch {}
  }
  ind.ids = [...new Set([...(ind.ids || []), ...manuais])];
  const regs = await Promise.all(ind.ids.slice(-60).map(id => loja().get("c/" + id, { type: "json" }).then(r => [id, comBrindes(id, r)]).catch(() => [id, null])));
  const cartas = [];
  for (const [id, reg] of regs) {
    if (!reg || (!manuais.includes(id) && String(reg.email || "").trim().toLowerCase() !== email)) continue;
    // pedido recente que ainda não aparece como pago: confere no Mercado Pago (o webhook pode ter atrasado)
    if (!reg.pago && (Date.now() - (reg.criado || 0) < 864e5 || Object.values(achados).includes(id))) { try { await confirmarPagamento(id, reg); } catch {} }
    if (!reg.pago) continue;
    const pagoEm = reg.pagoEm || reg.criado || 0;
    cartas.push({
      id, chave: reg.chave, plano: reg.plano || null, extras: Array.isArray(reg.extras) ? (reg.plano === "padrao" ? reg.extras : reg.extras.filter(k => k === "audio" || k === "vit" || k === "chave" || k === "baloes" || (reg.plano === "natal" && k === "album"))) : [], pagoEm,
      expira: temPrazo(reg) && !temRecurso(reg, "vit") ? inicioPrazo(reg) + diasDe(reg) * 864e5 : null, expirada: expirou(reg),
      editarAte: editarAteDe(id, pagoEm), emailOk: !!reg.emailOk,
      carta: cartaEntregue(reg),
    });
  }
  cartas.sort((a, b) => b.pagoEm - a.pagoEm);
  if (comps.length) console.log("acesso-comprovante", comps.length, "achou=" + Object.keys(achados).length);
  return resposta({ cartas, comprovantes: achados });
};

// "mpqrinter196561784550", "Operação nº 195065771783" ou só os números: fica o número do pagamento
function numeroComprovante(v) {
  const m = String(v || "").replace(/[\s.]/g, "").match(/\d{9,14}/);
  return m ? m[0] : "";
}

// para ninguém ficar testando e-mails sem parar
async function dentroDoLimite(req) {
  try {
    const hora = Math.floor(Date.now() / 36e5), k = "lim/" + sha(dadosNavegador(req).ip || "sem-ip").slice(0, 24);
    const l = await acessos().get(k, { type: "json" });
    const n = l && l.h === hora ? l.n + 1 : 1;
    if (n > LIMITE_POR_HORA) return false;
    await acessos().setJSON(k, { h: hora, n });
  } catch {}
  return true;
}

// uma vez só: liga ao e-mail as cartas compradas antes desta página existir
async function indexarAntigas() {
  const st = acessos();
  if (await st.get("pronto").catch(() => null)) return;
  const { blobs } = await loja().list({ prefix: "c/" });
  const mapa = {};
  for (let i = 0; i < blobs.length; i += 25) {
    const lote = await Promise.all(blobs.slice(i, i + 25).map(x => loja().get(x.key, { type: "json" }).then(r => [x.key.slice(2), r]).catch(() => [x.key.slice(2), null])));
    for (const [id, reg] of lote) if (reg && reg.email) (mapa[chaveEmail(reg.email)] = mapa[chaveEmail(reg.email)] || []).push(id);
  }
  for (const [k, ids] of Object.entries(mapa)) {
    const atual = (await st.get(k, { type: "json" }).catch(() => null)) || { ids: [] };
    await st.setJSON(k, { ids: [...new Set([...ids, ...atual.ids])] });
  }
  await st.set("pronto", String(Date.now()));
}

export const config = { path: "/api/acesso" };
