"use strict";
/* ============ menu "Mais": atividades, pomodoro, dados, manual, sobre ============ */
const VERSAO = "1.0";
const CORES = [1, 2, 3, 4, 5, 6, 7, 8];
const DIAS_DOM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function vMais() {
  const m = S.mais;
  if (m === "atividades") return vAtividades();
  if (m === "pomo") return vPomo();
  if (m === "dados") return vDados();
  if (m === "manual") return vManual();
  if (m === "sobre") return vSobre();
  const item = (ic, t, d, v) => '<button class="card menu" data-act="maisIr" data-v="' + v + '"><span class="i">' + ic + '</span><span><b>' + t + '</b><br><span class="muted small">' + d + "</span></span><span class=\"muted\">›</span></button>";
  return topo("⋯ Mais", "Ajustes, dados e ajuda") + "<main>" +
    item("🎯", "Atividades e metas", "Anestesia, cardiologia, filosofia… crie as suas e defina metas por dia da semana", "atividades") +
    item("🍅", "Tempos de foco e pausa", "Pomodoro: quanto estudar, quanto descansar, avisos sonoros", "pomo") +
    item("💾", "Dados, backup e Excel", "Exportar, importar, trazer dos apps antigos, Kindle", "dados") +
    item("📖", "Manual de uso", "Passo a passo, dicas e perguntas frequentes", "manual") +
    item("ℹ️", "Sobre e atualização", "Versão, instalar no celular, apagar dados", "sobre") + "</main>";
}
const subTopo = (t, s) => topo(t, s || "", "", "maisVolta");

/* ---------- atividades e metas ---------- */
function vAtividades() {
  if (!S.draft) S.draft = JSON.parse(JSON.stringify(atividades()));
  let h = subTopo("🎯 Atividades e metas", "Metas em minutos por dia da semana") + '<main><p class="small muted">A <b>meta</b> é o tempo que você quer dedicar naquele dia. O <b>mínimo</b> é o que já conta o dia como cumprido (ex.: 15 min). Dias com meta 0 ficam livres.</p>';
  S.draft.forEach((a, i) => {
    h += '<div class="card" style="border-left:6px solid ' + corVar(a) + '"><label class="f">Nome<input data-chg="actf" data-i="' + i + '" data-f="nome" value="' + esc(a.nome) + '" maxlength="30"></label>' +
      '<div class="swatches">' + CORES.map(c => '<button class="sw ' + (a.cor === c ? "on" : "") + '" style="background:var(--c' + c + ')" data-act="actCor" data-i="' + i + '" data-v="' + c + '" aria-label="cor ' + c + '"></button>').join("") + "</div>" +
      '<div class="sec">Meta por dia (minutos)</div><div class="grid-set">' + DIAS_DOM.map((n, d) => '<div><label>' + n + '</label><input type="number" min="0" step="5" inputmode="numeric" data-chg="actDia" data-i="' + i + '" data-d="' + d + '" value="' + num(a.dias[d]) + '"></div>').join("") + "</div>" +
      '<label class="f">Mínimo para contar o dia (min)<input type="number" min="1" step="5" inputmode="numeric" data-chg="actf" data-i="' + i + '" data-f="min" value="' + num(a.min) + '"></label>' +
      '<div class="switch"><span>Ligada a livros (mostra a escolha do livro)</span><input type="checkbox" data-chg="actChk" data-i="' + i + '" data-f="livro" ' + (a.livro ? "checked" : "") + "></div>" +
      '<div class="switch"><span>Ativa (aparece na tela Hoje)</span><input type="checkbox" data-chg="actChk" data-i="' + i + '" data-f="ativa" ' + (a.ativa !== false ? "checked" : "") + "></div>" +
      '<div class="btnrow"><button class="btn sm danger" data-act="actDel" data-i="' + i + '">Remover</button></div></div>';
  });
  h += '<div class="btnrow"><button class="btn ghost" data-act="actNova">＋ Nova atividade</button></div><div style="height:12px"></div><button class="btn block" data-act="actSalva">Salvar atividades e metas</button><p class="small muted">Atividades removidas continuam aparecendo nos relatórios antigos. Para escondê-las sem perder histórico, desmarque “Ativa”.</p></main>';
  return h;
}

