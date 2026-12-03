"use strict";
/* ============ biblioteca de livros (herdada do Diário de Leituras) ============ */
const STATUS = ["Quero ler", "Lendo", "Lido", "Abandonado"];
function novoLivro(p) {
  return Object.assign({
    id: uid(), tipo: "Físico", status: "Quero ler", titulo: "", subtitulo: "", autores: "", edicao: "", local: "", editora: "", ano: "",
    paginas: "", isbn: "", idioma: "Português", capa: "", palavrasPagina: "",
    sobreAutor: "", personagens: "", trama: "", ideiaAutor: "", resumo: "", meuResumo: "", avaliacao: "",
    paginaAtual: "", grifos: [], criado: Date.now()
  }, p || {});
}

/* ---------- Vancouver ---------- */
const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "di", "du", "van", "von", "la", "le", "del", "der"]);
const SUFIXOS = new Set(["junior", "júnior", "jr", "jr.", "filho", "neto", "sobrinho", "segundo", "terceiro"]);
function autorVancouver(nome) {
  nome = nome.trim().replace(/\s+/g, " "); if (!nome) return "";
  let sob, resto;
  if (nome.includes(",")) { const p = nome.split(","); sob = p[0].trim(); resto = p.slice(1).join(" ").trim(); }
  else {
    const tk = nome.split(" ");
    if (tk.length === 1) return nome;
    let i = tk.length - 1;
    if (SUFIXOS.has(tk[i].toLowerCase()) && i > 1) i--;
    sob = tk.slice(i).join(" "); resto = tk.slice(0, i).join(" ");
  }
  const ini = resto.split(/[\s]+/).filter(w => w && !PARTICULAS.has(w.toLowerCase()))
    .map(w => w.split("-").map(p => p.replace(/[^\p{L}]/gu, "").charAt(0).toUpperCase()).join("")).join("");
  return ini ? sob + " " + ini : sob;
}
const listaAutores = b => (b.autores || "").split(/\n|;/).map(s => s.trim()).filter(Boolean);
function vancouver(b) {
  if (!b.titulo) return "";
  const aut = listaAutores(b).map(autorVancouver).filter(Boolean);
  const sa = aut.length > 6 ? aut.slice(0, 6).join(", ") + ", et al" : aut.join(", ");
  const fim = s => /[.!?]$/.test(s) ? s : s + ".";
  let out = sa ? fim(sa) + " " : "";
  let tit = b.titulo.trim() + (b.subtitulo ? ": " + b.subtitulo.trim() : "");
  tit = tit.replace(/[.]+$/, "");
  out += tit + (b.tipo === "Digital" ? " [livro eletrônico]" : "") + ". ";
  if (b.edicao) { const e = String(b.edicao).trim(); out += (/^\d+$/.test(e) ? e + ". ed." : fim(e)) + " "; }
  const loc = (b.local || "").trim(), ed = (b.editora || "").trim(), an = String(b.ano || "").trim();
  let pub = "";
  if (loc && ed) pub = loc + ": " + ed; else if (ed) pub = ed; else if (loc) pub = loc;
  if (pub && an) pub += "; " + an; else if (an) pub = an;
  if (pub) out += fim(pub);
  return out.trim();
}

