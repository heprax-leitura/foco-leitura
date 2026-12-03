"use strict";
/* ============ armazenamento local (IndexedDB) ============
   Duas "gavetas": books (livros) e kv (tudo o mais: sessões, atividades, agenda, ajustes...).
   Os dados ficam no aparelho; nada é enviado a servidores. */
const DB = {
  db: null, ok: false, mem: { books: new Map(), kv: new Map() },
  async init() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open("diario-foco-leitura", 1);
        r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("books", { keyPath: "id" }); d.createObjectStore("kv", { keyPath: "k" }); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("bloqueado"));
      });
      this.ok = true;
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
    } catch (e) { this.ok = false; }
  },
  all(st) {
    if (!this.ok) return Promise.resolve(Array.from(this.mem[st].values()));
    return new Promise((res, rej) => { const r = this.db.transaction(st).objectStore(st).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  },
  put(st, obj) {
    if (!this.ok) { this.mem[st].set(st === "kv" ? obj.k : obj.id, obj); return Promise.resolve(); }
    return new Promise((res, rej) => { const t = this.db.transaction(st, "readwrite"); t.objectStore(st).put(obj); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
  del(st, key) {
    if (!this.ok) { this.mem[st].delete(key); return Promise.resolve(); }
    return new Promise((res, rej) => { const t = this.db.transaction(st, "readwrite"); t.objectStore(st).delete(key); t.oncomplete = res; t.onerror = () => rej(t.error); });
  },
  clear(st) {
    if (!this.ok) { this.mem[st].clear(); return Promise.resolve(); }
    return new Promise((res, rej) => { const t = this.db.transaction(st, "readwrite"); t.objectStore(st).clear(); t.oncomplete = res; t.onerror = () => rej(t.error); });
  }
};

const D = {};          /* tudo o que não é livro, na memória: chave -> valor */
let BOOKS = [];        /* livros na memória */
let _v = 0;            /* contador de versão (para os caches) */

async function carregarTudo() {
  const kv = await DB.all("kv"); kv.forEach(r => { D[r.k] = r.v; });
  BOOKS = await DB.all("books"); _v++;
}
function put(k, v, semRender) { D[k] = v; _v++; DB.put("kv", { k: k, v: v }).catch(() => toast("Não consegui salvar agora.")); if (!semRender) render(); }
function del(k, semRender) { delete D[k]; _v++; DB.del("kv", k).catch(() => { }); if (!semRender) render(); }
async function saveBook(b) {
  await DB.put("books", b); const i = BOOKS.findIndex(x => x.id === b.id); if (i >= 0) BOOKS[i] = b; else BOOKS.push(b); _v++;
}
async function delBook(id) { await DB.del("books", id); BOOKS = BOOKS.filter(x => x.id !== id); _v++; }
const getBook = id => BOOKS.find(b => b.id === id);
async function apagarTudo() {
  await DB.clear("kv"); await DB.clear("books");
  Object.keys(D).forEach(k => delete D[k]); BOOKS = []; _v++;
}