/* ---------- pomodoro ---------- */
function vPomo() {
  const c = cfg(), sw = (f, t, d) => '<div class="switch"><span>' + t + (d ? '<br><span class="small muted">' + d + "</span>" : "") + '</span><input type="checkbox" data-chg="cfgChk" data-f="' + f + '" ' + (c[f] ? "checked" : "") + "></div>";
  let h = subTopo("🍅 Tempos de foco e pausa", "Estilo pomodoro") + '<main><p class="small muted">No pomodoro você estuda por um tempo fixo (<b>foco</b>), descansa um pouco (<b>pausa</b>) e, depois de alguns ciclos, faz uma <b>pausa longa</b>. Crie quantos modelos quiser e escolha o que usar em cada dia.</p>';
  c.presets.forEach((p, i) => {
    h += '<div class="card ' + (c.presetAtual === p.id ? "sel" : "") + '"><div class="row between"><label class="f grow" style="margin:0">Nome do modelo<input data-chg="preF" data-i="' + i + '" data-f="nome" value="' + esc(p.nome) + '" maxlength="30"></label></div>' +
      '<div class="grid2"><label class="f">Foco (min)<input type="number" min="1" inputmode="numeric" data-chg="preF" data-i="' + i + '" data-f="foco" value="' + p.foco + '"></label><label class="f">Pausa curta (min)<input type="number" min="1" inputmode="numeric" data-chg="preF" data-i="' + i + '" data-f="pausa" value="' + p.pausa + '"></label></div>' +
      '<div class="grid2"><label class="f">Pausa longa (min)<input type="number" min="1" inputmode="numeric" data-chg="preF" data-i="' + i + '" data-f="longa" value="' + p.longa + '"></label><label class="f">Pausa longa a cada (focos)<input type="number" min="2" inputmode="numeric" data-chg="preF" data-i="' + i + '" data-f="ciclos" value="' + p.ciclos + '"></label></div>' +
      '<div class="btnrow">' + (c.presetAtual === p.id ? '<span class="tag">✓ Em uso</span>' : '<button class="btn sm" data-act="preUsa" data-v="' + p.id + '">Usar este</button>') + (c.presets.length > 1 ? '<button class="btn sm danger" data-act="preDel" data-v="' + p.id + '">Remover</button>' : "") + "</div></div>";
  });
  h += '<div class="btnrow"><button class="btn ghost" data-act="preNovo">＋ Novo modelo</button></div>';
  h += '<div class="card"><h2>Comportamento</h2>' +
    '<label class="f">Modo inicial ao abrir o app<select data-chg="cfgSel" data-f="modoPadrao">' + [["livre", "Cronômetro livre"], ["pomo", "Pomodoro"], ["dez", "Só 10 minutos"]].map(x => '<option value="' + x[0] + '" ' + (c.modoPadrao === x[0] ? "selected" : "") + ">" + x[1] + "</option>").join("") + "</select></label>" +
    sw("autoPausa", "Iniciar a pausa automaticamente", "Ao acabar o foco, a pausa já começa a contar.") + sw("autoFoco", "Iniciar o próximo foco automaticamente", "Ao acabar a pausa, o foco recomeça sozinho.") +
    sw("som", "Som de aviso") + sw("vibrar", "Vibrar no celular") + sw("notificar", "Notificação do sistema", "Pede permissão; funciona melhor com o app instalado.") +
    '<label class="f">Considerar sessão “longa” a partir de (min)<input type="number" min="10" inputmode="numeric" data-chg="cfgNum" data-f="limiteLongo" value="' + c.limiteLongo + '"></label><p class="small muted" style="margin:4px 0 0">Em sessões longas, o registro abre um campo grande para o resumo dos pontos importantes, dúvidas e reflexão.</p>' +
    '<div class="btnrow"><button class="btn sm ghost" data-act="testaAlerta">🔔 Testar aviso</button></div></div></main>';
  return h;
}

