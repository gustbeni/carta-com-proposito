# Carta com Propósito

Site que vende uma **carta cristã digital personalizada**: **Padrão R$ 23,99** (desde 09/12 17h; 24,99 de 08/12 18h a 09/12; 22,99 de 26/11 a 08/12; 21,99 antes) e **Premium R$ 27,99** (desde 09/12 17h; era 29,99 e vitalícia), com Pix ou cartão (Mercado Pago). Quem compra monta a carta no site; quem recebe abre por `/c/<id>` ou QR code.

- Site: https://cartacomproposito.com.br (antigo: carta-com-proposito.netlify.app) · Repo: github.com/gustbeni/carta-com-proposito (deploy automático no Netlify a cada push na `main`; siteId `ad41fbad-e2d7-48fe-8d45-b13d3d141d31`).
- O dono (Gustavo Benites) fala português do Brasil e não é programador: responda sempre em português simples.
- **Histórico do dia a dia** (vendas, anúncios, cada mudança com data): `historico.md`. Leia só quando precisar. Cada fechamento de dia e cada mudança publicada ganha uma linha curta lá, não aqui.

## Regras importantes

- **Publicar gasta créditos do Netlify (≈ 15 por deploy).** Cada mudança vai num commit com `[skip netlify]`. Só publique (commit sem `[skip netlify]`) quando o dono disser "Publique", ou se algo urgente quebrar vendas (avise antes). Ao terminar uma mudança, lembre o que está guardado sem publicar. "Rascunho" = mandar prints antes de guardar.
- Commit: `git -c user.name=gustbeni -c user.email=gustbeni@users.noreply.github.com commit`, depois `git pull -q --rebase origin main && git push -q origin HEAD:main`.
- **Preço:** cobrado de verdade em `PRECO`, `PRECO_PREMIUM` e `EXTRAS` no `netlify/lib/comum.mjs`; texto mostrado em `PRICE`, `PRICE_PREMIUM` e `EXTRAS` no `carta_tpl.html`. Mude os dois lados. Pedidos guardam `reg.valor` (os antigos seguem pelo valor antigo).
- **Variáveis no Netlify** (nunca no código, nunca pedir no chat): `MP_ACCESS_TOKEN`, `META_CAPI_TOKEN`, `EMAIL_USUARIO`, `EMAIL_SENHA_APP`, `NTFY_TOPICO`; opcionais `PRECO`, `PRECO_PREMIUM`, `YOUTUBE_KEY`, `META_PIXEL_ID`, `META_TEST_CODE`, `PAGAMENTO`, `PAGBANK_TOKEN`, `PAGBANK_SANDBOX`.
- **Não invente** depoimentos, avaliações, números de clientes, preço de referência falso ou promoção falsa (valor riscado só se for a soma real do que a pessoa marcou). Vídeo encenado leva "cena ilustrativa". Sem logo do WhatsApp.
- **Não exponha dados de compradores** (nome, e-mail, telefone) em commits, logs, textos ou ntfy.
- Meta: Pixel `1595171231774957`; navegador e servidor mandam `Purchase` com o mesmo `eventID` `compra_<id>`.
- TikTok (14/12): código do pixel no `<head>` do `carta_tpl.html`; pixel `DCGUNLBC77UE19KMB62G` ("Carta com Propósito", criado 15/12 na Central de Negócios) em `var TT_PIXEL`. `track()` repete cada evento no TikTok (`trackTT`; `Purchase` vai como `Purchase` ("Compras" no TikTok; até 15/12 era `CompletePayment`) com `event_id` `compra_<id>`; `escolheu_destinatario` vai como evento próprio, para o público de remarketing). Origem (16/12): `?ttclid=` (ou `utm_source=tiktok`) vira `ORIGEM` (7 dias no aparelho) → `reg.origem` no pedido; ntfy "📱 veio do anúncio do TikTok", log `pago-origem`, funil `chegou-tiktok`/`pix-gerado-tiktok`. Webhook do Mercado Pago: `/api/aviso` (Order e Pagamentos).

## Domínio

**Contra clones (28/11):** no começo do script, fora de `cartacomproposito.com.br`, `www.`, `carta-com-proposito.netlify.app` e prévias `*--carta-com-proposito.netlify.app` (e `file:`/localhost), a página manda `https://cartacomproposito.com.br/e.gif?s=clone&h=<endereço>` (ver no funil: `s=clone`), mostra "Este não é o site oficial" e leva ao site verdadeiro em 3,5 s.


