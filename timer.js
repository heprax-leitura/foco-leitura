"use strict";
/* ============ cronômetro, pomodoro, registro de sessões e tela "Hoje" ============ */
const ROT_FASE = { foco: "Foco", pausa: "Pausa curta", longa: "Pausa longa" };
const ORD_STATUS = { "Lendo": 0, "Quero ler": 1, "Lido": 2, "Abandonado": 3 };

const faseMs = t => (t.accMs || 0) + (t.running ? Date.now() - t.since : 0);
function alvoMs(t) { if (t.mode !== "pomo") return 0; const p = t.preset; return (t.phase === "foco" ? p.foco : (t.phase === "longa" ? p.longa : p.pausa)) * 60000; }
const focoTotalMs = t => (t.focoMs || 0) + (t.phase === "foco" ? faseMs(t) : 0);
const pausaTotalMs = t => (t.pausaMs || 0) + (t.phase !== "foco" ? faseMs(t) : 0);

/* ---------- avisos (som, vibração, notificação) ---------- */
function desbloquearAudio() {
  try { if (!S.ac) S.ac = new (window.AudioContext || window.webkitAudioContext)(); if (S.ac.state === "suspended") S.ac.resume(); } catch (e) { }
}
function alertar(msg) {
  const c = cfg();
  if (c.som) {
    try {
      desbloquearAudio(); const ac = S.ac;
      [0, .28, .56].forEach((d, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = i === 2 ? 988 : 784; g.gain.value = .25; o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .22); });
    } catch (e) { }
  }
  if (c.vibrar && navigator.vibrate) { try { navigator.vibrate([250, 120, 250]); } catch (e) { } }
  if (c.notificar && "Notification" in window && Notification.permission === "granted") {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification("Diário de Foco e Leitura", { body: msg, vibrate: [200, 100, 200], tag: "fase" })).catch(() => new Notification("Diário de Foco e Leitura", { body: msg }));
      else new Notification("Diário de Foco e Leitura", { body: msg });
    } catch (e) { }
  }
  toast(msg);
}

