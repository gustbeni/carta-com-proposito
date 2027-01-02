// "Tornar ela para sempre": quem abre uma carta Padrão que passou do prazo pode pagar R$ 9,97 no Pix
// e a carta volta a abrir, agora para sempre. POST cria o Pix; GET pergunta se já caiu.
import { cartaEntregue, DESCRICAO, loja, resposta, idValido, mp, temRecurso, PRECO_RENOVA, refRenova, confirmarRenovacao, temPrazo, podeEsaRenova, precoEsaRenova } from "../lib/comum.mjs";

// 29/12 (pedido do dono): prévia da própria carta com a Estética Ano Novo, antes de renovar. Vai sem a voz, sem a oração
// escrita, sem a música escolhida e só com o começo da mensagem: o resto volta quando ela é renovada.
function cartaPrevia(reg) {
  const c = { ...(reg.carta || {}) }, m = String(c.m || "").trim();
  if (m.length > 90) { const corte = m.slice(0, Math.min(110, Math.floor(m.length * .6))); c.m = (corte.includes(" ") ? corte.slice(0, corte.lastIndexOf(" ")) : corte).replace(/[\s.,;:!?…]+$/, "") + "…\n\n(o resto da mensagem volta quando a carta for renovada)"; }
  for (const k of ["ab", "au", "sa", "ml", "mt", "ora"]) delete c[k];
  c.mu = 1; c.sv = 1; // 01/01: sem nada escrito de virada de ano
  return cartaEntregue({ ...reg, extras: [...new Set([...(reg.extras || []), "esa"])] }, c);
}

export default async (req) => {
  const u = new URL(req.url);
  let id = u.searchParams.get("id"), querEsa = false;
  if (req.method === "POST") { const b = await req.json().catch(() => ({})); id = b.id || id; querEsa = b.esa === true; }
  if (!idValido(id)) return resposta({ erro: "id" }, 400);
  const reg = await loja().get("c/" + id, { type: "json" });
  if (!reg || !reg.pago || !temPrazo(reg)) return resposta({ erro: "nao-pode" }, 404);
  if (req.method === "GET" && u.searchParams.get("opcoes")) return resposta({ esa: podeEsaRenova(reg) ? precoEsaRenova(reg) : 0 }); // 28/12: oferecer a Estética Ano Novo junto
  if (req.method === "GET" && u.searchParams.get("previa")) return podeEsaRenova(reg) ? resposta({ carta: cartaPrevia(reg) }) : resposta({ erro: "nao-pode" }, 404);
  if (req.method !== "POST") {
    try { return resposta({ pago: await confirmarRenovacao(id, reg) }); } catch { return resposta({ pago: false }); }
  }
  if (temRecurso(reg, "vit")) return resposta({ pago: true });
  const comEsa = querEsa && podeEsaRenova(reg), total = Math.round((PRECO_RENOVA + (comEsa ? precoEsaRenova(reg) : 0)) * 100) / 100, valor = total.toFixed(2);
  const email = reg.email || "cliente." + id.toLowerCase().replace(/[^a-z0-9]/g, "") + "@cartacomproposito.com.br";
  try {
    const pedir = min => mp("/v1/orders", {
      metodo: "POST", idem: refRenova(id) + "." + Date.now() + "." + min,
      corpo: {
        type: "online", processing_mode: "automatic", total_amount: valor, external_reference: refRenova(id),
        description: DESCRICAO + " para sempre" + (comEsa ? " com Estética Celebração" : ""), payer: { email },
        transactions: { payments: [{ amount: valor, payment_method: { id: "pix", type: "bank_transfer" }, expiration_time: "PT" + min + "M" }] },
      },
    });
    let minutos = 7, o; // 7 minutos (desde 28/11); se o Mercado Pago não aceitar, 15
    try { o = await pedir(7); } catch (e) { console.error("renovar 7min", e.message); minutos = 15; o = await pedir(15); }
    const pm = (((o.transactions || {}).payments || [])[0] || {}).payment_method || {};
    if (!pm.qr_code) return resposta({ erro: "pix_recusado" }, 402);
    reg.renova = { order: o.id, criado: Date.now(), valor: total, esa: comEsa };
    await loja().setJSON("c/" + id, reg);
    return resposta({ pix: { qr: pm.qr_code_base64, copia: pm.qr_code, min: minutos }, valor: total, esa: comEsa });
  } catch (e) {
    console.error("renovar", e.message);
    return resposta({ erro: "pagamento" }, 502);
  }
};
export const config = { path: "/api/renovar" };