Site em **https://cartacomproposito.com.br** desde 22/11 (Registro.br, no CPF do dono; DNS no Registro.br: **A** `75.2.60.5` e **CNAME** `www` → `carta-com-proposito.netlify.app`; renovar em 22/11/2027). O endereço antigo `carta-com-proposito.netlify.app` **redireciona** (301, `netlify.toml`) para o domínio novo, mantendo o caminho e o `?fbclid` (anúncios, links e QR codes antigos funcionam); só `/api/*` continua respondendo no antigo, por causa dos avisos do Mercado Pago dos pedidos antigos. O servidor usa `process.env.URL` (domínio primário). O `Referer` da busca do YouTube continua com o endereço antigo de propósito (a chave pode estar presa a ele).

## Arquivos

| Caminho | O que é |
|---|---|
| `fonte/carta_tpl.html` | **Fonte principal** (HTML + JS do criador e da carta; textos `VERSES`, `OCCASIONS`, `MESSAGES`, `PRAYERS`, `REASONS`). Edite aqui. |
| `fonte/estilo-base.css` | CSS (entra em `{{CSS}}`) |
| `fonte/dados.json` | Textos das cartas antigas (formato sem `x`) |
| `fonte/montar.py` | Gera `public/index.html` (`python3 fonte/montar.py`). Tem o viewport (sem zoom). Desde 28/11 sai **compactado** (JS e CSS pelo esbuild, contra cópia; sem esbuild sai normal com aviso): leia e edite só a `fonte/`. **Não edite o `public/index.html` à mão.** |
| `netlify/lib/comum.mjs` | Preços, pacotes (`planoDe`, `valorDo`, `expirou`, `diasDe`, `limparCarta`), Mercado Pago, `confirmarPagamento`, Meta CAPI, `mandarEmail`, `avisarDono` (ntfy), `verPendentesZap`, Spotify→YouTube |
| `netlify/lib/correio.mjs` | E-mail com link e QR code (Gmail/nodemailer) |
| `netlify/functions/` | `pagar` (cria carta e Pix: desde 15/12 `PT10M` no Mercado Pago com relógio de 5 min no site (o PT7M às vezes era cancelado com 2-3 min); de 28/11 a 15/12 `PT7M`, com volta para `PT15M` se o Mercado Pago recusar; antes 15 e 30; ou cartão Checkout Pro, onde o Pix escolhido na página do Mercado Pago vence em 7 min via `date_of_expiration` desde 30/11, com volta para 30 min e sem prazo), `status`, `aviso`, `carta`, `atualizar` (editar até 7 dias), `musica`, `buscar`, `config`, `acesso` (/meuacesso), `email`, `zap`, `ping`, `aviso-pagbank`, `renovar` (Padrão vencida: "Tornar ela para sempre", Pix de 9,97 com referência `<id>_renova`; pago, ganha `vit`) |
| `netlify/desligado/lembrete.mjs` | Lembrete por e-mail de Pix não pago (desligado para não gastar créditos) |
| `rascunhos/` | Coisas fora do site (ex.: carta de Natal, ainda não usada) |

Cartas no Netlify Blobs, store `cartas`, chave `c/<id>`. Fotos no Cloudinary (`kmd9kglx`, preset `carta_com_proposito`). Carta nova tem `x: 2` (`cartaParaServidor` / `cartaDoServidor`); legendas até 100 letras (NFC).

## Pacotes e adicionais (hoje)