/* ---------- dados: backup, Excel, importações ---------- */
function vDados() {
  const sec = (t, d, bt) => '<div class="card"><h2>' + t + '</h2><p class="small muted">' + d + '</p><div class="btnrow">' + bt + "</div></div>";
  return subTopo("💾 Dados, backup e Excel", "Tudo fica só neste aparelho") + "<main>" +
    sec("Backup completo", "Guarda tudo (livros, sessões, metas, agenda, ajustes) em um arquivo. Faça de vez em quando e guarde no Google Drive. Para trocar de celular, importe o arquivo no novo.", '<button class="btn" data-act="bkExp">⬇ Exportar backup</button><button class="btn ghost" data-act="bkImp">⬆ Importar backup</button>') +
    sec("Excel", "Planilha com todo o histórico (sessões, dias, resumo) ou com a biblioteca de livros.", '<button class="btn" data-act="xlsHist">📗 Todo o histórico</button><button class="btn plain" data-act="xlsLivros">📚 Livros e grifos</button><button class="btn ghost" data-act="xlsImp">⬆ Importar Excel de livros</button>') +
    sec("Trazer dos aplicativos antigos", "<b>Diário de Leituras:</b> no app antigo, exporte o Excel e importe aqui (“Importar Excel de livros”). <b>Diário de Foco:</b> no app antigo, use o botão de exportar para migração e importe o arquivo aqui.", '<button class="btn plain" data-act="focoImp">⬆ Importar do Diário de Foco</button>') +
    sec("Kindle e Readwise", "Importe os grifos de <i>My Clippings.txt</i> (Kindle) ou o CSV exportado do Readwise. Livros novos são criados automaticamente.", '<button class="btn plain" data-act="kinImp">⬆ Importar grifos</button>') +
    sec("Relatórios", "Para o relatório de um período, use a aba Relatórios.", '<button class="btn ghost" data-act="irRel">Abrir relatórios</button>') + "</main>";
}
function exportarBackup() {
  const kv = {}; Object.keys(D).forEach(k => { if (k !== "timer") kv[k] = D[k]; });
  const j = JSON.stringify({ app: "diario-foco-leitura", versao: 1, em: new Date().toISOString(), kv: kv, livros: BOOKS });
  salvarArquivo("backup-diario-" + hoje() + ".json", new Blob([j], { type: "application/json" }));
}
async function importarBackup(f) {
  let j; try { j = JSON.parse(await lerTexto(f)); } catch (e) { toast("Arquivo inválido."); return; }
  if (j.app !== "diario-foco-leitura") { toast("Este não é um backup deste app."); return; }
  confirma("Importar o backup? Dados com a mesma identificação serão substituídos; o restante é mantido.", async () => {
    for (const k in j.kv) { D[k] = j.kv[k]; await DB.put("kv", { k: k, v: j.kv[k] }); }
    for (const b of (j.livros || [])) await saveBook(b);
    _v++; render(); toast("Backup importado.");
  }, "Importar");
}
const COLS_LIVROS = ["id", "tipo", "status", "titulo", "subtitulo", "autores", "edicao", "local", "editora", "ano", "paginas", "isbn", "idioma", "palavrasPagina", "paginaAtual", "avaliacao", "sobreAutor", "personagens", "trama", "ideiaAutor", "resumo", "meuResumo", "vancouver", "tempo_total_min"];
function exportarXlsxLivros() {
  const wb = XLSX.utils.book_new();
  const L = BOOKS.map(b => { const o = {}; COLS_LIVROS.forEach(c => { o[c] = c === "vancouver" ? vancouver(b) : c === "tempo_total_min" ? statsLivro(b).min : (b[c] == null ? "" : b[c]); }); return o; });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(L, { header: COLS_LIVROS }), "Livros");
  const R = []; BOOKS.forEach(b => sessLivro(b.id).forEach(s => R.push({ livro_id: b.id, titulo: b.titulo, id: s.id, data: s.data, hora_inicial: s.ini || "", hora_final: s.fim || "", minutos: num(s.min), pag_inicial: s.pIni || "", pag_final: s.pFim || "", resumo: s.resumo || "", reflexao: s.reflexao || "" })));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(R, { header: ["livro_id", "titulo", "id", "data", "hora_inicial", "hora_final", "minutos", "pag_inicial", "pag_final", "resumo", "reflexao"] }), "Leituras");
  const G = []; BOOKS.forEach(b => (b.grifos || []).forEach(g => G.push({ livro_id: b.id, titulo: b.titulo, id: g.id, texto: g.texto, nota: g.nota || "", local: g.local || "", data: g.data || "" })));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(G, { header: ["livro_id", "titulo", "id", "texto", "nota", "local", "data"] }), "Grifos");
  salvarArquivo("livros-" + hoje() + ".xlsx", new Blob([XLSX.write(wb, { bookType: "xlsx", type: "array" })], { type: "application/octet-stream" }));
}
const dataIso = v => { if (v == null || v === "") return ""; if (typeof v === "number") { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); } const s = String(v).trim(); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); return m ? m[3] + "-" + pad(+m[2]) + "-" + pad(+m[1]) : s; };
const horaTxt = v => { if (typeof v === "number" && v < 1) { const m = Math.round(v * 1440); return pad(Math.floor(m / 60)) + ":" + pad(m % 60); } return String(v == null ? "" : v).slice(0, 5); };
async function importarXlsxLivros(f) {
  try {
    const wb = XLSX.read(await lerBuf(f), { type: "array" }), rows = n => wb.Sheets[n] ? XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: "" }) : [];
    const L = rows("Livros"); if (!L.length) { toast("Não achei a aba “Livros” nesta planilha."); return; }
    let nb = 0, ns = 0, ng = 0; const mapa = {};
    for (const r of L) {
      const ex = BOOKS.find(b => b.id === String(r.id)) || BOOKS.find(b => norm(b.titulo) === norm(r.titulo) && norm(b.autores) === norm(r.autores));
      const b = ex || novoLivro({ id: String(r.id || uid()) });
      COLS_LIVROS.forEach(c => { if (c === "id" || c === "vancouver" || c === "tempo_total_min") return; if (r[c] !== "" && r[c] != null) b[c] = (c === "ano" || c === "paginas") ? String(r[c]) : r[c]; });
      b.grifos = b.grifos || []; mapa[String(r.id)] = b; if (!ex) nb++; await saveBook(b);
    }
    for (const r of rows("Leituras")) {
      const b = mapa[String(r.livro_id)]; if (!b) continue; const id = String(r.id || uid());
      if (D["s_" + id]) continue;
      D["s_" + id] = { act: actLeitura().id, data: dataIso(r.data), ini: horaTxt(r.hora_inicial), fim: horaTxt(r.hora_final), min: num(r.minutos), pIni: r.pag_inicial, pFim: r.pag_final, bookId: b.id, resumo: r.resumo || "", reflexao: r.reflexao || "", revisar: "", foco: 0 };
      await DB.put("kv", { k: "s_" + id, v: D["s_" + id] }); ns++;
    }
    for (const r of rows("Grifos")) {
      const b = mapa[String(r.livro_id)]; if (!b || !r.texto) continue;
      if (b.grifos.some(g => g.texto === r.texto)) continue;
      b.grifos.push({ id: String(r.id || uid()), texto: String(r.texto), nota: String(r.nota || ""), local: String(r.local || ""), data: dataIso(r.data) }); ng++;
    }
    for (const k in mapa) await saveBook(mapa[k]);
    _v++; render(); toast("Importado: " + nb + " livro(s) novo(s), " + ns + " leitura(s), " + ng + " grifo(s).");
  } catch (e) { toast("Não consegui ler esta planilha: " + e.message); }
}
/* migração do Diário de Foco: arquivo JSON {app:"foco-estudo", docs:{...}} ou o mapa de chaves direto */
const MIGRA_ACT = { clinico: "anestesia", faculdade: "filosofia" };
async function importarFoco(txt) {
  let j; try { j = JSON.parse(txt); } catch (e) { toast("O texto não é válido. Copie de novo no app antigo."); return; }
  const docs = j.docs || j; let ns = 0, no = 0;
  const grava = async (k, v) => { D[k] = v; await DB.put("kv", { k: k, v: v }); };
  for (const k of Object.keys(docs)) {
    const v = docs[k];
    if (k.indexOf("s_") === 0 && v && v.date) {
      if (D[k]) continue;
      await grava(k, { act: MIGRA_ACT[v.act] || v.act, data: v.date, ini: v.start || "", fim: "", min: num(v.min), pIni: "", pFim: "", pags: v.pages || "", bookId: "", resumo: v.note || "", revisar: "", reflexao: "", foco: v.focus || 0 }); ns++;
    } else if (/^(o_|g_|r_|m_)/.test(k)) { if (!D[k]) { const c = JSON.parse(JSON.stringify(v)); if (c && c.goals) { Object.keys(MIGRA_ACT).forEach(o => { if (c.goals[o] != null) { c.goals[MIGRA_ACT[o]] = c.goals[o]; delete c.goals[o]; } }); } await grava(k, c); no++; } }
  }
  const st = docs.settings2 || {};
  if (Object.keys(st).length && !D.atividades) {
    const l = JSON.parse(JSON.stringify(atividades()));
    l.forEach(a => { const u = st[a.id]; if (u) { if (Array.isArray(u.dias) && u.dias.length === 7) a.dias = u.dias.map(Number); if (u.min != null) a.min = Number(u.min); } });
    await grava("atividades", { lista: l });
  }
  const ag = docs.agenda, arr = Array.isArray(ag) ? ag : (ag && (ag.items || ag.list || ag.lista || ag.blocos)) || null;
  if (arr && arr.length && !D.agenda) await grava("agenda", { blocos: arr.map(b => ({ id: b.id || uid(), nome: b.t || b.nome || "", ini: b.ini || "", fim: b.fim || "", dias: b.dias || [], data: b.date || b.data || "" })) });
  _v++; render(); toast("Diário de Foco importado: " + ns + " registro(s), " + no + " ajuste(s)/metas/revisões.");
}

