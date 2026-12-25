# Troca do DNS para o Netlify (preparado em 25/12, para fazer à noite)

**Por quê:** hoje o domínio `cartacomproposito.com.br` aponta (registro **A** no Registro.br) para um único IP do Netlify, `75.2.60.5`. Em 25/12 uma cliente não conseguiu abrir o site por Wi-Fi nem por dados móveis (`ERR_CONNECTION_ABORTED`), enquanto o site funcionava para todo mundo. Com o **Netlify DNS** (grátis) o domínio passa a usar a rede inteira do Netlify (vários IPs, no mundo todo) e fica bem mais difícil alguém ficar sem acesso. É o que o próprio Netlify recomenda para domínio sem `www`.

**Endereço reserva enquanto isso:** https://main--carta-com-proposito.netlify.app (mesmo site; pagar com Pix).

## Antes de começar (5 min)

1. No **Registro.br** → o domínio → **DNS** → "Editar zona": tirar **print de todos os registros** (A, CNAME, TXT, MX…).
   Hoje devem estar: **A** `@` → `75.2.60.5` e **CNAME** `www` → `carta-com-proposito.netlify.app`. Se aparecer qualquer **TXT** (por exemplo verificação da Meta `facebook-domain-verification=…` ou do Google) ou **MX** (e-mail), ele precisa ser copiado no Netlify no passo 2.
2. Mandar o print para o Claude conferir.

## Passo 1: criar a zona no Netlify

1. app.netlify.com → **Domains** (menu da equipe, à esquerda) → **Add or register domain**.
2. Digitar `cartacomproposito.com.br` → **Verify** → **Add domain** / **Yes, add domain**.
3. O Netlify procura os registros que já existem e mostra uma lista. Conferir com o print: se faltar algum TXT/MX, tocar em **Add new record** e copiar igualzinho.
   (Os registros do site, `@` e `www`, o Netlify cria sozinho, porque o domínio já está ligado ao site.)
4. **Continue** → ele mostra **4 servidores de nome** (parecidos com `dns1.p0X.nsone.net`, `dns2…`, `dns3…`, `dns4…`). **Copiar os 4.**

## Passo 2: trocar no Registro.br

1. Registro.br → o domínio → **DNS** → **Alterar servidores DNS**.
2. Apagar os que estão lá e colar os **4 do Netlify** (um em cada campo; sem ponto no final).
3. **Salvar**.

## Depois

- Leva de **algumas horas até 1 dia** para valer em todo lugar. O site **não sai do ar** nesse meio-tempo (os dois caminhos levam ao mesmo site).
- No Netlify, em Domains → `cartacomproposito.com.br`, aparece "Netlify DNS" quando a troca pegar. O certificado HTTPS continua (o Netlify renova sozinho).
- Claude confere: site, `www`, `/api/*` (avisos do Mercado Pago), Meta (verificação do domínio) e o funil.
- **Para desfazer:** no Registro.br, voltar para "Usar os servidores DNS do Registro.br" e recriar A `@` → `75.2.60.5` e CNAME `www` → `carta-com-proposito.netlify.app`.