/* ---------- lista ---------- */
function textoBusca(b) {
  return norm([b.titulo, b.subtitulo, b.autores, b.editora, b.local, b.ano, b.isbn, b.edicao, b.status, b.tipo, b.sobreAutor, b.personagens, b.trama, b.ideiaAutor, b.resumo, b.meuResumo,
    ...sessLivro(b.id).map(l => [l.resumo, l.reflexao, l.data].join(" ")), ...(b.grifos || []).map(g => g.texto + " " + (g.nota || ""))].join(" "));
}
const ultimaData = b => sessLivro(b.id).reduce((m, l) => l.data > m ? l.data : m, "");
function filtrados() {
  const termos = norm(S.bq).split(/\s+/).filter(Boolean);
  const r = BOOKS.filter(b => {
    if (S.bf !== "Todos" && b.status !== S.bf) return false;
    if (S.bt !== "Todos" && b.tipo !== S.bt) return false;
    if (!termos.length) return true;
    const t = textoBusca(b); return termos.every(x => t.includes(x));
  });
  const cmp = {
    recente: (a, b) => b.criado - a.criado,
    titulo: (a, b) => norm(a.titulo).localeCompare(norm(b.titulo)),
    autor: (a, b) => norm(a.autores).localeCompare(norm(b.autores)),
    ano: (a, b) => num(b.ano) - num(a.ano),
    lido: (a, b) => ultimaData(b).localeCompare(ultimaData(a))
  }[S.bsort];
  return r.sort(cmp);
}
function capaHTML(b, big) { return b.capa ? '<img class="cover ' + (big ? "big" : "") + '" src="' + b.capa + '" alt="">' : '<div class="cover ' + (big ? "big" : "") + '">' + (b.tipo === "Digital" ? "📱" : "📕") + "</div>"; }
function cardLivro(b) {
  const st = statsLivro(b);
  return '<div class="card book" data-act="abrirLivro" data-v="' + b.id + '">' + capaHTML(b) + '<div class="info"><div class="t">' + esc(b.titulo || "(sem título)") + '</div><div class="a">' + esc(listaAutores(b).join(", ")) + "</div>" +
    '<span class="badge">' + b.tipo + '</span><span class="badge">' + b.status + "</span>" + (st.min ? '<span class="badge">⏱ ' + fmtMin(st.min) + "</span>" : "") + ((b.grifos || []).length ? '<span class="badge">✏️ ' + b.grifos.length + "</span>" : "") +
    ((b.status === "Lendo" || st.pct) ? '<div class="bar thin"><i style="width:' + st.pct + '%"></i></div><div class="small muted">' + (b.paginaAtual ? "pág. " + esc(b.paginaAtual) : "") + (b.paginas ? " / " + esc(b.paginas) : "") + " · " + st.pct + "%</div>" : "") + "</div></div>";
}
function htmlLista() {
  const lista = filtrados();
  if (!BOOKS.length) return '<div class="empty"><div class="big">📚</div><p><b>Sua biblioteca está vazia.</b></p><p>Toque em <b>＋ Novo livro</b> para cadastrar, ou vá em <b>Mais → Dados</b> para importar do Kindle ou de uma planilha Excel (inclusive a do antigo Diário de Leituras).</p></div>';
  if (!lista.length) return '<div class="empty"><div class="big">🔎</div><p>Nenhum livro encontrado.</p></div>';
  return '<p class="muted small" style="margin:0 0 8px">' + lista.length + " livro(s)</p>" + lista.map(cardLivro).join("");
}
function atualizarListaLivros() { const el = $("#listaLivros"); if (el) el.innerHTML = htmlLista(); }
function vLista() {
  const chips = (arr, cur, key) => arr.map(x => '<button class="chip ' + (cur === x ? "on" : "") + '" data-act="' + key + '" data-v="' + x + '">' + x + "</button>").join("");
  return topo("📚 Livros", BOOKS.length + " livro(s) na biblioteca", '<button class="btn sm" data-act="novoLivro">＋ Novo livro</button><button class="iconbtn" data-act="imprimirLista" title="Imprimir lista">🖨️</button>') +
    '<div style="padding:0 14px"><input class="search" type="search" id="q" placeholder="Buscar por título, autor, trama, resumo, grifo…" value="' + esc(S.bq) + '">' +
    '<div class="chips">' + chips(["Todos"].concat(STATUS), S.bf, "fStatus") + "</div>" +
    '<div class="chips">' + chips(["Todos", "Físico", "Digital"], S.bt, "fTipo") + '<select class="chip" data-chg="bsort" style="width:auto;margin:0">' + [["recente", "Mais recentes"], ["titulo", "Título A–Z"], ["autor", "Autor A–Z"], ["ano", "Ano"], ["lido", "Última leitura"]].map(o => '<option value="' + o[0] + '" ' + (S.bsort === o[0] ? "selected" : "") + ">" + o[1] + "</option>").join("") + "</select></div></div>" +
    '<main id="listaLivros">' + htmlLista() + "</main>";
}