/* ---------- manual dentro do app ---------- */
const MANUAL = [
  ["1. Primeiros passos", "<p>O app tem 5 abas na barra de baixo: <b>Hoje</b> (cronômetro e metas), <b>Livros</b> (sua biblioteca), <b>Agenda</b>, <b>Relatórios</b> e <b>Mais</b> (ajustes).</p><ol><li>Abra <b>Mais → Atividades e metas</b> e confira suas atividades e metas por dia.</li><li>Em <b>Mais → Tempos de foco e pausa</b> escolha o pomodoro que preferir.</li><li>Vá em <b>Hoje</b>, toque na atividade e em <b>Iniciar</b>.</li></ol>"],
  ["2. Estudar com o cronômetro", "<p>Em <b>Hoje</b> escolha a atividade (Anestesia, Cardiologia, Filosofia, Leitura…) e o modo: <b>cronômetro livre</b>, <b>pomodoro</b> ou <b>só 10 minutos</b>. Se a atividade for de leitura, escolha o livro.</p><p>O cronômetro continua contando mesmo se você fechar o app ou bloquear a tela. Ao terminar, toque em <b>Finalizar</b>: abre o registro com tempo e horário já preenchidos.</p>"],
  ["3. Pomodoro e pausas", "<p>No pomodoro, o app avisa o fim do foco, inicia a pausa e, a cada certo número de focos, sugere uma pausa longa. Você pode pular a pausa. O relatório separa <b>tempo de foco</b> do tempo de pausa; só o foco entra nas horas estudadas.</p>"],
  ["4. Registro e resumo dos pontos importantes", "<p>Ao finalizar, anote o que aprendeu. Em estudos curtos aparece um campo menor. Quando o tempo é longo (a partir do limite definido em <b>Tempos de foco</b>) o campo fica <b>grande</b>, com espaços para <b>resumo dos pontos importantes</b>, <b>para revisar/dúvidas</b> e <b>reflexão</b>. Toque em “＋ Campos completos” se quiser o formato completo em qualquer sessão.</p>"],
  ["5. Registro manual", "<p>Esqueceu de ligar o cronômetro? Em <b>Hoje → Registrar manualmente</b> informe atividade, data, horário e minutos. Serve também para lançar estudo de dias anteriores.</p>"],
  ["6. Feriados e dias diferentes", "<p>Em feriado, folga ou plantão atípico, toque em <b>Ajustar metas de hoje</b> (ou na Agenda → Ajustar metas do dia). Defina minutos por atividade, ou use “Zerar todas”, “Metade” e “Voltar ao normal”. O ajuste vale só para aquele dia e não quebra sua sequência.</p>"],
  ["7. Livros", "<p>Na aba <b>Livros</b> cadastre livros físicos e digitais, com ISBN por código de barras (câmera), capa, citação <b>Vancouver</b> automática, resumos, grifos e avaliação. Dentro do livro, <b>Iniciar leitura</b> abre o cronômetro; o tempo aparece no livro e nos relatórios. Importe grifos do Kindle em <b>Mais → Dados</b>.</p>"],
  ["8. Agenda", "<p>Veja a semana, os feriados e seus compromissos fixos (plantões, aulas). Toque em <b>＋ Compromisso</b> para criar um evento <b>só em um dia</b> ou <b>toda semana</b> nos dias que escolher. A agenda também aparece resumida na tela Hoje.</p>"],
  ["9. Relatórios por dia, semana e mês", "<p>Em <b>Relatórios</b> escolha Dia, Semana, Mês ou Período livre e navegue com ‹ ›. Veja o total de horas e minutos, o tempo <b>por atividade</b>, gráfico por dia e calendário do mês. Use os botões de filtro para ver só uma atividade.</p><p>Botões: <b>Excel</b> (resumo, dias e sessões com anotações), <b>Relatório/PDF</b> (para imprimir ou salvar como PDF) e <b>Copiar resumo</b>.</p>"],
  ["10. Excel, backup e outro aparelho", "<p>Em <b>Mais → Dados</b> faça o <b>backup completo</b> de vez em quando e guarde no Drive. Para trocar de celular, instale o app no novo e importe o backup. Os dados ficam apenas no aparelho; se limpar os dados do navegador sem backup, eles se perdem.</p>"],
  ["11. Dúvidas frequentes", "<ul><li><b>O cronômetro parou?</b> Não: ele guarda a hora de início. Abra o app e verá o tempo correto.</li><li><b>Não tocou o alarme?</b> Navegadores limitam som com a tela bloqueada. Ative vibração e notificação em Tempos de foco e instale o app.</li><li><b>Como atualizar?</b> Mais → Sobre → Atualizar o app.</li><li><b>Apaguei sem querer.</b> Importe o último backup.</li></ul>"]
];
function vManual() {
  return subTopo("📖 Manual de uso", "Toque em cada tópico") + "<main>" + MANUAL.map((m, i) => '<details class="man" ' + (i === 0 ? "open" : "") + "><summary>" + m[0] + '</summary><div class="b">' + m[1] + "</div></details>").join("") + "</main>";
}

