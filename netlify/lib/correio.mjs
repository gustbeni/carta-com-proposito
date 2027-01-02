// E-mail para quem comprou, com o link e o QR code da carta.
// Sai de uma conta do Gmail com "senha de app": variáveis EMAIL_USUARIO e EMAIL_SENHA_APP no Netlify.
import nodemailer from "nodemailer";
import QRCode from "qrcode";

export const emailLigado = () => !!(process.env.EMAIL_USUARIO && process.env.EMAIL_SENHA_APP);

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function textoEmail(link, para, plano, dias = 15) {
  const prazo = dias === 30 ? "1 mês" : dias === 90 ? "3 meses" : dias + " dias";
  const nome = String(para || "").trim() || "quem você ama";
  const assunto = `Sua carta para ${nome} está pronta 💌`;
  const acesso = String(link).replace(/\/c\/[^/]*$/, "") + "/meuacesso";
  const texto = [
    `Sua carta para ${nome} está pronta!`,
    "",
    `Envie este link para ${nome}:`,
    link,
    "",
    "O QR code da carta vai junto, como imagem. Você pode imprimir e entregar com um presente: é só apontar a câmera do celular.",
    "",
    plano === "padrao" ? "A carta Padrão fica no ar por " + prazo + " depois do pagamento." : plano === "premium" ? "Sua carta Premium é vitalícia: o link funciona para sempre." : plano === "vitalicia" ? "Sua carta é vitalícia: o link funciona para sempre." : "",
    "Guarde este e-mail. Você pode mudar a carta por 7 dias depois do pagamento.",
    "",
    `Para ver todas as suas cartas (link, QR code e edição), entre em ${acesso} com este e-mail.`,
    "",
    "Com carinho,",
    "Carta com Propósito",
  ].join("\n");
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:0;background:#F6EFE6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6EFE6;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#3A1331;border-radius:20px;overflow:hidden;font-family:Georgia,'Times New Roman',serif">
  <tr><td style="padding:34px 28px 10px;text-align:center">
    <p style="margin:0;font:600 11px/1.4 Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#ECC16B">Carta com Propósito</p>
    <h1 style="margin:14px 0 0;font:italic 600 30px/1.2 Georgia,serif;color:#F7D995">Sua carta para ${esc(nome)} está pronta</h1>
  </td></tr>
  <tr><td style="padding:14px 28px 6px;text-align:center;font:400 16px/1.55 Arial,sans-serif;color:#F2DCCB">
    Agora é só entregar. Envie este link para ${esc(nome)}:
  </td></tr>
  <tr><td style="padding:12px 28px;text-align:center">
    <a href="${esc(link)}" style="display:inline-block;padding:15px 30px;border-radius:999px;background:#ECC16B;color:#3A0B2B;font:700 16px/1 Arial,sans-serif;text-decoration:none">Abrir a carta</a>
    <p style="margin:14px 0 0;font:400 13px/1.4 Arial,sans-serif;word-break:break-all"><a href="${esc(link)}" style="color:#F7D995">${esc(link)}</a></p>
  </td></tr>
  <tr><td style="padding:18px 28px 8px;text-align:center">
    <div style="display:inline-block;padding:12px;background:#FFFFFF;border-radius:14px"><img src="cid:qrcarta" width="200" height="200" alt="QR code da carta" style="display:block;width:200px;height:200px"></div>
    <p style="margin:12px 0 0;font:400 14px/1.5 Arial,sans-serif;color:#E5CBBE">Este é o QR code da carta. Imprima e entregue junto com um presente: é só apontar a câmera do celular.</p>
  </td></tr>
  <tr><td style="padding:18px 28px 30px;text-align:center;font:400 13px/1.55 Arial,sans-serif;color:#B8919F">
    ${plano === "padrao" ? "A carta Padrão fica no ar por " + prazo + " depois do pagamento.<br>" : plano === "premium" ? "Sua carta Premium é vitalícia: o link funciona para sempre.<br>" : plano === "vitalicia" ? "Sua carta é vitalícia: o link funciona para sempre.<br>" : ""}Guarde este e-mail. Você pode mudar a carta por 7 dias depois do pagamento.<br><br>Para ver todas as suas cartas (link, QR code e edição), entre em <a href="${esc(acesso)}" style="color:#F7D995">Meu acesso</a> com este e-mail.
  </td></tr>
  <tr><td style="padding:0 28px 26px;text-align:center;font:600 11px/1.4 Arial,sans-serif;letter-spacing:2px;color:#ECC16B">&#128274; CARTACOMPROPOSITO.COM.BR</td></tr>
</table>
</td></tr></table></body></html>`;
  return { assunto, texto, html };
}

// "transporte" só é passado nos testes; no site o e-mail sai pelo Gmail
export async function enviarCartaPorEmail({ link, emailDestino, para, plano, dias, transporte }) {
  const t = transporte || nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USUARIO, pass: String(process.env.EMAIL_SENHA_APP || "").replace(/\s+/g, "") },
  });
  const qr = await QRCode.toBuffer(link, { width: 480, margin: 2, errorCorrectionLevel: "M", color: { dark: "#221A17", light: "#FFFFFF" } });
  const { assunto, texto, html } = textoEmail(link, para, plano, dias);
  return t.sendMail({
    from: { name: "Carta com Propósito", address: process.env.EMAIL_USUARIO || "carta@exemplo.com" },
    to: emailDestino,
    subject: assunto,
    text: texto,
    html,
    attachments: [{ filename: "qrcode-da-carta.png", content: qr, contentType: "image/png", cid: "qrcarta" }],
  });
}

// Lembrete (uma vez só) para quem gerou o Pix e não pagou: a carta continua salva no aparelho de quem montou.
export function textoLembrete(site, para) {
  const nome = String(para || "").trim();
  const assunto = "Sua carta está quase pronta 💌";
  const texto = [
    "Olá! Tudo bem?",
    "",
    `Vimos que você montou uma carta${nome ? " para " + nome : ""} no nosso site, mas o Pix não foi concluído.`,
    "",
    "Se quiser finalizar, é só abrir o site no mesmo celular em que você montou a carta: ela continua salva lá. Como o Pix anterior venceu, toque em pagar de novo e um código novo é gerado na hora.",
    "",
    site,
    "",
    "Assim que o pagamento cair, a carta é liberada na hora, com o link e o QR code para enviar.",
    "",
    "Se teve alguma dificuldade no pagamento, é só responder este e-mail.",
    "",
    "Com carinho,",
    "Carta com Propósito",
  ].join("\n");
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:0;background:#F6EFE6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6EFE6;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#3A1331;border-radius:20px;overflow:hidden;font-family:Georgia,'Times New Roman',serif">
  <tr><td style="padding:34px 28px 10px;text-align:center">
    <p style="margin:0;font:600 11px/1.4 Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#ECC16B">Carta com Propósito</p>
    <h1 style="margin:14px 0 0;font:italic 600 28px/1.2 Georgia,serif;color:#F7D995">Sua carta${nome ? " para " + esc(nome) : ""} está quase pronta</h1>
  </td></tr>
  <tr><td style="padding:14px 28px 6px;text-align:center;font:400 16px/1.55 Arial,sans-serif;color:#F2DCCB">
    O Pix não foi concluído, mas a sua carta continua salva no celular em que você montou. Abra o site nesse mesmo celular e toque em pagar de novo: um código novo é gerado na hora.
  </td></tr>
  <tr><td style="padding:16px 28px;text-align:center">
    <a href="${esc(site)}" style="display:inline-block;padding:15px 30px;border-radius:999px;background:#ECC16B;color:#3A0B2B;font:700 16px/1 Arial,sans-serif;text-decoration:none">Finalizar a minha carta</a>
  </td></tr>
  <tr><td style="padding:10px 28px 30px;text-align:center;font:400 13px/1.55 Arial,sans-serif;color:#B8919F">
    Assim que o pagamento cair, a carta é liberada na hora, com o link e o QR code para enviar.<br>Se teve alguma dificuldade, é só responder este e-mail.
  </td></tr>
</table>
</td></tr></table></body></html>`;
  return { assunto, texto, html };
}
export async function enviarLembrete({ site, emailDestino, para, transporte }) {
  const t = transporte || nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USUARIO, pass: String(process.env.EMAIL_SENHA_APP || "").replace(/\s+/g, "") },
  });
  const { assunto, texto, html } = textoLembrete(site, para);
  return t.sendMail({ from: { name: "Carta com Propósito", address: process.env.EMAIL_USUARIO || "carta@exemplo.com" }, to: emailDestino, subject: assunto, text: texto, html });
}