/* ---------- detalhe do livro ---------- */
const kv = rows => { rows = rows.filter(r => r[1]); return rows.length ? '<dl class="kv">' + rows.map(r => "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>").join("") + "</dl>" : ""; };
const bloco = (tit, txt) => txt ? '<div class="sec">' + tit + '</div><div class="txt">' + esc(txt) + "</div>" : "";
function vLivro() {
  const b = getBook(S.id); if (!b) { S.lv = "lista"; return vLista(); }
  const st = statsLivro(b), ls = sessLivro(b.id).sort((x, y) => ((y.data || "") + (y.ini || "")).localeCompare((x.data || "") + (x.ini || "")));
  const tabs = [["resumo", "Livro"], ["leituras", "Leituras (" + ls.length + ")"], ["grifos", "Grifos (" + (b.grifos || []).length + ")"], ["cit", "Citação"]];
  let corpo = "";
  if (S.btab === "resumo") {
    corpo = kv([["Autor(es)", listaAutores(b).join("; ")], ["Edição", b.edicao], ["Local", b.local], ["Editora", b.editora], ["Ano", b.ano], ["Páginas", b.paginas], ["ISBN", b.isbn], ["Idioma", b.idioma], ["Palavras/pág.", b.palavrasPagina], ["Palavras (est.)", st.palavrasTotal ? st.palavrasTotal.toLocaleString("pt-BR") : ""], ["Avaliação", b.avaliacao ? "★".repeat(+b.avaliacao) + "☆".repeat(5 - b.avaliacao) : ""]]) +
      bloco("Meu resumo da leitura", b.meuResumo) + bloco("Resumo do livro", b.resumo) + bloco("Ideia do autor", b.ideiaAutor) + bloco("Trama", b.trama) + bloco("Principais personagens", b.personagens) + bloco("Sobre o autor", b.sobreAutor) +
      (!b.meuResumo && !b.resumo && !b.trama && !b.ideiaAutor ? '<p class="muted">Ainda sem resumo. Toque em ✏️ para completar.</p>' : "");
  } else if (S.btab === "leituras") {
    corpo = '<div class="small muted">Total: <b>' + fmtMin(st.min) + "</b> em " + st.sessoes + " sessão(ões)" + (st.pags ? " · " + st.pags + " págs. lidas" : "") + (st.pagH ? " · " + st.pagH.toFixed(1) + " págs/h" : "") + (st.wpm ? " · ≈" + st.wpm + " palavras/min" : "") + "</div>" +
      '<div class="btnrow"><button class="btn sm ghost" data-act="sessaoLivro">＋ Registrar sessão manualmente</button></div><div style="height:10px"></div>' +
      (ls.length ? ls.map(l => sessHtml(l, true)).join("") : '<p class="muted">Nenhuma sessão ainda. Use “Iniciar leitura” acima.</p>');
  } else if (S.btab === "grifos") {
    corpo = '<div class="btnrow"><button class="btn sm ghost" data-act="novoGrifo">＋ Adicionar trecho</button></div><div style="height:10px"></div>' +
      ((b.grifos || []).length ? b.grifos.map(g => '<div class="hl"><q>' + esc(g.texto) + "</q>" + (g.nota ? '<div class="small"><b>Nota:</b> ' + esc(g.nota) + "</div>" : "") + '<div class="small muted">' + [g.local, fmtData(g.data)].filter(Boolean).join(" · ") + '</div><button class="btn sm danger" data-act="delGrifo" data-v="' + g.id + '">Excluir</button></div>').join("") : '<p class="muted">Sem grifos. Importe do Kindle em <b>Mais → Dados</b> ou adicione manualmente.</p>');
  } else {
    corpo = '<div class="sec">Referência: formato Vancouver</div><div class="vanc" id="vancTxt">' + (esc(vancouver(b)) || "Preencha título, autores, editora e ano.") + '</div><div class="btnrow"><button class="btn sm" data-act="copiarVanc">Copiar citação</button></div><p class="small muted">Gerada automaticamente dos dados bibliográficos. Até 6 autores; acima disso, usa “et al”.</p>';
  }
  const rodando = D.timer && D.timer.bookId === b.id;
  const ini = rodando ? '<button class="btn block plain" data-act="irHoje">⏱ Leitura em andamento: abrir cronômetro</button>' : '<button class="btn block" data-act="iniciarLeitura">▶ Iniciar leitura</button>';
  return topo("Livro", "", '<button class="iconbtn" data-act="editar" title="Editar">✏️</button><button class="iconbtn" data-act="imprimirLivro" title="Imprimir resenha">🖨️</button>', "voltarLista") +
    '<main><div class="book" style="cursor:default">' + capaHTML(b, true) + '<div class="info"><h2>' + esc(b.titulo) + "</h2>" + (b.subtitulo ? '<div class="muted">' + esc(b.subtitulo) + "</div>" : "") +
    '<div class="a">' + esc(listaAutores(b).join(", ")) + '</div><span class="badge">' + b.tipo + '</span><span class="badge">' + b.status + "</span>" +
    (b.paginas ? '<div class="bar thin"><i style="width:' + st.pct + '%"></i></div><div class="small muted">pág. ' + esc(b.paginaAtual || 0) + " de " + esc(b.paginas) + " · " + st.pct + "%</div>" : "") + "</div></div>" +
    ini + '<div class="tabs">' + tabs.map(t => '<button class="' + (S.btab === t[0] ? "on" : "") + '" data-act="btab" data-v="' + t[0] + '">' + t[1] + "</button>").join("") + "</div>" + corpo +
    '<div class="btnrow" style="margin-top:24px"><button class="btn danger sm" data-act="excluirLivro">🗑 Excluir livro</button></div></main>';
}