/* ---------- sobre ---------- */
function vSobre() {
  return subTopo("ℹ️ Sobre", "Diário de Foco e Leitura · versão " + VERSAO) + '<main><div class="card"><h2>Instalar no celular</h2><p class="small">No Chrome do Android: menu ⋮ → <b>Instalar app</b> (ou “Adicionar à tela inicial”). Ele abre em tela cheia e funciona sem internet.</p></div>' +
    '<div class="card"><h2>Armazenamento</h2><p class="small muted">Seus dados ficam só neste aparelho (' + (DB.ok ? "armazenamento do navegador ativo" : "ATENÇÃO: modo temporário, os dados serão perdidos ao fechar") + "). Faça backup regularmente.</p>" + '<div class="btnrow"><button class="btn" data-act="bkExp">⬇ Backup agora</button></div></div>' +
    '<div class="card"><h2>Atualizar o app</h2><p class="small muted">Se publicou uma versão nova no GitHub e ela não apareceu, toque abaixo. Seus dados não são apagados.</p><div class="btnrow"><button class="btn plain" data-act="atualizar">🔄 Atualizar o app</button></div></div>' +
    '<div class="card"><h2>Apagar tudo</h2><p class="small muted">Remove livros, sessões, metas e agenda deste aparelho. Faça backup antes.</p><div class="btnrow"><button class="btn danger" data-act="apagaTudo">🗑 Apagar todos os dados</button></div></div></main>';
}

