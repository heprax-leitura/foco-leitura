"use strict";
/* ============ navegação, eventos e inicialização ============ */
const ABAS = [["hoje", "⏱", "Hoje"], ["livros", "📚", "Livros"], ["agenda", "🗓", "Agenda"], ["rel", "📊", "Relatórios"], ["mais", "⋯", "Mais"]];
let _nav = "", _popping = false;

function conteudo() {
  switch (S.tab) {
    case "livros": return vLivrosRoot();
    case "agenda": return vAgenda();
    case "rel": return vRel();
    case "mais": return vMais();
    default: return vHoje();
  }
}
function render(force) {
  const app = $("#app"); if (!app) return;
  const a = document.activeElement;
  if (!force && a && app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox" && a.type !== "button") { S.pend = true; return; }
  S.pend = false;
  const y = window.scrollY;
  try { app.innerHTML = conteudo(); } catch (e) { console.error(e); app.innerHTML = '<main><div class="card"><b>Algo deu errado ao mostrar esta tela.</b><p class="small muted">' + esc(e.message) + '</p><button class="btn" data-act="tab" data-v="hoje">Voltar ao início</button></div></main>'; }
  $("#nav").innerHTML = ABAS.map(x => '<button class="' + (S.tab === x[0] ? "on" : "") + '" data-act="tab" data-v="' + x[0] + '" aria-label="' + x[2] + '"><span class="i">' + x[1] + "</span>" + x[2] + "</button>").join("");
  if (S.tab === "livros" && S.lv === "form") ligarForm();
  atualizarRelogio();
  const nk = S.tab + "|" + S.lv + "|" + S.mais;
  if (nk !== _nav) { if (_nav && !_popping) history.pushState({ tab: S.tab, lv: S.lv, mais: S.mais }, ""); _nav = nk; }
  _popping = false;
  if (Math.abs(window.scrollY - y) > 2 && !force) window.scrollTo(0, y);
}
window.addEventListener("popstate", e => {
  const s = e.state || { tab: "hoje", lv: "lista", mais: "menu" };
  S.tab = s.tab || "hoje"; S.lv = s.lv === "form" ? "lista" : (s.lv || "lista"); S.mais = s.mais || "menu"; S.draft = null; _popping = true; _nav = S.tab + "|" + S.lv + "|" + S.mais; render(true);
});

ACT.tab = el => { const t = el.dataset.v; if (t === "livros" && S.tab === "livros") S.lv = "lista"; if (t === "mais" && S.tab === "mais") { S.mais = "menu"; S.draft = null; } S.tab = t; render(true); window.scrollTo(0, 0); };

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === "A") e.preventDefault();
  try { f(el, e); } catch (err) { console.error(err); toast("Erro: " + err.message); }
});
document.addEventListener("change", e => {
  const el = e.target.closest("[data-chg]"); if (!el) return;
  const f = CHG[el.dataset.chg]; if (!f) return;
  try { f(el, e); } catch (err) { console.error(err); toast("Erro: " + err.message); }
  if (S.pend) { S.pend = false; }
});
document.addEventListener("input", e => {
  if (e.target.id === "q") { S.bq = e.target.value; atualizarListaLivros(); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "newgoal") { e.preventDefault(); addMiniMeta(); }
});
document.addEventListener("focusout", () => { setTimeout(() => { const a = document.activeElement; if (S.pend && !(a && $("#app").contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) render(); }, 80); });

function iniciarSW() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker.register("sw.js").catch(() => { });
}
async function iniciar() {
  try { await DB.init(); await carregarTudo(); } catch (e) { console.error(e); }
  history.replaceState({ tab: "hoje", lv: "lista", mais: "menu" }, "");
  render(true);
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); render(); } });
  iniciarSW();
  if (!DB.ok) toast("Armazenamento do navegador indisponível: os dados não serão guardados.");
}
window.addEventListener("load", iniciar);
window.render = render;