/* ---------- formulário ---------- */
function vForm() {
  const b = S.form;
  const f = (k, l, extra, type) => '<label class="f">' + l + '<input type="' + (type || "text") + '" data-k="' + k + '" value="' + esc(b[k]) + '" ' + (extra || "") + "></label>";
  const ta = (k, l, ph) => '<label class="f">' + l + '<textarea data-k="' + k + '" placeholder="' + (ph || "") + '">' + esc(b[k]) + "</textarea></label>";
  const novo = !getBook(b.id);
  return '<header class="top"><div class="row"><button class="iconbtn" data-act="cancelarForm">✕</button><h1 style="font-size:18px">' + (novo ? "Novo livro" : "Editar livro") + '</h1><button class="btn sm" data-act="salvarForm">Salvar</button></div></header><main>' +
    (novo ? '<div class="card"><b>Preencher rápido</b><div class="btnrow"><button class="btn sm ghost" data-act="scanLive">📷 Ler código de barras</button><button class="btn sm ghost" data-act="scanFoto">🖼 Foto do código</button></div>' +
      '<label class="f">Ou digite o ISBN<div style="display:flex;gap:8px"><input class="inp" id="isbnQuick" inputmode="numeric" placeholder="978…"><button class="btn sm" data-act="buscarIsbn">Buscar</button></div></label></div>' : "") +
    '<div class="grid2"><label class="f">Tipo<select data-k="tipo"><option ' + (b.tipo === "Físico" ? "selected" : "") + ">Físico</option><option " + (b.tipo === "Digital" ? "selected" : "") + ">Digital</option></select></label>" +
    '<label class="f">Situação<select data-k="status">' + STATUS.map(s => "<option " + (b.status === s ? "selected" : "") + ">" + s + "</option>").join("") + "</select></label></div>" +
    '<div class="sec">Dados bibliográficos</div>' + f("titulo", "Título *") + f("subtitulo", "Subtítulo") + ta("autores", "Autor(es): um por linha", "Ex.: Machado de Assis\nou: Assis, Machado de") +
    '<div class="grid3">' + f("edicao", "Edição", "inputmode='numeric' placeholder='ex.: 2'") + f("ano", "Ano", "inputmode='numeric'") + f("paginas", "Páginas", "inputmode='numeric'") + "</div>" +
    '<div class="grid2">' + f("local", "Local (cidade)") + f("editora", "Editora") + "</div>" + '<div class="grid2">' + f("isbn", "ISBN", "inputmode='numeric'") + f("idioma", "Idioma") + "</div>" +
    '<label class="f">Capa<div style="display:flex;gap:10px;align-items:center;margin-top:4px"><div id="capaPrev">' + capaHTML(b) + '</div><button class="btn sm ghost" data-act="fotoCapa">📸 Tirar/escolher foto</button><button class="btn sm danger" data-act="tiraCapa">Remover</button></div></label>' +
    '<div class="vanc" id="vancPrev" style="margin-top:12px"></div><div class="sec">Sobre o livro</div>' +
    ta("sobreAutor", "Sobre o autor") + ta("personagens", "Principais personagens") + ta("trama", "Trama") + ta("ideiaAutor", "Ideia central do autor") + ta("resumo", "Resumo do livro") +
    '<div class="grid2">' + f("palavrasPagina", "Palavras por página (estimativa)", "inputmode='numeric' placeholder='ex.: 280'") +
    '<label class="f">Avaliação<select data-k="avaliacao"><option value="">—</option>' + [1, 2, 3, 4, 5].map(n => '<option value="' + n + '" ' + (b.avaliacao == n ? "selected" : "") + ">" + "★".repeat(n) + "</option>").join("") + "</select></label></div>" +
    '<div class="sec">Minha leitura</div>' + f("paginaAtual", "Página em que parei", "inputmode='numeric'") + ta("meuResumo", "Meu resumo da leitura (geral)") +
    '<button class="btn block" data-act="salvarForm">Salvar livro</button></main>';
}
function ligarForm() {
  const upd = () => { const v = $("#vancPrev"); if (v) v.innerHTML = "<b>Vancouver:</b> " + (esc(vancouver(S.form)) || "<span class='muted'>será gerada ao preencher os dados</span>"); };
  $$("[data-k]").forEach(el => { const h = () => { S.form[el.dataset.k] = el.value; upd(); }; el.addEventListener("input", h); el.addEventListener("change", h); });
  upd();
}
function vLivrosRoot() { return S.lv === "livro" ? vLivro() : (S.lv === "form" ? vForm() : vLista()); }