/* ---------- ações ---------- */
function salvarCfg(f, v) { const c = JSON.parse(JSON.stringify(cfg())); c[f] = v; put("config", c, true); }
function salvarPre(fn) { const c = JSON.parse(JSON.stringify(cfg())); fn(c); put("config", c); }
Object.assign(ACT, {
  irMais: el => { S.tab = "mais"; S.mais = (el && el.dataset && el.dataset.v) || "menu"; render(); window.scrollTo(0, 0); },
  maisIr: el => { S.mais = el.dataset.v; S.draft = null; render(); window.scrollTo(0, 0); },
  maisVolta: () => { S.mais = "menu"; S.draft = null; render(); window.scrollTo(0, 0); },
  actCor: el => { S.draft[+el.dataset.i].cor = +el.dataset.v; render(); },
  actNova: () => { S.draft.push({ id: "a" + uid(), nome: "Nova atividade", cor: (S.draft.length % 8) + 1, livro: false, ativa: true, dias: [0, 0, 0, 0, 0, 0, 0], min: 15 }); render(); },
  actDel: el => confirma("Remover esta atividade? Os registros antigos continuam nos relatórios.", () => { S.draft.splice(+el.dataset.i, 1); render(); }, "Remover"),
  actSalva: () => { if (!S.draft.length) { toast("Mantenha ao menos uma atividade."); return; } if (S.draft.some(a => !a.nome.trim())) { toast("Toda atividade precisa de nome."); return; } const l = S.draft; S.draft = null; S.mais = "menu"; put("atividades", { lista: l }); toast("Atividades e metas salvas."); },
  preUsa: el => salvarCfg("presetAtual", el.dataset.v) || render(),
  preDel: el => salvarPre(c => { c.presets = c.presets.filter(p => p.id !== el.dataset.v); if (!c.presets.find(p => p.id === c.presetAtual)) c.presetAtual = c.presets[0].id; }),
  preNovo: () => salvarPre(c => { c.presets.push({ id: "p" + uid(), nome: "Meu modelo", foco: 30, pausa: 5, longa: 15, ciclos: 4 }); }),
  testaAlerta: () => { desbloquearAudio(); if (cfg().notificar && "Notification" in window && Notification.permission === "default") Notification.requestPermission(); alertar("Aviso de teste: tudo certo!"); },
  bkExp: exportarBackup,
  bkImp: () => escolherArquivo(".json,application/json", importarBackup),
  xlsHist: () => { const ds = Object.keys(porData()).sort(); if (!ds.length) { toast("Ainda não há registros."); return; } S.rep = { tipo: "per", off: 0, ini: ds[0], fim: hoje(), filtro: [] }; xlsxRelatorio(); },
  xlsLivros: () => { if (!BOOKS.length) { toast("Nenhum livro cadastrado."); return; } exportarXlsxLivros(); },
  xlsImp: () => escolherArquivo(".xlsx,.xls", importarXlsxLivros),
  focoImp: () => {
    const m = modal('<h2>Importar do Diário de Foco</h2><p class="small muted">No app antigo: aba Semana → <b>Exportar para o novo app</b> → Copiar. Cole o texto aqui.</p><textarea id="fT" rows="6" placeholder="Cole aqui o texto copiado"></textarea><div class="btnrow"><button class="btn" id="fOk">Importar texto colado</button><button class="btn plain" id="fArq">Escolher arquivo…</button><button class="btn ghost" id="fNo">Cancelar</button></div>');
    $("#fNo", m).onclick = () => m.remove();
    $("#fOk", m).onclick = () => { const t = $("#fT", m).value.trim(); if (!t) { toast("Cole o texto primeiro."); return; } m.remove(); importarFoco(t); };
    $("#fArq", m).onclick = () => escolherArquivo(".json,application/json,.txt", async f => { m.remove(); importarFoco(await lerTexto(f)); });
  },
  kinImp: () => escolherArquivo(".txt,.csv", importarKindle),
  atualizar: async () => { try { const rs = await navigator.serviceWorker.getRegistrations(); for (const r of rs) await r.unregister(); const ks = await caches.keys(); for (const k of ks) await caches.delete(k); } catch (e) { } toast("Atualizando…"); setTimeout(() => location.reload(), 600); },
  apagaTudo: () => confirma("Apagar TODOS os dados deste aparelho? Isto não pode ser desfeito.", () => confirma("Tem certeza absoluta? Sem backup, não há como recuperar.", async () => { await apagarTudo(); S.mais = "menu"; render(); toast("Dados apagados."); }, "Apagar tudo"), "Continuar")
});
Object.assign(CHG, {
  actf: el => { const a = S.draft[+el.dataset.i]; a[el.dataset.f] = el.dataset.f === "min" ? Math.max(1, num(el.value)) : el.value; },
  actDia: el => { S.draft[+el.dataset.i].dias[+el.dataset.d] = Math.max(0, num(el.value)); },
  actChk: el => { S.draft[+el.dataset.i][el.dataset.f] = el.checked; },
  preF: el => salvarPre(c => { const p = c.presets[+el.dataset.i], f = el.dataset.f; p[f] = f === "nome" ? el.value : Math.max(1, Math.round(num(el.value)) || 1); }),
  cfgChk: el => { if (el.dataset.f === "notificar" && el.checked && "Notification" in window && Notification.permission === "default") Notification.requestPermission(); salvarCfg(el.dataset.f, el.checked); },
  cfgSel: el => salvarCfg(el.dataset.f, el.value),
  cfgNum: el => salvarCfg(el.dataset.f, Math.max(10, num(el.value) || 45))
});