- **Padrão R$ 23,99:** 4 fotos (3 polaroides + foto final na câmera). Fica no ar **7 dias** (`reg.diasPadrao` = 7 desde 01/12; de 26/11 a 01/12 = 15; de 10/11 a 26/11 = 30; antes de 10/11, 3 meses; antes dos pacotes, para sempre).
- **Premium R$ 27,99:** desde 09/12 17h fica no ar **7 dias** (pedido marcado `reg.premiumExpira`), com "para sempre" por **+ R$ 2,99** (`vit`, `VIT_PREMIUM`, oferecido na `vitSheet` antes de pagar); Premium de antes (sem `premiumExpira`) seguem vitalícias. Abertura de cinema, 6 fotos no álbum de ouro, **cabine de fotos** e mini filme (até 7 fotos). Quem decide é o pedido (`reg.plano`), nunca a carta.
- **Adicionais da Padrão à venda:** Cabine de fotos 2,99 (`cabine`; 2,99 desde 08/12, 1,99 de 26/11 a 08/12, antes 4,99). Álbum de ouro 2,99 (`album`; de volta à venda em 03/12 por 1,99, 2,99 desde 08/12). **Carta para sempre** 3,99 (`vit`, `separado`) não fica na lista: aparece na janelinha `vitSheet` antes de pagar. Fora de venda mas válidos em cartas antigas: `album`, `filme`, `fotos`, `cine`, `grandes` (`oculto`). (A janela `premiumDepoisVit` existe mas está sem uso desde 27/11.)
- **Carta Natalina (17/12):** **à venda de novo desde 17/12 à tarde, depois dos ajustes** (`NATAL_VENDA = true` no `carta_tpl.html`; para tirar de venda, `false` e publicar; Natalinas pagas seguem abrindo; com ela à venda os links de prévia Premium/Padrão somem da 1ª tela). Pacote único R$ 25,99 (`PRECO_NATAL`/`PRICE_NATAL`), "para sempre" + R$ 2,99 (`VIT_NATAL`, na `vitSheet`) e voz R$ 3,99 depois de pagar (`AUDIO_NATAL`); sem o "para sempre" fica 7 dias (`temPrazo`). Pedido `plano: "natal"`, carta entregue com `pl: "n"`, 7 fotos em `fu`/`fc`, desejo da estrela em `dj`. No site: destaque na 1ª tela (`natalDestaque`, `iniciarNatal`), passos `NATAL_PASSOS` (nomes, fotos, motivos, mensagem, desejo, oracaoNatal: quem dá escolhe 1 de 6 orações `ORACOES_NATAL` ou escreve a sua; vai em `ora`, quem recebe só lê e ela sobe sozinha), tema `body.natal`, cartão com QR de Natal (`Art.card` com `L.natal`). A carta é a página `public/natal/carta.html`, gerada de `fonte/natal_tpl.html` pelo `montar.py` e aberta numa moldura (`abrirNatal`, dados em `window.__natalL`); sem dados mostra o exemplo (Ana e Gabriel). "Feliz Natal <nome>" só aparece a partir de 23/12. Rascunho original: `rascunhos/carta-de-natal.html`. Desde 17/12 a fonte da carta é o próprio `fonte/natal_tpl.html` (editar nele). Ela abre **por partes**, igual à carta do site: "Ana," + Continuar, e cada parte entra sozinha; o Continuar aparece quando a parte termina (`ntFeito`), e na prévia deslizar para baixo passa de parte.
- **Mensagem em áudio (06/12):** 3,99 na Padrão desde 07/12 (era 4,99); **2,99 na Premium desde 09/12** (`AUDIO_PREMIUM`), na Premium oferecida desde 16/12 numa janela logo depois do "Quero a Premium" (`vozPremiumSheet`; antes ficava marcável na tela da Premium), selo "Novidade", oferecida **só depois de pagar** (Padrão e Premium): só a janela `vozOfertaSheet`, 1,2 s após a aprovação (o quadro no Meu acesso saiu a pedido do dono) → `quererVoz` abre a edição no passo Mensagem (Escrever / Só a voz / Os dois, `S.auModo`) → grava até 60 s (MediaRecorder → Cloudinary `video/upload`, pasta `audios`) → "Colocar a voz · R$ 4,99" salva as mudanças (`/atualizar`, que tira o áudio não pago) e gera Pix separado em `/api/voz` (referência `<id>_voz`, voz guardada em `reg.vozPendente`). Pago (`confirmarVoz`, também pelo `aviso`): pedido ganha `audio` e a carta `au` (+ `sa` = só a voz). Na carta: selo "Ouça a voz de…" abaixo do pergaminho, toca em .mp3 e a música abaixa.
- Slots de foto no rascunho: 0-2 polaroides, 3 foto final, 4-6 extras, 7-13 mini filme, 14 4ª da abertura, 15-18 cabine (`NFOTOS` = 19).

## Caminho da compra

Criador passo a passo (sem "Passo X de Y" no topo) → oferta Premium → adicionais (Padrão) → carta pronta → (desde 14/12 **sem a tela de pagamento** `checkoutView`: o "Quero enviar" da carta pronta chama `irPagar()`, que manda o evento `tela-de-pagamento` e abre direto a janela) → janela **"Finalizar presente"** (com miniatura da carta e 3 garantias no topo desde 14/12) (`emailSheet`, simples desde 29/11: "Pague e volte para esta página: a carta para <nome> abre aqui na hora, depois da aprovação do pagamento", Pix/cartão, botão "Pagar com Pix · R$ X" e "Pagamento seguro pelo Mercado Pago"; **sem e-mail**: todo pedido vai como `semEmail`. A versão antiga com e-mail, "Não tenho e-mail", aviso e frase do buquê está no git antes de 29/11) → na Padrão sem `vit`, `vitSheet` → `pay(true)` → Pix (tela que reabre se o Instagram fechar) ou cartão → **Meu acesso** com a carta paga (link, WhatsApp, QR code, abrir, editar).

