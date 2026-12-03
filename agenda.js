"use strict";
/* ============ agenda: compromissos, feriados e ajuste de metas por dia ============ */
const AGENDA_PADRAO = [
  { id: "b1", nome: "Plantão de anestesia", ini: "07:00", fim: "19:00", dias: [1, 3, 5], data: "" },
  { id: "b2", nome: "Aula de Filosofia (EAD)", ini: "19:30", fim: "21:30", dias: [2, 4], data: "" },
  { id: "b3", nome: "Leitura diária", ini: "", fim: "", dias: [0, 1, 2, 3, 4, 5, 6], data: "" }
];
const listaBlocos = () => (D.agenda && Array.isArray(D.agenda.blocos)) ? D.agenda.blocos : AGENDA_PADRAO;
function blocosDoDia(d) {
  const k = ymd(d), w = d.getDay();
  return listaBlocos().filter(b => b.data ? b.data === k : (b.dias || []).includes(w))
    .sort((a, b) => (a.ini || "99:99").localeCompare(b.ini || "99:99"));
}
function blkHtml(b, edit) {
  const hora = b.ini ? b.ini + (b.fim ? "–" + b.fim : "") : "dia todo";
  return '<div class="blk"><time>' + hora + '</time><div class="grow"><b>' + esc(b.nome) + "</b>" + (b.data ? ' <span class="tag">só neste dia</span>' : "") + "</div>" +
    (edit ? '<button class="btn sm ghost" data-act="editBloco" data-v="' + b.id + '">Editar</button>' : "") + "</div>";
}
function salvarBlocos(l) { put("agenda", { blocos: l }); }

function resumoMetas(d) {
  const as = ativas().filter(a => metaDia(d, a.id) > 0);
  return as.length ? as.map(a => dotAct(a) + esc(a.nome) + " " + fmtCurto(metaDia(d, a.id))).join(" &nbsp; ") : "Sem meta de estudo";
}
function vAgenda() {
  const now = new Date(), seg = addDays(mondayOf(now), (S.agWk || 0) * 7);
  if (!S.agSel) S.agSel = ymd(now);
  const dias = Array.from({ length: 7 }, (_, i) => addDays(seg, i));
  const sel = parse(S.agSel), selK = S.agSel, hk = ymd(now);
  let h = topo("🗓 Agenda", fmtData(ymd(seg)) + " a " + fmtData(ymd(dias[6])), '<button class="btn sm" data-act="novoBloco">＋ Compromisso</button>');
  h += "<main>";
  h += '<div class="row between"><button class="btn sm ghost" data-act="agWk" data-v="-1">‹ Semana anterior</button>' + (S.agWk ? '<button class="btn sm ghost" data-act="agWk" data-v="0">Hoje</button>' : "") + '<button class="btn sm ghost" data-act="agWk" data-v="1">Próxima ›</button></div>';
  h += '<div class="strip">' + dias.map(d => {
    const k = ymd(d), fer = nomeFeriado(d), o = ovDia(d), st = statusDia(d);
    const sinal = fer || (o && o.tipo && o.tipo !== "Normal") ? "★" : (st === "ok" ? "✓" : "");
    return '<button class="dsb ' + (k === selK ? "on" : "") + " " + (k === hk ? "hoje" : "") + '" data-act="agSel" data-v="' + k + '"><span>' + DIAS[d.getDay()] + "</span><b>" + d.getDate() + "</b><i>" + sinal + "</i></button>";
  }).join("") + "</div>";
  h += '<div class="chips"><button class="chip ' + (S.agView === "dia" ? "on" : "") + '" data-act="agView" data-v="dia">Dia</button><button class="chip ' + (S.agView === "sem" ? "on" : "") + '" data-act="agView" data-v="sem">Semana inteira</button></div>';
  if (S.agView === "sem") {
    h += '<div class="card">' + dias.map(d => {
      const k = ymd(d), fer = nomeFeriado(d), o = ovDia(d), bl = blocosDoDia(d);
      return '<div class="wkday"><button class="hd" data-act="agSel" data-v="' + k + '"><b>' + DIAS_LONGO[d.getDay()] + ", " + d.getDate() + "/" + pad(d.getMonth() + 1) + "</b>" + (k === hk ? ' <span class="tag">hoje</span>' : "") + (fer ? ' <span class="tag f">' + esc(fer) + "</span>" : "") + (o && o.tipo && o.tipo !== "Normal" ? ' <span class="tag">' + esc(o.tipo) + "</span>" : "") + "</button>" +
        (bl.length ? bl.map(b => blkHtml(b, false)).join("") : '<div class="small muted">Sem compromissos</div>') + '<div class="small muted">' + resumoMetas(d) + "</div></div>";
    }).join("") + "</div></main>";
    return h;
  }
  const fer = nomeFeriado(sel), o = ovDia(sel), bl = blocosDoDia(sel), tot = totaisDia(selK);
  h += '<div class="card"><h2>' + DIAS_LONGO[sel.getDay()] + ", " + sel.getDate() + " de " + MESES[sel.getMonth()] + "</h2>";
  if (fer) h += '<div class="note"><b>Feriado: ' + esc(fer) + "</b></div>";
  if (o && o.tipo && o.tipo !== "Normal") h += '<p><span class="tag">' + esc(o.tipo) + "</span> metas ajustadas para este dia." + (o.nota ? " " + esc(o.nota) : "") + "</p>";
  h += bl.length ? bl.map(b => blkHtml(b, true)).join("") : '<p class="muted">Nenhum compromisso neste dia.</p>';
  h += '<div class="btnrow"><button class="btn sm" data-act="novoBloco" data-v="' + selK + '">＋ Compromisso</button><button class="btn sm ghost" data-act="adjust" data-v="' + selK + '">Ajustar metas do dia</button></div></div>';
  h += '<div class="card"><h2>Metas e estudo do dia</h2>';
  const as = ativas().filter(a => metaDia(sel, a.id) > 0 || (tot.por[a.id] || 0) > 0);
  if (!as.length) h += '<p class="muted" style="margin:0">Sem meta de estudo neste dia.</p>';
  as.forEach(a => {
    const g = metaDia(sel, a.id), v = tot.por[a.id] || 0;
    h += '<div class="prog"><div class="top"><span>' + dotAct(a) + esc(a.nome) + "</span><span>" + fmtCurto(v) + (g ? " de " + fmtCurto(g) : "") + '</span></div>' + (g ? '<div class="bar" style="--c:' + corVar(a) + '"><i style="width:' + Math.min(100, v / g * 100) + '%"></i></div>' : "") + "</div>";
  });
  const ss = (porData()[selK] || []).slice().sort((a, b) => (a.ini || "").localeCompare(b.ini || ""));
  if (ss.length) h += '<div class="sec">Registros</div>' + ss.map(s => sessHtml(s)).join("");
  h += "</div></main>";
  return h;
}