/* ---------- impressão (resenha e lista) ---------- */
function htmlResenha(b) {
  const st = statsLivro(b), bl = (t, x) => x ? "<h2>" + t + '</h2><div style="white-space:pre-wrap">' + esc(x) + "</div>" : "";
  const ls = sessLivro(b.id).sort((x, y) => (x.data || "").localeCompare(y.data || ""));
  return '<div class="pb"><h1>' + esc(b.titulo) + (b.subtitulo ? ": " + esc(b.subtitulo) : "") + "</h1><div>" + esc(listaAutores(b).join("; ")) + " — " + b.tipo + " — " + b.status + (b.avaliacao ? " — " + "★".repeat(b.avaliacao) : "") + "</div>" +
    '<div class="meta" style="margin-top:4pt"><b>Referência (Vancouver):</b> ' + esc(vancouver(b)) + "</div>" + (st.min ? '<div class="meta">Tempo de leitura: ' + fmtMin(st.min) + " em " + st.sessoes + " sessão(ões)</div>" : "") +
    bl("Meu resumo da leitura", b.meuResumo) + bl("Resumo do livro", b.resumo) + bl("Ideia do autor", b.ideiaAutor) + bl("Trama", b.trama) + bl("Personagens", b.personagens) + bl("Sobre o autor", b.sobreAutor) +
    (ls.length ? "<h2>Anotações por sessão</h2>" + ls.map(l => "<p><b>" + fmtData(l.data) + "</b> (" + fmtMin(l.min) + (l.pIni || l.pFim ? ", pág. " + (l.pIni || "?") + "–" + (l.pFim || "?") : "") + ")<br>" + esc(l.resumo || "") + (l.revisar ? "<br><i>Para revisar:</i> " + esc(l.revisar) : "") + (l.reflexao ? "<br><i>Reflexão:</i> " + esc(l.reflexao) : "") + "</p>").join("") : "") +
    ((b.grifos || []).length ? "<h2>Trechos grifados</h2>" + b.grifos.map(g => "<p><i>“" + esc(g.texto) + "”</i>" + (g.local ? " (" + esc(g.local) + ")" : "") + (g.nota ? "<br>Nota: " + esc(g.nota) : "") + "</p>").join("") : "") + "</div>";
}
function imprimir(html) {
  $("#printArea").innerHTML = html;
  try { window.print(); } catch (e) { }
  setTimeout(() => { if (!imprimir.avisou) { imprimir.avisou = true; toast("Se a impressão não abriu, use o menu do navegador ⋮ → Imprimir (ou Compartilhar → Imprimir)."); } }, 700);
}
function imprimirLista() {
  const l = filtrados();
  imprimir("<h1>Minha biblioteca</h1><div class='meta'>" + l.length + " livro(s) — " + fmtData(hoje()) + "</div>" + l.map(b => '<div class="pb"><b>' + esc(b.titulo) + "</b> — " + b.status + (b.paginas ? ", " + esc(b.paginas) + " págs." : "") + '<br><span class="meta">' + esc(vancouver(b)) + "</span></div>").join(""));
}

