// O Mercado Pago avisa aqui quando um pagamento muda (libera a carta mesmo se a pessoa fechou o site)
import { loja, resposta, idValido, mp, confirmarPagamento, confirmarRenovacao, confirmarVoz } from "../lib/comum.mjs";

export default async (req) => {
  try {
    const u = new URL(req.url);
    let pid = u.searchParams.get("data.id") || u.searchParams.get("id");
    if (req.method === "POST") { const b = await req.json().catch(() => ({})); pid = (b.data && b.data.id) || pid; }
    pid = String(pid || "");
    let id = null;
    // confere direto no Mercado Pago, não confia no conteúdo do aviso
    if (/^ORD[A-Z0-9]+$/i.test(pid)) {
      const o = await mp("/v1/orders/" + pid); id = o.external_reference;
      // 13/12: registra o que mudou no pedido (sem dados do comprador), para entender Pix cancelado antes do prazo
      const pg = ((o.transactions || {}).payments || [])[0] || {};
      console.log("ordem", id, "status=" + o.status, "detalhe=" + (o.status_detail || "-"), "pix=" + (pg.status || "-") + "/" + (pg.status_detail || "-"), "criado=" + (o.created_date || "-"), "mudou=" + (o.last_updated_date || "-"));
    }
    else if (/^\d+$/.test(pid)) id = (await mp("/v1/payments/" + pid)).external_reference;
    else return resposta({ ok: true });
    // Pix separados: "<id>_renova" ("Tornar ela para sempre") e "<id>_voz" (mensagem em áudio depois de pagar, 06/12).
    // Só vale se existir a carta-base e ela tiver esse pedido; senão segue como carta normal.
    const sep = typeof id === "string" && id.match(/^(.+)[._](renova|voz)$/);
    const regSep = sep && idValido(sep[1]) ? await loja().get("c/" + sep[1], { type: "json" }) : null;
    if (regSep && sep[2] === "renova") await confirmarRenovacao(sep[1], regSep);
    else if (regSep && sep[2] === "voz") await confirmarVoz(sep[1], regSep);
    else if (idValido(id)) { const reg = await loja().get("c/" + id, { type: "json" }); if (reg) await confirmarPagamento(id, reg); }
  } catch (e) { console.error(e); }
  return resposta({ ok: true });
};
export const config = { path: "/api/aviso" };