/* ---------- controle do cronômetro ---------- */
function iniciarTimer(o) {
  if (D.timer) { toast("Já existe um cronômetro em andamento."); return; }
  desbloquearAudio();
  const now = Date.now();
  const t = { act: o.act, bookId: o.bookId || "", mode: o.mode || "livre", phase: "foco", running: true, since: now, accMs: 0, focoMs: 0, pausaMs: 0, ciclo: 0, startedAt: now };
  if (t.mode === "pomo") t.preset = Object.assign({}, presetAtual());
  S.tab = "hoje"; put("timer", t);
}
function pausarTimer() { const t = D.timer; put("timer", Object.assign({}, t, { running: false, accMs: faseMs(t), since: 0 })); }
function retomarTimer() { const t = D.timer; desbloquearAudio(); put("timer", Object.assign({}, t, { running: true, since: Date.now() })); }
function pularPausa() {
  const t = D.timer; if (t.phase === "foco") return;
  put("timer", Object.assign({}, t, { pausaMs: (t.pausaMs || 0) + faseMs(t), phase: "foco", accMs: 0, since: Date.now(), running: true }));
}
function fimDeFase(t, alvo) {
  const c = cfg(), n = Object.assign({}, t);
  if (t.phase === "foco") {
    n.focoMs = (t.focoMs || 0) + alvo; n.ciclo = (t.ciclo || 0) + 1;
    const longa = n.ciclo % t.preset.ciclos === 0;
    n.phase = longa ? "longa" : "pausa"; n.accMs = 0; n.since = Date.now(); n.running = !!c.autoPausa;
    alertar(longa ? "Foco concluído! Hora da pausa longa." : "Foco concluído! Hora da pausa.");
  } else {
    n.pausaMs = (t.pausaMs || 0) + alvo; n.phase = "foco"; n.accMs = 0; n.since = Date.now(); n.running = !!c.autoFoco;
    alertar(c.autoFoco ? "A pausa terminou. Voltando ao foco." : "A pausa terminou. Toque em Iniciar foco quando estiver pronto.");
  }
  put("timer", n);
}
function tick() {
  const t = D.timer; if (!t) return;
  if (t.mode === "pomo" && t.running) { const alvo = alvoMs(t); if (faseMs(t) >= alvo) { fimDeFase(t, alvo); return; } }
  atualizarRelogio();
}
function textoRelogio(t) { return t.mode === "pomo" ? clockStr(Math.max(0, alvoMs(t) - faseMs(t))) : clockStr(faseMs(t)); }
function infoTexto(t) {
  if (t.mode === "pomo") return "Foco acumulado: " + fmtMin(Math.floor(focoTotalMs(t) / 60000)) + " · Pausas: " + fmtMin(Math.floor(pausaTotalMs(t) / 60000)) + " · Focos completos: " + (t.ciclo || 0);
  if (t.mode === "dez") { const ms = faseMs(t); return ms < 600000 ? "Faltam " + clockStr(600000 - ms) + " para vencer o começo. Depois você decide se continua." : "Começo vencido. Continue se estiver fluindo, ou finalize e registre."; }
  return "";
}
function atualizarRelogio() {
  const t = D.timer, c = $("#clock"), p = $("#pillclock");
  if (!t) { document.title = "Diário de Foco e Leitura"; return; }
  const txt = textoRelogio(t);
  if (c) c.textContent = txt; if (p) p.textContent = txt;
  const bar = $("#phbar"); if (bar && t.mode === "pomo") bar.style.width = Math.min(100, faseMs(t) / alvoMs(t) * 100) + "%";
  const info = $("#tinfo"); if (info) info.textContent = infoTexto(t);
  const lg = $("#long"); if (lg) lg.style.display = (t.mode !== "pomo" && faseMs(t) > 10800000) ? "block" : "none";
  document.title = txt + " · " + actById(t.act).nome;
}
function finalizarTimer() {
  const t = D.timer; if (!t) return;
  const agora = new Date(), ini = new Date(t.startedAt);
  const min = Math.max(1, Math.round(focoTotalMs(t) / 60000));
  let pIni = ""; const b = t.bookId && getBook(t.bookId);
  if (b && b.paginaAtual) pIni = b.paginaAtual;
  dlgSessao({ act: t.act, bookId: t.bookId, data: ymd(ini), ini: hhmm(ini), fim: hhmm(agora), min, pausaMin: Math.round(pausaTotalMs(t) / 60000), pIni }, { novo: true, rotulo: "Finalizar e registrar", depois: () => del("timer", true) });
}