/* ---------- Kindle / Readwise ---------- */
function mesPt(s) { const m = { janeiro: 1, fevereiro: 2, "março": 3, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12, january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 }; return m[norm(s)] || m[s.toLowerCase()] || 0; }
function dataKindle(s) {
  let m = /(\d{1,2}) de ([a-zç]+) de (\d{4})/i.exec(s); if (m) { const mm = mesPt(m[2]); if (mm) return m[3] + "-" + pad(mm) + "-" + pad(+m[1]); }
  m = /([A-Za-z]+) (\d{1,2}), (\d{4})/.exec(s); if (m) { const mm = mesPt(m[1]); if (mm) return m[3] + "-" + pad(mm) + "-" + pad(+m[2]); }
  return "";
}
function parseClippings(txt) {
  const out = new Map();
  txt.replace(/^﻿/, "").split(/={5,}\s*\r?\n?/).forEach(bloco => {
    const ln = bloco.split(/\r?\n/).map(s => s.replace(/^﻿/, "")); while (ln.length && !ln[0].trim()) ln.shift();
    if (ln.length < 2) return;
    const cab = ln[0].trim(), meta = ln[1], mA = /^(.*)\(([^()]*)\)\s*$/.exec(cab);
    const titulo = (mA ? mA[1] : cab).trim(), autor = mA ? mA[2].trim() : "", tipo = norm(meta);
    if (/marcador|bookmark/.test(tipo.split("|")[0])) return;
    const texto = ln.slice(2).join("\n").trim(); if (!texto) return;
    const eNota = /nota|note/.test(tipo.split("|")[0]);
    const loc = /(?:posi[cç][aã]o|location)\s*([\d-]+)/i.exec(meta), pg = /(?:p[aá]gina|page)\s*([\d-]+)/i.exec(meta);
    const local = [pg ? "pág. " + pg[1] : "", loc ? "posição " + loc[1] : ""].filter(Boolean).join(", ");
    const chave = norm(titulo); if (!out.has(chave)) out.set(chave, { titulo: titulo, autor: autor, itens: [] });
    out.get(chave).itens.push({ eNota: eNota, texto: texto, local: local, data: dataKindle(meta) });
  });
  return Array.from(out.values());
}
const autorKindle = a => a.split(/;| and | e /).map(s => s.trim()).filter(Boolean).join("\n");
async function importarKindle(file) {
  const txt = await lerTexto(file); let grupos = [];
  if (/\.csv$/i.test(file.name) || /^"?Highlight"?,/i.test(txt.trim())) {
    const wb = XLSX.read(txt, { type: "string" }); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const m = new Map();
    rows.forEach(r => {
      const t = r["Book Title"] || r["Title"], h = r["Highlight"] || r["Text"] || ""; if (!t || !h) return;
      const k = norm(t); if (!m.has(k)) m.set(k, { titulo: String(t), autor: String(r["Book Author"] || r["Author"] || ""), itens: [] });
      const loc = r["Location"] ? (/page/i.test(r["Location Type"]) ? "pág." : "posição") + " " + r["Location"] : "";
      m.get(k).itens.push({ eNota: false, texto: String(h).trim(), nota: String(r["Note"] || ""), local: loc, data: String(r["Highlighted at"] || "").slice(0, 10) });
    });
    grupos = Array.from(m.values());
  } else grupos = parseClippings(txt);
  if (!grupos.length) { toast("Não encontrei destaques neste arquivo."); return; }
  let nl = 0, ng = 0;
  for (const g of grupos) {
    let b = BOOKS.find(x => norm(x.titulo) === norm(g.titulo));
    if (!b) { b = novoLivro({ tipo: "Digital", titulo: g.titulo, autores: autorKindle(g.autor), status: "Lido" }); nl++; }
    g.itens.forEach(it => {
      if (it.eNota && b.grifos.length) { const u = b.grifos[b.grifos.length - 1]; const n1 = x => (/(\d+)/.exec(x || "") || [])[1]; if (!it.local || n1(u.local) === n1(it.local)) { u.nota = (u.nota ? u.nota + "\n" : "") + it.texto; return; } }
      if (b.grifos.some(x => x.texto === it.texto)) return;
      b.grifos.push({ id: uid(), texto: it.texto, nota: it.nota || "", local: it.local, data: it.data }); ng++;
    });
    await saveBook(b);
  }
  render(); toast("Kindle: " + nl + " livro(s) novo(s), " + ng + " grifo(s) adicionado(s).");
}

