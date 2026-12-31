// 31/12: cartão de presente desenhado no servidor, para quando o celular não consegue desenhar (saía todo preto por falta de memória).
// Só carta paga e no ar; mostra só o nome de quem recebe, igual ao cartão do site. ?m=1 devolve a cópia menor (JPEG).
import { comBrindes, loja, resposta, idValido, confirmarPagamento, expirou, temRecurso } from "../lib/comum.mjs";
import { cartaoPNG } from "../lib/cartao.mjs";

export default async (req) => {
  const u = new URL(req.url), id = u.searchParams.get("id"), mini = u.searchParams.get("m") === "1";
  if (!idValido(id)) return resposta({ erro: "id" }, 404);
  const reg = comBrindes(id, await loja().get("c/" + id, { type: "json" }));
  if (!reg) return resposta({ erro: "nao-encontrada" }, 404);
  let pago = reg.pago;
  if (!pago) { try { pago = await confirmarPagamento(id, reg); } catch {} }
  if (!pago || expirou(reg)) return resposta({ erro: "fora-do-ar" }, 404);
  const c = reg.carta || {}, site = process.env.URL || "https://cartacomproposito.com.br";
  try {
    const img = cartaoPNG({ link: site + "/c/" + id, para: c.p, tema: c.th, natal: reg.plano === "natal" || temRecurso(reg, "est"), ano: reg.plano === "ano" || temRecurso(reg, "esa"), mini });
    console.log("cartao-servidor", id, mini ? "menor" : "inteiro");
    return new Response(img, { headers: { "Content-Type": mini ? "image/jpeg" : "image/png", "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch (e) { console.error("cartao-servidor falhou", e.message); return resposta({ erro: "cartao" }, 500); }
};
export const config = { path: "/api/cartao" };