/* ---------- janela de registro de sessão ---------- */
function dlgSessao(base, opt) {
  opt = opt || {}; const c = cfg();
  const s = Object.assign({ id: uid(), act: S.act, data: hoje(), ini: "", fim: "", min: "", pausaMin: "", pIni: "", pFim: "", pags: "", bookId: "", resumo: "", revisar: "", reflexao: "", foco: 0 }, base);
  let foco = s.foco || 0, cheio = false;
  const opts = atividades().filter(a => a.ativa !== false || a.id === s.act).map(a => '<option value="' + esc(a.id) + '" ' + (a.id === s.act ? "selected" : "") + ">" + esc(a.nome) + "</option>").join("");
  const livros = BOOKS.slice().sort((a, b) => ((ORD_STATUS[a.status] || 0) - (ORD_STATUS[b.status] || 0)) || norm(a.titulo).localeCompare(norm(b.titulo)));
  const optL = '<option value="">— nenhum livro específico —</option>' + livros.map(b => '<option value="' + b.id + '" ' + (b.id === s.bookId ? "selected" : "") + ">" + esc(b.titulo) + " (" + b.status + ")</option>").join("");
  const m = modal(
    '<h2>' + (opt.titulo || (opt.novo ? "Registrar sessão" : "Editar registro")) + '</h2>' +
    '<label class="f">Atividade<select id="sAct">' + opts + '</select></label>' +
    '<div id="sLivroBox"><label class="f">Livro<select id="sLivro">' + optL + '</select></label>' +
    '<div class="grid2"><label class="f">Pág. inicial<input id="sPI" inputmode="numeric" value="' + esc(s.pIni) + '"></label><label class="f">Parei na pág.<input id="sPF" inputmode="numeric" value="' + esc(s.pFim) + '"></label></div></div>' +
    '<div id="sPagBox"><label class="f">Páginas lidas (opcional)<input id="sPg" inputmode="numeric" value="' + esc(s.pags || "") + '"></label></div>' +
    '<div class="grid3"><label class="f">Data<input type="date" id="sD" value="' + esc(s.data) + '"></label><label class="f">Início<input type="time" id="sI" value="' + esc(s.ini) + '"></label><label class="f">Fim<input type="time" id="sF" value="' + esc(s.fim) + '"></label></div>' +
    '<div class="grid2"><label class="f">Minutos de estudo<input id="sM" inputmode="numeric" value="' + esc(s.min) + '"></label><label class="f">Pausas (min)<input id="sPa" inputmode="numeric" value="' + esc(s.pausaMin || "") + '"></label></div>' +
    '<div class="sec">Foco nesta sessão</div><div class="row" id="sFoco">' + [1, 2, 3, 4, 5].map(n => '<button type="button" class="chip ' + (foco === n ? "on" : "") + '" data-n="' + n + '">' + n + "</button>").join("") + '</div>' +
    '<div id="sDica" class="note ok" style="margin-top:12px;display:none">Sessão longa: use o campo grande para registrar o resumo e os pontos importantes.</div>' +
    '<label class="f"><span id="sRL">O que você fez (opcional)</span><textarea id="sR" rows="4">' + esc(s.resumo) + '</textarea></label>' +
    '<div id="sExtra"><label class="f">Para revisar / dúvidas<textarea id="sV" rows="4">' + esc(s.revisar) + '</textarea></label>' +
    '<label class="f">Minha reflexão<textarea id="sX" rows="4">' + esc(s.reflexao) + '</textarea></label></div>' +
    '<div class="btnrow"><button type="button" class="btn sm ghost" id="sCheio">＋ Campos completos</button></div>' +
    '<div class="btnrow"><button class="btn grow" id="sOk">' + (opt.rotulo || "Salvar") + '</button><button class="btn ghost" id="sNo">Cancelar</button>' + (opt.novo ? "" : '<button class="btn danger" id="sDel">Excluir</button>') + '</div>');
  const g = id => $("#" + id, m);
  const ajusta = () => {
    const a = actById(g("sAct").value), min = num(g("sM").value), longo = cheio || min >= c.limiteLongo || !!(s.revisar || s.reflexao);
    g("sLivroBox").style.display = a.livro ? "" : "none"; g("sPagBox").style.display = a.livro ? "none" : "";
    g("sR").rows = longo ? 11 : 4; g("sR").style.minHeight = longo ? "240px" : "90px";
    g("sRL").textContent = longo ? "Resumo dos pontos importantes" : "O que você fez (opcional)";
    g("sExtra").style.display = longo ? "" : "none"; g("sDica").style.display = (min >= c.limiteLongo) ? "" : "none";
    g("sCheio").style.display = longo ? "none" : "";
  };
  g("sCheio").onclick = () => { cheio = true; ajusta(); g("sR").focus(); };
  g("sAct").onchange = ajusta; g("sM").oninput = ajusta;
  const recalc = () => { const mm = minutosEntre(g("sI").value, g("sF").value); if (mm) { g("sM").value = mm; ajusta(); } };
  g("sI").onchange = recalc; g("sF").onchange = recalc;
  $$("#sFoco .chip", m).forEach(b => b.onclick = () => { foco = (foco === +b.dataset.n) ? 0 : +b.dataset.n; $$("#sFoco .chip", m).forEach(x => x.classList.toggle("on", +x.dataset.n === foco)); });
  g("sNo").onclick = () => m.remove();
  if (!opt.novo) g("sDel").onclick = () => { m.remove(); confirma("Excluir este registro?", () => { del("s_" + s.id); toast("Registro excluído."); }); };
  g("sOk").onclick = async () => {
    const act = g("sAct").value, a = actById(act), min = Math.round(num(g("sM").value));
    if (!(min >= 1)) { toast("Informe pelo menos 1 minuto."); return; }
    const o = { act: act, data: g("sD").value || hoje(), ini: g("sI").value, fim: g("sF").value, min: min, pausaMin: Math.round(num(g("sPa").value)), foco: foco, resumo: g("sR").value.trim(), revisar: g("sV").value.trim(), reflexao: g("sX").value.trim(), bookId: "", pIni: "", pFim: "", pags: 0 };
    if (a.livro) { o.bookId = g("sLivro").value; o.pIni = g("sPI").value.trim(); o.pFim = g("sPF").value.trim(); o.pags = paginasDe(o); }
    else o.pags = Math.round(num(g("sPg").value));
    put("s_" + s.id, o, true);
    if (o.bookId) {
      const b = getBook(o.bookId);
      if (b) { if (o.pFim) b.paginaAtual = String(o.pFim); if (b.status === "Quero ler") b.status = "Lendo"; if (num(b.paginas) && num(b.paginaAtual) >= num(b.paginas)) b.status = "Lido"; await saveBook(b); }
    }
    m.remove(); opt.depois && opt.depois(); render(); toast("Registro salvo: " + fmtMin(min) + " de " + a.nome.toLowerCase() + ".");
  };
  ajusta();
}