/* ---------- ISBN / código de barras ---------- */
const isbnLimpo = s => String(s || "").replace(/[^0-9Xx]/g, "");
async function buscarIsbn(isbn) {
  isbn = isbnLimpo(isbn); if (isbn.length < 10) { toast("ISBN incompleto."); return; }
  S.form.isbn = isbn; toast("Buscando dados do livro…");
  try {
    const r = await fetch("https://www.googleapis.com/books/v1/volumes?q=isbn:" + isbn), j = await r.json();
    const v = j.items && j.items[0] && j.items[0].volumeInfo; if (!v) throw new Error("nao achou");
    const f = S.form;
    f.titulo = v.title || f.titulo; f.subtitulo = v.subtitle || f.subtitulo;
    if (v.authors) f.autores = v.authors.join("\n");
    f.editora = v.publisher || f.editora; f.ano = (v.publishedDate || "").slice(0, 4) || f.ano;
    f.paginas = v.pageCount || f.paginas; if (v.description && !f.resumo) f.resumo = v.description;
    f.idioma = ({ pt: "Português", "pt-BR": "Português", en: "Inglês", es: "Espanhol", fr: "Francês" })[v.language] || f.idioma;
    render(); toast("Dados preenchidos. Confira e complete (local e edição).");
  } catch (e) { render(); toast("Não consegui buscar os dados. ISBN anotado: preencha o restante à mão."); }
}
async function detectar(bitmap) {
  if (!("BarcodeDetector" in window)) return null;
  const d = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "code_128"] });
  const r = await d.detect(bitmap); return r[0] ? r[0].rawValue : null;
}
function scanFoto() {
  escolherArquivo("image/*", async f => {
    try {
      toast("Lendo a foto…");
      const bm = await createImageBitmap(f), v = await detectar(bm);
      if (v) { toast("Código lido: " + v); buscarIsbn(v); }
      else toast(("BarcodeDetector" in window) ? "Não consegui ler o código. Tente de perto, com boa luz, ou digite o ISBN." : "Este navegador não lê códigos. Digite o ISBN.");
    } catch (e) { toast("Não consegui abrir a imagem."); }
  }, false);
}
async function scanLive() {
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { scanFoto(); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); }
  catch (e) { toast("Câmera indisponível: use a foto do código."); scanFoto(); return; }
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = '<div class="box"><h2>Aponte para o código de barras</h2><p class="small muted">Use o código EAN do verso do livro (começa com 978).</p><video id="cam" playsinline muted></video><button class="btn block ghost" id="camX">Cancelar</button></div>';
  document.body.appendChild(m); const vid = $("#cam", m); vid.srcObject = stream; await vid.play();
  let on = true; const fim = () => { on = false; stream.getTracks().forEach(t => t.stop()); m.remove(); };
  $("#camX", m).onclick = fim;
  (async function loop() { while (on) { try { const v = await detectar(vid); if (v) { fim(); toast("Código lido: " + v); buscarIsbn(v); return; } } catch (e) { } await new Promise(r => setTimeout(r, 350)); } })();
}

