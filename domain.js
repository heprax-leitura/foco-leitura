"use strict";
/* ============ atividades, metas, sessões e cálculos ============ */
const ACT_PADRAO = [
  { id: "leitura", nome: "Leitura", cor: 6, livro: true, ativa: true, dias: [60, 60, 60, 60, 60, 60, 60], min: 15 },
  { id: "anestesia", nome: "Anestesia", cor: 1, livro: false, ativa: true, dias: [0, 120, 0, 120, 0, 120, 0], min: 20 },
  { id: "cardiologia", nome: "Cardiologia", cor: 2, livro: false, ativa: true, dias: [0, 0, 0, 0, 0, 0, 0], min: 15 },
  { id: "filosofia", nome: "Filosofia", cor: 3, livro: false, ativa: true, dias: [0, 0, 180, 0, 180, 0, 120], min: 30 }
];
const CFG_PADRAO = {
  presets: [
    { id: "p1", nome: "Pomodoro clássico", foco: 25, pausa: 5, longa: 15, ciclos: 4 },
    { id: "p2", nome: "Bloco longo", foco: 50, pausa: 10, longa: 20, ciclos: 3 }
  ],
  presetAtual: "p1", modoPadrao: "livre", autoPausa: true, autoFoco: false, som: true, vibrar: true, notificar: false, limiteLongo: 45
};
function atividades() { const a = D.atividades; return (a && Array.isArray(a.lista) && a.lista.length) ? a.lista : ACT_PADRAO; }
const ativas = () => atividades().filter(a => a.ativa !== false);
function actById(id) {
  return atividades().find(a => a.id === id) || { id: id, nome: id || "(sem atividade)", cor: 8, livro: false, ativa: false, dias: [0, 0, 0, 0, 0, 0, 0], min: 15 };
}
const corVar = a => "var(--c" + (a.cor || 8) + ")";
const dotAct = a => '<span class="dot" style="background:' + corVar(a) + '"></span>';
const actLeitura = () => (ativas().find(a => a.livro) || atividades().find(a => a.livro) || ativas()[0]);
function cfg() { return Object.assign({}, CFG_PADRAO, D.config || {}); }
function presetAtual() { const c = cfg(); return c.presets.find(p => p.id === c.presetAtual) || c.presets[0]; }

/* ---------- sessões ---------- */
let _sc = { v: -1, list: [], by: null };
function sessoes() {
  if (_sc.v !== _v) {
    const l = []; for (const k in D) { if (k.indexOf("s_") === 0) l.push(Object.assign({}, D[k], { id: k.slice(2) })); }
    _sc = { v: _v, list: l, by: null };
  }
  return _sc.list;
}
function porData() {
  sessoes();
  if (!_sc.by) { const m = {}; _sc.list.forEach(s => { (m[s.data] = m[s.data] || []).push(s); }); _sc.by = m; }
  return _sc.by;
}
const paginasDe = s => (num(s.pIni) && num(s.pFim)) ? Math.max(0, num(s.pFim) - num(s.pIni)) : num(s.pags);
function totaisDia(k) {
  const t = { total: 0, por: {} };
  (porData()[k] || []).forEach(s => { const m = num(s.min); t.total += m; t.por[s.act] = (t.por[s.act] || 0) + m; });
  return t;
}

/* ---------- metas por dia (com ajuste para feriados e folgas) ---------- */
const ovDia = d => D["o_" + ymd(d)] || null;
function metaDia(d, id) {
  const o = ovDia(d);
  if (o && o.goals && o.goals[id] != null) return num(o.goals[id]);
  return num(actById(id).dias[d.getDay()]);
}
const metaNormal = (d, id) => num(actById(id).dias[d.getDay()]);
const metaTotalDia = d => ativas().reduce((n, a) => n + metaDia(d, a.id), 0);
/* 'ok' = todos os mínimos do dia cumpridos; 'parcial'; 'zero'; 'livre' = sem meta */
function statusDia(d) {
  const t = totaisDia(ymd(d));
  const at = ativas().filter(a => metaDia(d, a.id) > 0);
  if (!at.length) return t.total > 0 ? "ok" : "livre";
  const c = at.filter(a => (t.por[a.id] || 0) >= Math.min(a.min || 1, metaDia(d, a.id))).length;
  if (c === at.length) return "ok";
  return t.total > 0 ? "parcial" : "zero";
}
function sequencia() {
  let n = 0; const h = new Date(); let d = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  if (statusDia(d) !== "ok") d = addDays(d, -1);
  for (let i = 0; i < 400; i++) {
    const st = statusDia(d);
    if (st === "ok") n++; else if (st !== "livre") break;
    d = addDays(d, -1);
  }
  return n;
}

/* ---------- livros: estatísticas ---------- */
const sessLivro = id => sessoes().filter(s => s.bookId === id);
function statsLivro(b) {
  const ls = sessLivro(b.id);
  const min = ls.reduce((s, l) => s + num(l.min), 0);
  const pags = ls.reduce((s, l) => s + paginasDe(l), 0);
  const ppp = num(b.palavrasPagina), P = num(b.paginas);
  return {
    min, pags, sessoes: ls.length,
    pagH: min > 0 && pags > 0 ? pags / (min / 60) : 0,
    palavrasTotal: ppp && P ? Math.round(ppp * P) : 0,
    wpm: min > 0 && pags > 0 && ppp ? Math.round(pags * ppp / min) : 0,
    pct: P && num(b.paginaAtual) ? Math.min(100, Math.round(num(b.paginaAtual) / P * 100)) : (b.status === "Lido" ? 100 : 0)
  };
}