/* ---------- ajustar metas de um dia ---------- */
function dlgAjuste(k) {
  const d = parse(k), o = ovDia(d) || {}, fer = nomeFeriado(d), tipo0 = o.tipo || (fer ? "Feriado" : "Normal");
  const as = ativas();
  const m = modal('<h2>Ajustar metas do dia</h2><p class="small muted">' + DIAS_LONGO[d.getDay()] + ", " + fmtData(k) + (fer ? " · " + esc(fer) : "") + "</p>" +
    '<label class="f">Tipo de dia<select id="ajT">' + ["Normal", "Feriado", "Folga", "Plantão", "Viagem"].map(t => "<option " + (t === tipo0 ? "selected" : "") + ">" + t + "</option>").join("") + "</select></label>" +
    '<div class="chips"><button class="chip" data-p="zero">Zerar todas</button><button class="chip" data-p="meio">Metade</button><button class="chip" data-p="normal">Voltar ao normal</button></div>' +
    as.map(a => '<label class="f">' + dotAct(a) + esc(a.nome) + ' (minutos)<input type="number" min="0" step="5" inputmode="numeric" data-a="' + esc(a.id) + '" value="' + metaDia(d, a.id) + '"></label>').join("") +
    '<label class="f">Observação (opcional)<input id="ajN" maxlength="120" value="' + esc(o.nota || "") + '"></label>' +
    '<div class="btnrow"><button class="btn" id="ajOk">Salvar</button><button class="btn ghost" id="ajLimpa">Limpar ajuste</button><button class="btn ghost" id="ajNo">Cancelar</button></div>');
  const ins = () => $$("[data-a]", m);
  $$("[data-p]", m).forEach(b => b.onclick = () => ins().forEach(i => { const a = i.dataset.a, n = metaNormal(d, a); i.value = b.dataset.p === "zero" ? 0 : b.dataset.p === "meio" ? Math.round(n / 2 / 5) * 5 : n; }));
  $("#ajNo", m).onclick = () => m.remove();
  $("#ajLimpa", m).onclick = () => { m.remove(); del("o_" + k); toast("Ajuste removido."); };
  $("#ajOk", m).onclick = () => {
    const goals = {}; ins().forEach(i => { goals[i.dataset.a] = Math.max(0, num(i.value)); });
    const tipo = $("#ajT", m).value, igual = as.every(a => goals[a.id] === metaNormal(d, a.id));
    m.remove();
    if (tipo === "Normal" && igual && !$("#ajN", m).value.trim()) del("o_" + k); else put("o_" + k, { tipo: tipo, goals: goals, nota: $("#ajN", m).value.trim() });
    toast("Metas do dia ajustadas.");
  };
}

