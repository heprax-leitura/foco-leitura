"use strict";
/* ============ utilidades gerais ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = s => { const p = String(s).slice(0, 10).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const hoje = () => ymd(new Date());
const hhmm = d => pad(d.getHours()) + ":" + pad(d.getMinutes());
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_SEG = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const DIAS_LONGO = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const fmtData = s => { if (!s) return ""; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? m[3] + "/" + m[2] + "/" + m[1] : s; };
const fmtDia = k => { const d = parse(k); return DIAS[d.getDay()] + ", " + d.getDate() + "/" + pad(d.getMonth() + 1); };
const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? 0 : n; };
const fmtMin = m => { m = Math.round(m || 0); if (m >= 60) { const h = Math.floor(m / 60), r = m % 60; return r ? h + " h " + pad(r) + " min" : h + " h"; } return m + " min"; };
const fmtCurto = m => { m = Math.round(m || 0); if (m < 60) return m + "min"; const h = Math.floor(m / 60), r = m % 60; return r ? h + "h" + pad(r) : h + "h"; };
const fmtHM = m => { m = Math.round(m || 0); return Math.floor(m / 60) + ":" + pad(m % 60); };
const clockStr = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + pad(m) : pad(m)) + ":" + pad(x); };
function minutosEntre(ini, fim) {
  if (!ini || !fim) return 0;
  const a = ini.split(":").map(Number), b = fim.split(":").map(Number);
  let d = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); if (d < 0) d += 1440; return d;
}
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = "none", 3400); }

/* ---------- janelas ---------- */
function modal(html, onReady) {
  const m = document.createElement("div"); m.className = "modal"; m.innerHTML = '<div class="box">' + html + "</div>";
  m.addEventListener("mousedown", e => { if (e.target === m) m._down = true; else m._down = false; });
  m.addEventListener("click", e => { if (e.target === m && m._down) m.remove(); });
  document.body.appendChild(m); onReady && onReady(m); return m;
}
function confirma(msg, ok, rotulo) {
  const m = modal('<h2>Confirmar</h2><p>' + esc(msg) + '</p><div class="btnrow"><button class="btn danger" id="cOk">' + (rotulo || "Sim") + '</button><button class="btn ghost" id="cNo">Cancelar</button></div>');
  $("#cOk", m).onclick = () => { m.remove(); ok(); }; $("#cNo", m).onclick = () => m.remove();
}

/* ---------- feriados nacionais ---------- */
function pascoa(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const FERIADOS = { "1-1": "Confraternização Universal", "4-21": "Tiradentes", "5-1": "Dia do Trabalho", "9-7": "Independência", "10-12": "Nossa Senhora Aparecida", "11-2": "Finados", "11-15": "Proclamação da República", "11-20": "Consciência Negra", "12-25": "Natal" };
function nomeFeriado(d) {
  const f = FERIADOS[(d.getMonth() + 1) + "-" + d.getDate()]; if (f) return f;
  const e = pascoa(d.getFullYear()), k = ymd(d);
  const mv = [[-48, "Carnaval"], [-47, "Carnaval"], [-2, "Sexta-feira Santa"], [60, "Corpus Christi"]];
  for (const m of mv) { if (ymd(addDays(e, m[0])) === k) return m[1]; }
  return "";
}

/* ---------- arquivos ---------- */
async function salvarArquivo(nome, blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast("Arquivo gerado: veja em Downloads.");
}
function escolherArquivo(accept, cb, capture) {
  const i = document.createElement("input"); i.type = "file"; i.accept = accept; if (capture) i.setAttribute("capture", "environment");
  i.style.display = "none"; document.body.appendChild(i);
  i.onchange = () => { const f = i.files[0]; i.remove(); if (f) cb(f); };
  i.click();
}
const lerTexto = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
const lerBuf = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsArrayBuffer(f); });
function reduzirImagem(file, max = 420) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", .78)); };
    img.onerror = rej; img.src = url;
  });
}

/* registros de ações e estado global */
const ACT = {}, CHG = {};
const S = { tab: "hoje", act: null, modo: null, bookSel: "", dayOff: 0, agWk: 0, agSel: "", agView: "dia", lv: "lista", id: null, btab: "resumo", bq: "", bf: "Todos", bt: "Todos", bsort: "recente", form: null, rep: { tipo: "sem", off: 0, ini: "", fim: "", filtro: [] }, mais: "menu", pend: false, ac: null };