- Desde 29/11 a janela não pede e-mail (teste para converter mais; comparar "abriu-finalizar" → "pix-gerado" com 22–28% dos dias 27 e 28/11). Sem e-mail: `reg.semEmail`, e-mail genérico `cliente.<id>@cartacomproposito.com.br` no Mercado Pago.
- WhatsApp (só Pix): `reg.whats`; 4 min sem pagar → ntfy "Pix não pago ⏳" com botão "Mandar WhatsApp" (`/api/zap`).
- Pix recusado pelo antifraude: 3 tentativas, depois `pixRecusadoSheet`. Cartão recusado: `cartaoRecusadoSheet`.
- Plano B PagBank (só Pix, pede CPF): pronto e **desligado** (liga com `PAGAMENTO=pagbank` + `PAGBANK_TOKEN`).

## A carta (quem recebe)

Envelope de ouro com selo real → toque no selo abre com luz e começa a música (desde 12/12 toca também um som gravado do ElevenLabs no Cloudinary, `ABERTURA_SOM`/`AbSom`: Premium = `site/abertura_premium_3`, Padrão = `site/abertura_premium_1`; a música abaixa enquanto ele toca; sem internet ficam os sons do site) (instrumental "Glória" desde 15/12: cordas, coral de anjos, duas harpas, sinos e tímpano, gerada no navegador; antes "Fundo de adoração"; ou YouTube). Partes, uma por vez: Para <nome> → roleta da Palavra → fotos no varal de ouro (Premium/adicional: álbum de ouro antes) → nossa música (mini player) → pote dos motivos (ler todos) → versículos em ouro espelhado → pergaminho de ouro com pena → números (juntos desde) → última foto na câmera **ou cabine de fotos** → mini filme (Premium) → pedido (namoro/noivado) → oração "Amém" → despedida. Visual: veludo (temas `rosa`, `dourado`, `ceu`) e ouro; fontes Playfair Display, DM Sans, Alex Brush, Dancing Script (pergaminho), Lora (alguns textos).

## Rotinas com o dono

- **Vendas:** prints do ntfy e do Mercado Pago (hora do Mercado Pago = hora local + 1h). Testes do dono não contam.
- **Link de carta para cliente:** achar a carta pelo horário do Pix nos logs do `aviso` (2º evento da order = pago; `external_reference` = id). Sempre mandar junto a **mensagem pronta** neste formato exato (pedido do dono, 29/11): "[ NOME], preparei um presente especial pra você ❤️💌" + linha em branco + link. Se souber o nome de quem recebe, troca o [ NOME]; se não, deixa [ NOME] para o dono preencher. Desde 05/12 (pedido do dono) mandar sempre o **cartão de presente** (igual ao "Cartão para imprimir" do site: selo, "Um presente para <nome>", QR em coração, Cantares 8:6): `node ferramentas/cartao.cjs <id> <nome> [tema] <saída.png>` com o site servido em localhost:8765 (dentro de `public/`); o tema (`rosa`, `dourado`, `ceu`) e o nome vêm da carta. Conferir a leitura do QR com cv2 na imagem inteira.
- **Funil:** comparar com o dia anterior pelo `relatorios/funil-e-horarios.md` (funil acumulado por hora e horário de cada venda; preencher no fechamento). Observability do Netlify, `get-topk`, `urls_with_query`, filtro URL `/e.gif` (guarda 24 h; local = UTC-4). Pix gerados: logs da função `pagar`; pagos: 2º evento no `aviso` ≈ 1–3 min depois.
- **Meta:** dar ROAS, custo por venda por campanha e sugestão de orçamento; lembrar de recarregar o saldo à noite. O "valor gasto" do app da Meta vem **sem imposto** (ISS 2,9% + PIS/COFINS 9,25% = 12,15% do total pago): o anúncio na conta e no CSV é **gasto × 1,1383** (os dias até 23/11 foram corrigidos no CSV em 29/11). A Meta mostra ≈ R$ 675 a mais de gasto total que o CSV (sem imposto), diferença sem explicação; a linha de ajuste de 30/10 foi tirada do CSV a pedido do dono (08/12).
- **Fechamento do dia (à noite):** linha no `historico.md`, CSV `relatorios/vendas-por-dia.csv` (só totais do dia, sem dados de compradores) e painel de lucros (artefato https://claude.ai/code/artifact/DLyKVHddyFzspHJYYPrEhE: subir o CSV com `Artifact publish asset:true` e atualizar `ArtifactData` coleção `datasets`, doc `dias`, campo **`source.url`** (não `url`), com `if_version`). Relatório semanal todo **domingo à noite**.
- **Pendências:** carta de Natal (`rascunhos/carta-de-natal.html`) esperando o dono; depois do CNPJ (Contajá): Mercado Pago no CNPJ, emissor de NFS-e (Focus NFe) e textos como "serviço" (não "produto digital").

## Para ver como ficou

Abra `public/index.html` no navegador (Playwright já instalado) e use "Ver prévia carta Premium/Padrão". Funções do servidor só no Netlify.
