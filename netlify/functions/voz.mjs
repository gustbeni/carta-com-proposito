// Mensagem em áudio depois de pagar a carta (06/12): quem comprou grava a voz e paga R$ 3,99 (era 4,99 até 07/12) num Pix separado.
// POST { id, chave, au, sa } cria o Pix (a voz fica guardada esperando); GET ?id= pergunta se já caiu.
import { precoExtra, DESCRICAO, loja, resposta, idValido, mp, temRecurso, EXTRAS, refVoz, audioValido, confirmarVoz } from "../lib/comum.mjs";

export default async (req) => {
  const u = new URL(req.url);
  let id = u.searchParams.get("id"), b = {};
  if (req.method === "POST") { b = await req.json().catch(() => ({})); id = b.id || id; }
  if (!idValido(id)) return resposta({ erro: "id" }, 400);
  const reg = await loja().get("c/" + id, { type: "json" });
  if (!reg || !reg.pago) return resposta({ erro: "nao-pode" }, 404);
  if (req.method !== "POST") {
    try { return resposta({ pago: await confirmarVoz(id, reg) }); } catch { return resposta({ pago: false }); }
  }
  if (typeof b.chave !== "string" || b.chave !== reg.chave) return resposta({ erro: "chave" }, 403);
  if (!audioValido(b.au)) return resposta({ erro: "audio" }, 400);
  // já comprou a voz: só troca o áudio, sem cobrar de novo
  if (temRecurso(reg, "audio")) {
    reg.carta = { ...(reg.carta || {}), au: b.au }; if (b.sa) reg.carta.sa = 1; else delete reg.carta.sa;
    reg.editado = Date.now(); await loja().setJSON("c/" + id, reg);
    return resposta({ pago: true });
  }
  const valor = precoExtra("audio", reg.plano).toFixed(2); // 09/12: 2,99 na Premium
  const email = reg.email || "cliente." + id.toLowerCase().replace(/[^a-z0-9]/g, "") + "@cartacomproposito.com.br";
  try {
    const pedir = min => mp("/v1/orders", {
      metodo: "POST", idem: refVoz(id) + "." + Date.now() + "." + min,
      corpo: {
        type: "online", processing_mode: "automatic", total_amount: valor, external_reference: refVoz(id),
        description: DESCRICAO + " - mensagem em áudio", payer: { email },
        transactions: { payments: [{ amount: valor, payment_method: { id: "pix", type: "bank_transfer" }, expiration_time: "PT" + min + "M" }] },
      },
    });
    let minutos = 10, o; // 13/12: 10 min (era 7)
    try { o = await pedir(10); } catch (e) { console.error("voz 10min", e.message); minutos = 15; o = await pedir(15); }
    const pm = (((o.transactions || {}).payments || [])[0] || {}).payment_method || {};
    if (!pm.qr_code) return resposta({ erro: "pix_recusado" }, 402);
    reg.vozPendente = { au: b.au, sa: !!b.sa, criado: Date.now() };
    reg.voz = { order: o.id, criado: Date.now() };
    await loja().setJSON("c/" + id, reg);
    return resposta({ pix: { qr: pm.qr_code_base64, copia: pm.qr_code, min: minutos } });
  } catch (e) {
    console.error("voz", e.message);
    return resposta({ erro: "pagamento" }, 502);
  }
};
export const config = { path: "/api/voz" };
