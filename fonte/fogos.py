# 01/01 (pedido do dono): "tire as coisas que falam feliz ano novo do site, os efeitos deixe". A página public/ano/fogos.html é a mesma
# Carta de Ano Novo (ano_tpl.html), com todos os efeitos e sem nenhum texto de virada de ano. As cartas pagas antes abrem a
# public/ano/carta.html, do jeito que foram compradas. Se mudar um destes textos no ano_tpl.html, mude aqui: o montar.py avisa.
import re

TROCAS = [
  ("Feliz 2027</span>", "Para você</span>"),
  ("Uma bênção da Palavra para o seu 2027.", "Uma bênção da Palavra para a sua vida."),
  ("Nossos momentos de 2026", "Nossos momentos"),
  ("Um presente para 2027", "Um presente para você"),
  ('<b class="cx-t1">Feliz</b><b class="cx-t2">Ano Novo</b><i class="cx-orn"></i><b class="cx-t3">2027</b>', '<b class="cx-t1">Feito com</b><b class="cx-t2">Amor</b><i class="cx-orn"></i><b class="cx-t3">♥</b>'),
  ("Um brinde ao nosso 2027", "Um brinde a nós"),
  ("reviva o nosso 2026", "reviva os nossos momentos"),
  ('<span class="rt-ano" aria-hidden="true">2026</span>', ''),
  (".rt-card .fc-t{font-size:clamp(24px,8cqw,32px)!important}", ".rt-card .fc-t{font-size:clamp(28px,10cqw,38px)!important;bottom:22%}.rt-card .fc-s{bottom:16%}"), # sem o ano, os nomes sobem
  ("Oração da virada</p>", "A nossa oração</p>"),
  ("Entregamos o novo ano a Deus", "Entregamos tudo a Deus"),
  ("Meu desejo pra você em 2027", "Meu desejo pra você"),
  ("Que Deus abençoe o nosso 2027", "Que Deus abençoe a nossa vida"),
  ("Nosso primeiro pôr do sol de 2026", "O nosso pôr do sol"),
  ("2026 foi um ano de muitas bênçãos, e a maior delas foi viver cada dia ao seu lado", "Deus me deu muitas bênçãos, e a maior delas é viver cada dia ao seu lado"),
  ("Que em 2027 Deus continue", "Que Deus continue"),
  ("Te amar ainda mais em 2027.", "Te amar ainda mais a cada dia."),
  ("obrigado por cada dia deste ano e por ter cuidado", "obrigado por cada dia e por ter cuidado"),
  ("Abençoa o nosso 2027:", "Abençoa a nossa vida:"),
  ("neste fim de ano eu agradeço", "hoje eu agradeço"),
  ("foram presentes de 2026", "foram presentes de Deus"),
  ("Abençoa o 2027 dela:", "Abençoa a sua vida:"),
  ("Como foi o nosso 2026…", "Como foi bonito até aqui…"),
  ("E 2027 vai ser ainda melhor…", "E o melhor ainda está por vir…"),
  ("Que Deus abençoe o seu 2027", "Que Deus abençoe a sua vida"),
  ("Que Deus abençoe a nossa família em 2027", "Que Deus abençoe sempre a nossa família"),
  ("Que em 2027 Deus te", "Que Deus te"),
  ("Abençoa o seu 2027 com", "Abençoa a sua vida com"),
  ("Abençoa o 2027 dela com", "Abençoa a vida dela com"),
  ("Abençoa o 2027 dele com", "Abençoa a vida dele com"),
  ("Cada passo seu em 2026 foi", "Cada passo seu foi"),
  ("Abençoa o seu 2027:", "Abençoa a sua vida:"),
  ("Você deixou o ano mais bonito", "Você deixa a vida mais bonita"),
  ("Que neste novo ano Deus", "Que Deus"),
  ("au: '/ano/voz-exemplo.mp3'", "au: '/natal/voz-exemplo.mp3'"),
  ("<span>Feliz Ano Novo</span>", "<span>Com amor para</span>"),
  (".trim() || '2027'", ".trim() || 'Você'"),
  ("    ['Salmos 65:11', 'Coroas o ano com tua bondade; e teus caminhos transbordam fartura.'],\n", ""),
  ("'Retrospectiva 2026'", "'Nossa retrospectiva'"),
  ("Retrospectiva <b>2026</b>", "Nossa <b>retrospectiva</b>"),
  ("Uma história de amor</span>", "Uma história de</span>"),
  ('gold-t">2016</b>', 'gold-t">&nbsp;</b>'),
  ("Retrospectiva 2026</span>", "Nossa retrospectiva</span>"),
  ("a nossa história em 2027'", "a nossa história'"),
  # o ano que corria de 2016 a 2026 virou uma palavra que aparece letra por letra, com os mesmos tiques, clarão e fogos
  ("let a = 2016; cont.textContent = a;", "const PAL = NL.tipo === 'amigo' ? 'Amizade' : 'Amor'; if (PAL.length > 5) cont.style.fontSize = 'clamp(52px,17vw,92px)'; cont.textContent = '\\u00a0';"),
  ("cont.textContent = 2016 + k;", "cont.textContent = PAL.slice(0, Math.ceil(k * PAL.length / 10));"),
  ("'Um brinde a nós e a tudo o que Deus vai fazer em 2027.'", "'Um brinde a nós e a tudo o que Deus ainda vai fazer.'"),
  ("Saúde! Que venha 2027 🥂", "Saúde! 🥂"),
  ("fin.innerHTML = '<b>2027</b><span></span>'", "fin.innerHTML = '<b>Amém</b><span></span>'"),
  ("'Feliz Ano Novo, ' + N.para + '! ✨'", "'Deus abençoe você, ' + N.para + '! ✨'"),
]
CORACAO = '<path transform="translate({x} {y}) scale({k})" d="M0 9C-7 4-11 0-11-5-11-9-8-11-5.500-11-3-11-1-9.500 0-7.500 1-9.500 3-11 5.500-11 8-11 11-9 11-5 11 0 7 4 0 9Z" fill="{f}"/>'
RESTO = re.compile(r"ano[ -]?novo|novo ano|virada do|da virada|202[67]|deste ano|neste ano|fim de ano|o ano\b", re.I)

def sem_virada(t):
    for a, b in TROCAS:
        if a not in t: raise SystemExit("fogos: não achei no ano_tpl.html: " + a)
        t = t.replace(a, b)
    t, n = re.subn(r'<text x="50" y="58"[^>]*fill="#4A2E04">2027</text>', CORACAO.format(x=50, y=53, k=1.25, f="#4A2E04"), t)
    t, m = re.subn(r'<text y="7"[^>]*fill="url\(#ngSatV\)">2027</text>', CORACAO.format(x=0, y=2, k=.95, f="url(#ngSatV)"), t)
    if (n, m) != (1, 1): raise SystemExit("fogos: não achei os selos 2027 (%d, %d)" % (n, m))
    titulo = re.search(r"<title>.*?</title>", t, flags=re.S).group(0)
    t = t.replace(titulo, "<title>Uma carta para você</title>")
    # os comentários não aparecem para ninguém; o resto não pode ter nada de virada
    lim = re.sub(r"/\*.*?\*/|<!--.*?-->", "", t, flags=re.S)
    sobra = [lim[max(0, x.start() - 50):x.end() + 40].replace("\n", " ") for x in RESTO.finditer(lim)]
    return t, sobra