/* ---------- cabeçalho comum e faixa do cronômetro ---------- */
function pillHtml() {
  const t = D.timer; if (!t || S.tab === "hoje") return "";
  const a = actById(t.act);
  return '<div class="pill" data-act="irHoje"><span>⏱ ' + esc(a.nome) + (t.mode === "pomo" ? " · " + ROT_FASE[t.phase] : "") + '</span><b id="pillclock">' + textoRelogio(t) + '</b><span style="margin-left:auto">Abrir ›</span></div>';
}
function topo(titulo, sub, extra, voltar) {
  return '<header class="top"><div class="row">' + (voltar ? '<button class="iconbtn" data-act="' + voltar + '" aria-label="Voltar">←</button>' : "") + '<div class="grow"><h1>' + titulo + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : "") + '</div>' + (extra || "") + '</div>' + pillHtml() + '</header>';
}
function garantirSelecao() {
  const as = ativas(); if (!as.length) return;
  if (!S.act || !as.find(a => a.id === S.act)) S.act = as[0].id;
  if (!S.modo) S.modo = cfg().modoPadrao || "livre";
}

/* ---------- tela Hoje ---------- */
function vHoje() {
  garantirSelecao();
  const now = new Date(), k = ymd(now), t = D.timer, c = cfg(); let h = "";
  const st = sequencia();
  h += topo("Diário de Foco", DIAS_LONGO[now.getDay()] + ", " + now.getDate() + " de " + MESES[now.getMonth()], '<div class="streak">' + (st > 0 ? st + (st === 1 ? " dia seguido" : " dias seguidos") : "Comece hoje") + "</div>");
  h += "<main>";
  const prev = D["r_" + ymd(addDays(mondayOf(now), -7))];
  if (prev && prev.ajuste) h += '<div class="note"><b>Ajuste combinado para esta semana</b><br>' + esc(prev.ajuste) + "</div>";
  const fer = nomeFeriado(now);
  if (fer && !ovDia(now)) h += '<div class="note"><b>Hoje é feriado: ' + esc(fer) + '.</b> Quer ajustar as metas de hoje?<div style="margin-top:8px"><button class="btn sm" data-act="adjust" data-v="' + k + '">Ajustar metas de hoje</button></div></div>';
  /* cronômetro */
  h += '<div class="card">';
  if (t) {
    const a = actById(t.act), b = t.bookId && getBook(t.bookId);
    const rotulo = t.mode === "pomo" ? ROT_FASE[t.phase] : (t.mode === "dez" ? "Regra dos 10 minutos" : "Cronômetro livre");
    h += '<div class="timerbox"><div class="row" style="justify-content:center">' + dotAct(a) + "<b>" + esc(a.nome) + '</b><span class="tag">' + rotulo + '</span><span class="tag">' + (t.running ? "rodando" : "pausado") + "</span></div>";
    if (b) h += '<div class="small muted" style="margin-top:4px">📖 ' + esc(b.titulo) + "</div>";
    h += '<div class="clock" id="clock">' + textoRelogio(t) + "</div>";
    if (t.mode === "pomo") h += '<div class="bar" style="--c:' + (t.phase === "foco" ? "var(--accent)" : "var(--ok)") + '"><i id="phbar" style="width:0"></i></div>';
    h += '<div class="small muted" id="tinfo">' + esc(infoTexto(t)) + '</div><div class="note" id="long" style="display:none;margin:8px 0 0;text-align:left">O cronômetro está rodando há mais de 3 horas. Se você esqueceu de pará-lo, toque em Finalizar e corrija os minutos.</div></div>';
    const iniLabel = t.running ? "Pausar" : ((t.accMs || 0) > 0 ? "Retomar" : (t.phase === "foco" ? "Iniciar foco" : "Iniciar pausa"));
    h += '<div class="btnrow" style="justify-content:center"><button class="btn ' + (t.running ? "plain" : "") + '" data-act="' + (t.running ? "pausar" : "retomar") + '">' + iniLabel + "</button>" +
      (t.mode === "pomo" && t.phase !== "foco" ? '<button class="btn plain" data-act="pularPausa">Pular pausa</button>' : "") +
      '<button class="btn" data-act="finalizar">Finalizar e registrar</button><button class="btn danger sm" data-act="descartar">Descartar</button></div>';
  } else {
    const a0 = actById(S.act), p = presetAtual();
    h += "<h2>O que você vai fazer agora?</h2>" + '<div class="chips wrap">' + ativas().map(a => '<button class="chip ' + (S.act === a.id ? "on" : "") + '" data-act="act" data-v="' + esc(a.id) + '">' + dotAct(a) + esc(a.nome) + "</button>").join("") + "</div>";
    if (a0.livro) {
      const ls = BOOKS.filter(b => b.status === "Lendo" || b.status === "Quero ler").sort((a, b) => (ORD_STATUS[a.status] - ORD_STATUS[b.status]) || norm(a.titulo).localeCompare(norm(b.titulo)));
      h += '<label class="f">Livro (opcional)<select data-chg="bookSel"><option value="">— nenhum livro específico —</option>' + ls.map(b => '<option value="' + b.id + '" ' + (S.bookSel === b.id ? "selected" : "") + ">" + esc(b.titulo) + "</option>").join("") + "</select></label>";
    }
    h += '<div class="sec">Modo</div><div class="chips wrap">' + [["livre", "Cronômetro livre"], ["pomo", "Pomodoro"], ["dez", "Só 10 minutos"]].map(x => '<button class="chip acc ' + (S.modo === x[0] ? "on" : "") + '" data-act="modo" data-v="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>";
    if (S.modo === "pomo") {
      h += '<label class="f">Tempos<select data-chg="preset">' + c.presets.map(x => '<option value="' + x.id + '" ' + (x.id === p.id ? "selected" : "") + ">" + esc(x.nome) + " — " + x.foco + "/" + x.pausa + " min</option>").join("") + "</select></label>" +
        '<p class="small muted" style="margin:6px 0 0">Foco de ' + p.foco + " min, pausa de " + p.pausa + " min; a cada " + p.ciclos + " focos, pausa longa de " + p.longa + ' min. <a href="#" data-act="irMais" data-v="pomo">Editar tempos</a></p>';
    } else if (S.modo === "dez") h += '<p class="small muted" style="margin:10px 0 0">Para vencer a procrastinação: combine só 10 minutos. Passado esse tempo, você decide se continua. Quase sempre o difícil é começar.</p>';
    else h += '<p class="small muted" style="margin:10px 0 0">O cronômetro conta o tempo até você finalizar.</p>';
    h += '<div style="margin-top:14px"><button class="btn big" data-act="iniciar">▶ Começar</button></div>';
  }
  h += "</div>";
  /* agenda de hoje */
  const bl = blocosDoDia(now);
  h += '<div class="card"><div class="row between" style="margin-bottom:4px"><h2 style="margin:0">Agenda de hoje</h2><button class="btn sm ghost" data-act="irAgenda">Abrir agenda</button></div>' +
    (bl.length ? bl.map(b => blkHtml(b, false)).join("") : '<p class="muted" style="margin:6px 0 0">Nenhum compromisso fixo hoje.</p>') + "</div>";
  /* metas de hoje */
  const tot = totaisDia(k), o = ovDia(now);
  const linhas = ativas().filter(a => metaDia(now, a.id) > 0 || (tot.por[a.id] || 0) > 0);
  h += '<div class="card"><div class="row between" style="margin-bottom:8px"><h2 style="margin:0">Metas de hoje' + (o && o.tipo && o.tipo !== "Normal" ? ' <span class="tag">' + esc(o.tipo) + "</span>" : "") + '</h2><button class="btn sm ghost" data-act="adjust" data-v="' + k + '">Ajustar hoje</button></div>';
  if (!linhas.length) h += '<p class="muted" style="margin:0">Hoje não há meta de tempo. Descanso também faz parte do plano.</p>';
  linhas.forEach(a => {
    const g = metaDia(now, a.id), v = tot.por[a.id] || 0;
    if (!g) { h += '<div class="prog"><div class="top"><span>' + dotAct(a) + esc(a.nome) + "</span><span>" + fmtCurto(v) + '</span></div><div class="small muted">sem meta hoje, mas este estudo conta como dia cumprido</div></div>'; return; }
    const mn = Math.min(a.min || 1, g), pct = Math.min(100, v / g * 100), mk = mn / g * 100;
    const stx = v >= g ? "meta cumprida" : (v >= mn ? "mínimo cumprido" : "falta " + fmtCurto(mn - v) + " para o mínimo");
    h += '<div class="prog"><div class="top"><span>' + dotAct(a) + esc(a.nome) + "</span><span>" + fmtCurto(v) + " de " + fmtCurto(g) + '</span></div><div class="bar" style="--c:' + corVar(a) + '"><i style="width:' + pct + '%"></i><b style="left:' + mk + '%"></b></div>' +
      '<div class="small ' + (v >= mn ? "" : "muted") + '" style="' + (v >= mn ? "color:var(--ok);font-weight:600" : "") + '">' + stx + ' <span class="muted">(traço = mínimo de ' + fmtCurto(mn) + ")</span></div></div>";
  });
  h += "</div>";
  /* mini-metas */
  const gm = D["g_" + k] || { items: [] };
  h += '<div class="card"><h2>Mini-metas de hoje</h2>';
  (gm.items || []).forEach((it, i) => { h += '<div class="goal ' + (it.d ? "done" : "") + '"><input type="checkbox" data-act="togglegoal" data-v="' + i + '" ' + (it.d ? "checked" : "") + '><span class="t grow">' + esc(it.t) + '</span><button class="btn sm ghost" data-act="delgoal" data-v="' + i + '" aria-label="Apagar mini-meta">Apagar</button></div>'; });
  if (!(gm.items || []).length) h += '<p class="muted small" style="margin:0 0 8px">Ex.: "Ler 10 páginas do Morgan", "Resumir o capítulo 3 da aula".</p>';
  h += '<div class="row" style="margin-top:8px;flex-wrap:nowrap"><input type="text" id="newgoal" placeholder="Escreva uma meta pequena e concreta" maxlength="120" style="margin-top:0"><button class="btn" data-act="addgoal">Adicionar</button></div></div>';
  /* registros do dia */
  const dk = ymd(addDays(now, S.dayOff || 0)), ss = (porData()[dk] || []).slice().sort((a, b) => (a.ini || "").localeCompare(b.ini || ""));
  h += '<div class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Registros</h2><button class="btn sm" data-act="manual">＋ Registrar manualmente</button></div>' +
    '<div class="row between" style="margin-bottom:6px"><button class="btn sm ghost" data-act="dayoff" data-v="-1">‹ Dia anterior</button><b>' + (S.dayOff ? fmtDia(dk) : "Hoje") + '</b><button class="btn sm ghost" data-act="dayoff" data-v="1" ' + ((S.dayOff || 0) >= 0 ? "disabled" : "") + ">Dia seguinte ›</button></div>";
  if (!ss.length) h += '<p class="muted" style="margin:0">Nenhum registro neste dia.</p>';
  ss.forEach(s => h += sessHtml(s));
  h += "</div></main>";
  return h;
}
function sessHtml(s, mostrarData) {
  const a = actById(s.act), b = s.bookId && getBook(s.bookId), pg = paginasDe(s);
  return '<div class="sess cat" style="--c:' + corVar(a) + '"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><b>' + esc(a.nome) + "</b> · " + fmtMin(s.min) + (mostrarData ? " · " + fmtData(s.data) : "") + (s.ini ? " · " + s.ini + (s.fim ? "–" + s.fim : "") : "") + (pg ? " · " + pg + " pág." : "") + (s.foco ? " · foco " + s.foco + "/5" : "") + "</div>" +
    '<div class="row" style="flex-wrap:nowrap"><button class="btn sm ghost" data-act="editsess" data-v="' + s.id + '">Editar</button></div></div>' +
    (b ? '<div class="small muted">📖 ' + esc(b.titulo) + "</div>" : "") +
    (s.resumo ? '<div class="small txt clamp" data-act="toggleNota">' + esc(s.resumo) + "</div>" : "") +
    (s.revisar ? '<div class="small txt clamp"><b>Revisar:</b> ' + esc(s.revisar) + "</div>" : "") +
    (s.reflexao ? '<div class="small txt clamp"><b>Reflexão:</b> ' + esc(s.reflexao) + "</div>" : "") + "</div>";
}
function addMiniMeta() {
  const inp = $("#newgoal"); if (!inp) return; const t = inp.value.trim(); if (!t) return;
  const k = "g_" + hoje(), g = JSON.parse(JSON.stringify(D[k] || { items: [] })); g.items.push({ t: t, d: false }); inp.value = ""; put(k, g);
}
Object.assign(ACT, {
  act: el => { S.act = el.dataset.v; S.bookSel = ""; render(); },
  modo: el => { S.modo = el.dataset.v; render(); },
  iniciar: () => iniciarTimer({ act: S.act, bookId: actById(S.act).livro ? S.bookSel : "", mode: S.modo }),
  pausar: pausarTimer, retomar: retomarTimer, pularPausa, finalizar: finalizarTimer,
  descartar: el => { if (el.dataset.sure) { del("timer"); } else { el.dataset.sure = "1"; el.textContent = "Confirmar descarte"; } },
  irHoje: () => { S.tab = "hoje"; render(); window.scrollTo(0, 0); },
  manual: () => dlgSessao({ act: S.act, data: ymd(addDays(new Date(), S.dayOff || 0)) }, { novo: true, titulo: "Registrar manualmente" }),
  dayoff: el => { S.dayOff = Math.min(0, (S.dayOff || 0) + Number(el.dataset.v)); render(); },
  editsess: el => { const s = sessoes().find(x => x.id === el.dataset.v); if (s) dlgSessao(s, {}); },
  toggleNota: el => el.classList.toggle("open"),
  addgoal: addMiniMeta,
  togglegoal: el => { const k = "g_" + hoje(), g = JSON.parse(JSON.stringify(D[k] || { items: [] })); g.items[+el.dataset.v].d = !g.items[+el.dataset.v].d; put(k, g); },
  delgoal: el => { const k = "g_" + hoje(), g = JSON.parse(JSON.stringify(D[k] || { items: [] })); g.items.splice(+el.dataset.v, 1); put(k, g); }
});
Object.assign(CHG, {
  bookSel: el => { S.bookSel = el.value; },
  preset: el => { const c = Object.assign({}, cfg(), { presetAtual: el.value }); put("config", c); }
});
