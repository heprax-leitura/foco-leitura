"use strict";
/* ============ relatórios: tempo por dia, semana, mês ou período ============ */
function periodo() {
  const r = S.rep, h = new Date(); let ini, fim, titulo;
  if (r.tipo === "dia") { ini = fim = addDays(h, r.off); titulo = r.off === 0 ? "Hoje" : r.off === -1 ? "Ontem" : DIAS[ini.getDay()] + ", " + fmtData(ymd(ini)); }
  else if (r.tipo === "sem") { ini = addDays(mondayOf(h), r.off * 7); fim = addDays(ini, 6); titulo = (r.off === 0 ? "Esta semana" : "Semana") + " · " + fmtData(ymd(ini)).slice(0, 5) + " a " + fmtData(ymd(fim)).slice(0, 5); }
  else if (r.tipo === "mes") { ini = new Date(h.getFullYear(), h.getMonth() + r.off, 1); fim = new Date(ini.getFullYear(), ini.getMonth() + 1, 0); titulo = MESES[ini.getMonth()][0].toUpperCase() + MESES[ini.getMonth()].slice(1) + " de " + ini.getFullYear(); }
  else {
    ini = r.ini ? parse(r.ini) : addDays(h, -29); fim = r.fim ? parse(r.fim) : h; if (fim < ini) fim = ini;
    titulo = fmtData(ymd(ini)) + " a " + fmtData(ymd(fim));
  }
  return { ini: ini, fim: fim, titulo: titulo, dias: Math.round((fim - ini) / 864e5) + 1 };
}
function dadosPeriodo() {
  const p = periodo(), f = S.rep.filtro || [], ok = a => !f.length || f.includes(a);
  const lista = [], porDia = {}, porAct = {}; let total = 0, pags = 0;
  for (let i = 0; i < p.dias; i++) {
    const d = addDays(p.ini, i), k = ymd(d), t = { total: 0, por: {} };
    (porData()[k] || []).forEach(s => { if (!ok(s.act)) return; const m = num(s.min); t.total += m; t.por[s.act] = (t.por[s.act] || 0) + m; porAct[s.act] = (porAct[s.act] || 0) + m; total += m; pags += paginasDe(s); lista.push(s); });
    porDia[k] = t;
  }
  lista.sort((a, b) => ((a.data || "") + (a.ini || "")).localeCompare((b.data || "") + (b.ini || "")));
  const diasComEstudo = Object.values(porDia).filter(t => t.total > 0).length;
  let cumpridos = 0, comMeta = 0;
  for (let i = 0; i < p.dias; i++) { const d = addDays(p.ini, i); if (d > new Date()) break; const st = statusDia(d); if (st !== "livre") { comMeta++; if (st === "ok") cumpridos++; } }
  return { p: p, lista: lista, porDia: porDia, porAct: porAct, total: total, pags: pags, diasComEstudo: diasComEstudo, cumpridos: cumpridos, comMeta: comMeta };
}
function actsRelatorio(R) {
  const ids = Object.keys(R.porAct), conhecidas = atividades().map(a => a.id);
  return conhecidas.concat(ids.filter(i => !conhecidas.includes(i))).filter(i => R.porAct[i] > 0).map(actById).sort((a, b) => R.porAct[b.id] - R.porAct[a.id]);
}
function vRel() {
  const r = S.rep, R = dadosPeriodo(), as = actsRelatorio(R), p = R.p;
  let h = topo("📊 Relatórios", "Quanto tempo você dedicou, por dia, semana ou mês");
  h += "<main>";
  h += '<div class="chips">' + [["dia", "Dia"], ["sem", "Semana"], ["mes", "Mês"], ["per", "Período"]].map(x => '<button class="chip acc ' + (r.tipo === x[0] ? "on" : "") + '" data-act="repTipo" data-v="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>";
  if (r.tipo === "per") h += '<div class="grid2"><label class="f">De<input type="date" data-chg="repIni" value="' + ymd(p.ini) + '"></label><label class="f">Até<input type="date" data-chg="repFim" value="' + ymd(p.fim) + '"></label></div>';
  else h += '<div class="row between"><button class="btn sm ghost" data-act="repOff" data-v="-1">‹</button><b>' + esc(p.titulo) + '</b><button class="btn sm ghost" data-act="repOff" data-v="1" ' + (r.off >= 0 ? "disabled" : "") + ">›</button></div>";
  h += '<div class="chips wrap" style="margin-top:8px"><button class="chip ' + (!(r.filtro || []).length ? "on" : "") + '" data-act="repAll">Todas</button>' + atividades().map(a => '<button class="chip ' + ((r.filtro || []).includes(a.id) ? "on" : "") + '" data-act="repFil" data-v="' + esc(a.id) + '">' + dotAct(a) + esc(a.nome) + "</button>").join("") + "</div>";
  /* total */
  h += '<div class="card" style="text-align:center"><div class="muted small">Total no período</div><div style="font-size:38px;font-weight:700;font-family:Georgia,serif">' + (R.total ? fmtMin(R.total) : "0 min") + '</div><div class="small muted">' + fmtHM(R.total) + " h:min · " + R.diasComEstudo + " dia(s) com estudo" + (R.diasComEstudo ? " · média " + fmtMin(R.total / R.diasComEstudo) + "/dia" : "") + (R.pags ? " · " + R.pags + " págs." : "") + (R.comMeta && p.dias > 1 ? " · metas cumpridas em " + R.cumpridos + " de " + R.comMeta + " dias" : "") + "</div></div>";
  /* por atividade */
  h += '<div class="card"><h2>Por atividade</h2>';
  if (!as.length) h += '<p class="muted" style="margin:0">Nada registrado neste período.</p>';
  as.forEach(a => { const v = R.porAct[a.id]; h += '<div class="prog"><div class="top"><span>' + dotAct(a) + esc(a.nome) + "</span><span><b>" + fmtMin(v) + '</b> <span class="muted">(' + Math.round(v / R.total * 100) + "%)</span></span></div>" + '<div class="bar" style="--c:' + corVar(a) + '"><i style="width:' + (v / R.porAct[as[0].id] * 100) + '%"></i></div></div>'; });
  h += "</div>";
  /* gráfico de colunas / calendário */
  if (p.dias > 1 && p.dias <= 31 && r.tipo !== "mes") h += '<div class="card"><h2>Por dia</h2>' + colunas(R) + "</div>";
  if (r.tipo === "mes") h += '<div class="card"><h2>Calendário do mês</h2>' + calendario(R) + '<div class="legend"><span>▢ pouco</span><span>▣ médio</span><span>■ muito</span><span style="color:var(--ok)">▁ metas do dia cumpridas</span></div></div>' + '<div class="card"><h2>Por dia</h2>' + colunas(R) + "</div>";
  if (r.tipo === "per" && p.dias > 31) h += '<div class="card"><h2>Por semana</h2>' + porSemana(R) + "</div>";
  /* ações */
  h += '<div class="card"><h2>Exportar</h2><div class="btnrow"><button class="btn" data-act="repXlsx">📗 Excel</button><button class="btn plain" data-act="repPrint">🖨️ Relatório / PDF</button><button class="btn ghost" data-act="repCopy">📋 Copiar resumo</button></div><p class="small muted" style="margin-bottom:0">O Excel traz resumo, dias e todas as sessões com anotações. No relatório, escolha “Salvar como PDF”.</p></div>';
  /* sessões */
  h += '<div class="card"><h2>Registros do período (' + R.lista.length + ")</h2>" + (R.lista.length ? R.lista.slice().reverse().slice(0, 60).map(s => sessHtml(s, true)).join("") + (R.lista.length > 60 ? '<p class="small muted">Mostrando os 60 mais recentes. O Excel e o relatório trazem todos.</p>' : "") : '<p class="muted" style="margin:0">Nenhum registro.</p>') + "</div>";
  return h + "</main>";
}
function colunas(R) {
  const ks = Object.keys(R.porDia), mx = Math.max(1, ...ks.map(k => R.porDia[k].total)), hk = hoje();
  return '<div class="cols">' + ks.map(k => {
    const t = R.porDia[k], d = parse(k), segs = Object.keys(t.por).map(id => '<span style="height:' + (t.por[id] / mx * 100) + '%;background:' + corVar(actById(id)) + '" title="' + esc(actById(id).nome) + ": " + fmtMin(t.por[id]) + '"></span>').join("");
    return '<div class="col" title="' + fmtData(k) + ": " + fmtMin(t.total) + '"><div class="small" style="height:14px">' + (t.total ? fmtCurto(t.total) : "") + '</div><div class="stack">' + segs + '</div><div class="lb" style="' + (k === hk ? "font-weight:700;color:var(--ink)" : "") + '">' + (ks.length > 14 ? (d.getDate() % 5 === 1 || k === hk ? d.getDate() : "") : DIAS[d.getDay()][0] + d.getDate()) + "</div></div>";
  }).join("") + "</div>" + '<div class="legend">' + actsRelatorio(R).map(a => "<span>" + dotAct(a) + esc(a.nome) + "</span>").join("") + "</div>";
}
function calendario(R) {
  const p = R.p, first = (p.ini.getDay() + 6) % 7, mx = Math.max(1, ...Object.values(R.porDia).map(t => t.total)), hk = hoje();
  let h = '<div class="cal">' + DIAS_SEG.map(n => '<div class="h">' + n[0] + "</div>").join("");
  for (let i = 0; i < first; i++) h += '<div class="cell blank"></div>';
  for (let i = 0; i < p.dias; i++) {
    const d = addDays(p.ini, i), k = ymd(d), t = R.porDia[k], fr = t.total / mx, lv = !t.total ? "" : fr > .66 ? "l3" : fr > .33 ? "l2" : "l1", st = d <= new Date() ? statusDia(d) : "";
    h += '<div class="cell ' + lv + " " + (k === hk ? "today " : "") + (st === "ok" && t.total ? "ok" : "") + '" title="' + fmtData(k) + '"><span>' + d.getDate() + (nomeFeriado(d) ? "★" : "") + "</span><span>" + (t.total ? fmtCurto(t.total) : "") + "</span></div>";
  }
  return h + "</div>";
}
function porSemana(R) {
  const w = {}; Object.keys(R.porDia).forEach(k => { const m = ymd(mondayOf(parse(k))); w[m] = (w[m] || 0) + R.porDia[k].total; });
  return Object.keys(w).sort().map(m => '<div class="line"><span>Semana de ' + fmtData(m).slice(0, 5) + "</span><b>" + fmtMin(w[m]) + "</b></div>").join("");
}

/* ---------- exportações ---------- */
function resumoTexto() {
  const R = dadosPeriodo(), as = actsRelatorio(R);
  return "Diário de Foco e Leitura — " + R.p.titulo + "\nTotal: " + fmtMin(R.total) + " (" + fmtHM(R.total) + " h:min), " + R.diasComEstudo + " dia(s) com estudo\n" +
    as.map(a => "• " + a.nome + ": " + fmtMin(R.porAct[a.id])).join("\n");
}
function xlsxRelatorio() {
  const R = dadosPeriodo(), as = actsRelatorio(R), todas = atividades().filter(a => (R.porAct[a.id] || 0) > 0 || !(S.rep.filtro || []).length && a.ativa !== false);
  const wb = XLSX.utils.book_new();
  const res = [["Período", R.p.titulo], ["Total (min)", R.total], ["Total (h:min)", fmtHM(R.total)], ["Dias com estudo", R.diasComEstudo], ["Média por dia de estudo (min)", R.diasComEstudo ? Math.round(R.total / R.diasComEstudo) : 0], ["Páginas lidas", R.pags], [], ["Atividade", "Minutos", "Horas:min", "% do total"]];
  as.forEach(a => res.push([a.nome, R.porAct[a.id], fmtHM(R.porAct[a.id]), R.total ? Math.round(R.porAct[a.id] / R.total * 1000) / 10 : 0]));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(res), "Resumo");
  const dias = [["Data", "Dia"].concat(todas.map(a => a.nome + " (min)"), ["Total (min)", "Total (h:min)"])];
  Object.keys(R.porDia).forEach(k => { const t = R.porDia[k]; dias.push([fmtData(k), DIAS[parse(k).getDay()]].concat(todas.map(a => t.por[a.id] || 0), [t.total, fmtHM(t.total)])); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dias), "Por dia");
  const ss = [["Data", "Início", "Fim", "Atividade", "Minutos", "Livro", "Pág. inicial", "Pág. final", "Foco (1-5)", "Resumo / pontos importantes", "Para revisar", "Reflexão"]];
  R.lista.forEach(s => { const b = s.bookId && getBook(s.bookId); ss.push([fmtData(s.data), s.ini || "", s.fim || "", actById(s.act).nome, num(s.min), b ? b.titulo : "", s.pIni || "", s.pFim || "", s.foco || "", s.resumo || "", s.revisar || "", s.reflexao || ""]); });
  const ws = XLSX.utils.aoa_to_sheet(ss); ws["!cols"] = [{ wch: 11 }, { wch: 7 }, { wch: 7 }, { wch: 14 }, { wch: 8 }, { wch: 30 }, { wch: 9 }, { wch: 9 }, { wch: 8 }, { wch: 60 }, { wch: 40 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, ws, "Sessões");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  salvarArquivo("relatorio-" + ymd(R.p.ini) + "_a_" + ymd(R.p.fim) + ".xlsx", new Blob([out], { type: "application/octet-stream" }));
  toast("Excel gerado.");
}
function htmlRelatorio() {
  const R = dadosPeriodo(), as = actsRelatorio(R);
  const dias = Object.keys(R.porDia).filter(k => R.porDia[k].total > 0);
  return "<h1>Relatório de estudo e leitura</h1><div class='meta'>" + esc(R.p.titulo) + " — gerado em " + fmtData(hoje()) + "</div>" +
    "<h2>Resumo</h2><p><b>Total:</b> " + fmtMin(R.total) + " (" + fmtHM(R.total) + " h:min) em " + R.diasComEstudo + " dia(s) com estudo" + (R.diasComEstudo ? ", média de " + fmtMin(R.total / R.diasComEstudo) + " por dia de estudo" : "") + "." + (R.pags ? " Páginas lidas: " + R.pags + "." : "") + (R.comMeta && R.p.dias > 1 ? " Metas diárias cumpridas em " + R.cumpridos + " de " + R.comMeta + " dias." : "") + "</p>" +
    "<table><tr><th>Atividade</th><th class='num'>Tempo</th><th class='num'>%</th></tr>" + as.map(a => "<tr><td>" + esc(a.nome) + "</td><td class='num'>" + fmtMin(R.porAct[a.id]) + "</td><td class='num'>" + Math.round(R.porAct[a.id] / R.total * 100) + "%</td></tr>").join("") + "</table>" +
    (dias.length > 1 ? "<h2>Por dia</h2><table><tr><th>Data</th>" + as.map(a => "<th class='num'>" + esc(a.nome) + "</th>").join("") + "<th class='num'>Total</th></tr>" + dias.map(k => "<tr><td>" + fmtDia(k) + "</td>" + as.map(a => "<td class='num'>" + (R.porDia[k].por[a.id] ? fmtCurto(R.porDia[k].por[a.id]) : "–") + "</td>").join("") + "<td class='num'><b>" + fmtCurto(R.porDia[k].total) + "</b></td></tr>").join("") + "</table>" : "") +
    (R.lista.length ? "<h2>Registros e anotações</h2>" + R.lista.map(s => { const b = s.bookId && getBook(s.bookId); return '<div class="pb"><b>' + fmtData(s.data) + " · " + esc(actById(s.act).nome) + " · " + fmtMin(s.min) + "</b>" + (s.ini ? " (" + s.ini + (s.fim ? "–" + s.fim : "") + ")" : "") + (b ? "<br>Livro: " + esc(b.titulo) : "") + (s.resumo ? '<div style="white-space:pre-wrap">' + esc(s.resumo) + "</div>" : "") + (s.revisar ? '<div style="white-space:pre-wrap"><i>Para revisar:</i> ' + esc(s.revisar) + "</div>" : "") + (s.reflexao ? '<div style="white-space:pre-wrap"><i>Reflexão:</i> ' + esc(s.reflexao) + "</div>" : "") + "</div>"; }).join("") : "");
}

Object.assign(ACT, {
  irRel: () => { S.tab = "rel"; render(); window.scrollTo(0, 0); },
  repTipo: el => { S.rep.tipo = el.dataset.v; S.rep.off = 0; render(); },
  repOff: el => { S.rep.off = Math.min(0, S.rep.off + Number(el.dataset.v)); render(); },
  repAll: () => { S.rep.filtro = []; render(); },
  repFil: el => { const f = S.rep.filtro || [], v = el.dataset.v; S.rep.filtro = f.includes(v) ? f.filter(x => x !== v) : f.concat(v); render(); },
  repXlsx: () => { try { xlsxRelatorio(); } catch (e) { toast("Não consegui gerar o Excel: " + e.message); } },
  repPrint: () => imprimir(htmlRelatorio()),
  repCopy: async () => { try { await navigator.clipboard.writeText(resumoTexto()); toast("Resumo copiado."); } catch (e) { modal('<h2>Resumo</h2><textarea rows="8" readonly>' + esc(resumoTexto()) + "</textarea>"); } }
});
Object.assign(CHG, {
  repIni: el => { S.rep.ini = el.value; render(); },
  repFim: el => { S.rep.fim = el.value; render(); }
});