/* ---------- compromissos ---------- */
function dlgBloco(b, dataFixa) {
  const novo = !b.id; b = Object.assign({ nome: "", ini: "", fim: "", dias: [], data: dataFixa || "" }, b);
  let rep = b.data ? "dia" : "sem", dias = (b.dias || []).slice();
  if (novo && !dataFixa) { rep = "sem"; dias = []; }
  const m = modal('<h2>' + (novo ? "Novo compromisso" : "Editar compromisso") + "</h2>" +
    '<label class="f">Nome<input id="bkN" maxlength="60" value="' + esc(b.nome) + '" placeholder="Ex.: Aula, plantão, consulta"></label>' +
    '<div class="grid2"><label class="f">Início<input type="time" id="bkI" value="' + b.ini + '"></label><label class="f">Fim<input type="time" id="bkF" value="' + b.fim + '"></label></div>' +
    '<div class="sec">Repetição</div><div class="chips"><button class="chip" id="rD">Só em um dia</button><button class="chip" id="rS">Toda semana</button></div>' +
    '<div id="repD"><label class="f">Data<input type="date" id="bkD" value="' + (b.data || hoje()) + '"></label></div>' +
    '<div id="repS"><div class="chips wrap">' + DIAS_SEG.map((n, i) => '<button class="chip" data-w="' + ((i + 1) % 7) + '">' + n + "</button>").join("") + "</div></div>" +
    '<div class="btnrow"><button class="btn" id="bkOk">Salvar</button>' + (novo ? "" : '<button class="btn danger" id="bkDel">Excluir</button>') + '<button class="btn ghost" id="bkNo">Cancelar</button></div>');
  const pinta = () => {
    $("#rD", m).classList.toggle("on", rep === "dia"); $("#rS", m).classList.toggle("on", rep === "sem");
    $("#repD", m).style.display = rep === "dia" ? "" : "none"; $("#repS", m).style.display = rep === "sem" ? "" : "none";
    $$("[data-w]", m).forEach(c => c.classList.toggle("on", dias.includes(+c.dataset.w)));
  };
  $("#rD", m).onclick = () => { rep = "dia"; pinta(); }; $("#rS", m).onclick = () => { rep = "sem"; pinta(); };
  $$("[data-w]", m).forEach(c => c.onclick = () => { const w = +c.dataset.w; dias = dias.includes(w) ? dias.filter(x => x !== w) : dias.concat(w); pinta(); });
  pinta();
  $("#bkNo", m).onclick = () => m.remove();
  if (!novo) $("#bkDel", m).onclick = () => { m.remove(); salvarBlocos(listaBlocos().filter(x => x.id !== b.id)); toast("Compromisso excluído."); };
  $("#bkOk", m).onclick = () => {
    const nome = $("#bkN", m).value.trim(); if (!nome) { toast("Dê um nome ao compromisso."); return; }
    const novoB = { id: b.id || uid(), nome: nome, ini: $("#bkI", m).value, fim: $("#bkF", m).value, dias: rep === "sem" ? dias : [], data: rep === "dia" ? ($("#bkD", m).value || hoje()) : "" };
    if (rep === "sem" && !dias.length) { toast("Escolha ao menos um dia da semana."); return; }
    const l = listaBlocos().slice(), i = l.findIndex(x => x.id === novoB.id); if (i >= 0) l[i] = novoB; else l.push(novoB);
    m.remove(); salvarBlocos(l); toast("Compromisso salvo.");
  };
}

Object.assign(ACT, {
  irAgenda: () => { S.tab = "agenda"; S.agSel = hoje(); S.agWk = 0; render(); window.scrollTo(0, 0); },
  agWk: el => { const v = +el.dataset.v; S.agWk = v === 0 ? 0 : (S.agWk || 0) + v; render(); },
  agSel: el => { S.agSel = el.dataset.v; S.agView = "dia"; render(); },
  agView: el => { S.agView = el.dataset.v; render(); },
  adjust: el => dlgAjuste(el.dataset.v || hoje()),
  novoBloco: el => dlgBloco({}, el.dataset.v || ""),
  editBloco: el => { const b = listaBlocos().find(x => x.id === el.dataset.v); if (b) dlgBloco(b); }
});
