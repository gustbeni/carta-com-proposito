// O site pergunta aqui, a cada poucos segundos, se o pagamento já caiu
import { loja, resposta, idValido, confirmarPagamento, cartaoRecusado, verPendentesZap } from "../lib/comum.mjs";

export default async (req, context) => {
  const verZap = verPendentesZap().catch(() => {});
  if (context && context.waitUntil) context.waitUntil(verZap);
  const id = new URL(req.url).searchParams.get("id");
  if (!idValido(id)) return resposta({ erro: "id" }, 400);
  const reg = await loja().get("c/" + id, { type: "json" });
  if (!reg) return resposta({ erro: "nao-encontrada" }, 404);
  try {
    const fundo = context && context.waitUntil ? pr => context.waitUntil(Promise.resolve(pr).catch(e => console.error("depois do pago", e && e.message))) : undefined;
    const pago = await confirmarPagamento(id, reg, { fundo });
    // pedido de cartão (sem Pix) que o Mercado Pago recusou: o site oferece pagar pelo Pix
    const recusado = !pago && !reg.mpOrder && !reg.pbOrder ? await cartaoRecusado(id).catch(() => false) : false;
    return resposta({ pago, recusado: recusado || undefined, email: pago && reg.emailOk ? "enviado" : undefined });
  }
  catch { return resposta({ pago: false }); }
};
export const config = { path: "/api/status" };