/* ---------- ações ---------- */
Object.assign(ACT, {
  abrirLivro: el => { S.lv = "livro"; S.id = el.dataset.v; S.btab = "resumo"; render(); window.scrollTo(0, 0); },
  voltarLista: () => { S.lv = "lista"; render(); },
  btab: el => { S.btab = el.dataset.v; render(); },
  fStatus: el => { S.bf = el.dataset.v; render(); },
  fTipo: el => { S.bt = el.dataset.v; render(); },
  novoLivro: () => { S.form = novoLivro(); S.lv = "form"; render(); window.scrollTo(0, 0); },
  editar: () => { S.form = JSON.parse(JSON.stringify(getBook(S.id))); S.lv = "form"; render(); window.scrollTo(0, 0); },
  cancelarForm: () => { if (getBook(S.form.id)) { S.lv = "livro"; S.id = S.form.id; } else S.lv = "lista"; render(); },
  salvarForm: async () => {
    if (!S.form.titulo.trim()) { toast("Informe ao menos o título."); return; }
    S.form.criado = S.form.criado || Date.now(); await saveBook(S.form); toast("Livro salvo."); S.lv = "livro"; S.id = S.form.id; S.btab = "resumo"; render(); window.scrollTo(0, 0);
  },
  excluirLivro: () => { const b = getBook(S.id); confirma("Excluir “" + b.titulo + "” e todos os grifos? As sessões de leitura registradas continuam no histórico de tempo. Isto não pode ser desfeito.", async () => { await delBook(b.id); S.lv = "lista"; render(); toast("Livro excluído."); }); },
  iniciarLeitura: () => {
    const b = getBook(S.id), p = presetAtual();
    const m = modal('<h2>Como quer ler?</h2><p class="small muted">' + esc(b.titulo) + '</p><button class="btn block" id="mL">⏱ Cronômetro livre</button><button class="btn block plain" id="mP">🍅 Pomodoro (' + p.foco + " min de foco, " + p.pausa + ' min de pausa)</button><button class="btn block ghost" id="mC">Cancelar</button>');
    const ir = modo => { m.remove(); iniciarTimer({ act: actLeitura().id, bookId: b.id, mode: modo }); };
    $("#mL", m).onclick = () => ir("livre"); $("#mP", m).onclick = () => ir("pomo"); $("#mC", m).onclick = () => m.remove();
  },
  sessaoLivro: () => dlgSessao({ act: actLeitura().id, bookId: S.id, pIni: (getBook(S.id) || {}).paginaAtual || "" }, { novo: true, titulo: "Registrar leitura" }),
  novoGrifo: () => {
    const b = getBook(S.id);
    const m = modal('<h2>Novo trecho</h2><label class="f">Trecho<textarea id="gT"></textarea></label><label class="f">Local (página/posição)<input id="gL"></label><label class="f">Minha nota<textarea id="gN"></textarea></label><div class="btnrow"><button class="btn" id="gOk">Salvar</button><button class="btn ghost" id="gNo">Cancelar</button></div>');
    $("#gNo", m).onclick = () => m.remove();
    $("#gOk", m).onclick = async () => { const x = $("#gT", m).value.trim(); if (!x) return; b.grifos = b.grifos || []; b.grifos.push({ id: uid(), texto: x, nota: $("#gN", m).value.trim(), local: $("#gL", m).value.trim(), data: hoje() }); await saveBook(b); m.remove(); render(); };
  },
  delGrifo: el => confirma("Excluir este trecho?", async () => { const b = getBook(S.id); b.grifos = b.grifos.filter(g => g.id !== el.dataset.v); await saveBook(b); render(); }),
  copiarVanc: async () => {
    const txt = vancouver(getBook(S.id));
    try { await navigator.clipboard.writeText(txt); toast("Citação copiada."); } catch (_) { const r = document.createRange(); r.selectNodeContents($("#vancTxt")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Texto selecionado: toque e segure para copiar."); }
  },
  imprimirLivro: () => imprimir(htmlResenha(getBook(S.id))),
  imprimirLista: () => imprimirLista(),
  fotoCapa: () => escolherArquivo("image/*", async f => { try { S.form.capa = await reduzirImagem(f); render(); } catch (_) { toast("Não consegui abrir a imagem."); } }, false),
  tiraCapa: () => { S.form.capa = ""; render(); },
  scanLive: () => scanLive(), scanFoto: () => scanFoto(),
  buscarIsbn: () => buscarIsbn($("#isbnQuick").value)
});
Object.assign(CHG, { bsort: el => { S.bsort = el.value; render(); } });