// 22/12 (pedido do dono): a cada carta paga, um e-mail para o próprio dono (a conta EMAIL_USUARIO) com o link, o QR code
// e a mensagem pronta para mandar. Só o nome de quem recebe; nada de quem comprou.
export async function enviarParaDono({ link, para, valor, plano, cartao, transporte }) {
  const t = transporte || nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USUARIO, pass: String(process.env.EMAIL_SENHA_APP || "").replace(/\s+/g, "") },
  });
  const nome = String(para || "").trim();
  const qr = await QRCode.toBuffer(link, { width: 480, margin: 2, errorCorrectionLevel: "M", color: { dark: "#221A17", light: "#FFFFFF" } });
  const pl = plano === "premium" ? "Premium" : plano === "natal" ? "Natalina" : plano === "ano" ? "de Celebração" : "Padrão";
  const vl = Number(valor || 0).toFixed(2).replace(".", ",");
  const msg = `${nome || "[ NOME]"}, preparei um presente especial pra você ❤️💌`;
  const assunto = `💌 Carta paga · ${pl} R$ ${vl}${nome ? " · para " + nome : ""}`;
  const texto = [`Carta ${pl} paga: R$ ${vl}`, nome ? "Para: " + nome : "", "", "Mensagem pronta:", msg, "", link, "", cartao ? "O cartão de presente com o QR code vai junto, como imagem." : "O QR code vai junto, como imagem."].filter((x, i) => x !== "" || i > 1).join("\n");
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:20px 12px;background:#F6EFE6;font-family:Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;background:#3A1331;border-radius:18px;padding:26px 24px;text-align:center;color:#F2DCCB">
  <p style="margin:0;font:600 11px/1.4 Arial,sans-serif;letter-spacing:3px;color:#ECC16B">CARTA PAGA · ${esc(pl.toUpperCase())} · R$ ${esc(vl)}</p>
  <h1 style="margin:10px 0 16px;font:italic 600 26px/1.2 Georgia,serif;color:#F7D995">${nome ? "Para " + esc(nome) : "Carta nova"}</h1>
  <div style="background:#FFF7EC;border-radius:12px;padding:14px;text-align:left;color:#3A0B2B;font:400 15px/1.5 Arial,sans-serif">${esc(msg)}<br><br><a href="${esc(link)}" style="color:#8A1F4E;word-break:break-all">${esc(link)}</a></div>
  ${cartao ? `<img src="cid:cartao" width="300" alt="Cartão de presente com o QR code da carta" style="display:block;margin:18px auto 0;width:300px;max-width:100%;height:auto;border-radius:10px">` : `<div style="display:inline-block;margin-top:18px;padding:10px;background:#FFFFFF;border-radius:12px"><img src="cid:qrcarta" width="200" height="200" alt="QR code da carta" style="display:block;width:200px;height:200px"></div>`}
  <p style="margin:16px 0 0"><a href="${esc(link)}" style="display:inline-block;padding:12px 26px;border-radius:999px;background:#ECC16B;color:#3A0B2B;font:700 15px/1 Arial,sans-serif;text-decoration:none">Abrir a carta</a></p>
</div></body></html>`;
  return t.sendMail({
    from: { name: "Carta com Propósito", address: process.env.EMAIL_USUARIO || "carta@exemplo.com" },
    to: process.env.EMAIL_USUARIO, subject: assunto, text: texto, html,
    attachments: cartao
      ? [{ filename: "Cartao " + (nome || "carta").replace(/[^\p{L}\p{N} ]+/gu, "").slice(0, 30).trim() + ".png", content: cartao, contentType: "image/png", cid: "cartao" }]
      : [{ filename: "qrcode-" + (nome || "carta").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 30) + ".png", content: qr, contentType: "image/png", cid: "qrcarta" }],
  });
}
