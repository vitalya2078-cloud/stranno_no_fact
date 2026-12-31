import { native } from "./net.js";
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const still = () => store.get("calm", false) || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const store = {
  get(k, d) { try { const v = localStorage.getItem("eltar." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("eltar." + k, JSON.stringify(v)); } catch {} },
};
export function key() { let k = store.get("key", null); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join(""); store.set("key", k); } return k; }
let tt; export function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2600); }
export const buzz = (ms) => { if (store.get("buzz", true)) native.vibrate(ms); };
/** Окно поверх экрана. Возвращает close(). */
export function modal(html, { cls = "", onClose, sticky = false } = {}) {
  const w = document.createElement("div"); w.className = "modal " + cls; w.innerHTML = `<div class="modal-in">${html}</div>`; $("#over").append(w);
  const close = () => { if (!w.isConnected) return; w.remove(); onClose?.(); }; w.close = close; w.sticky = sticky;
  w.addEventListener("click", (e) => { if (e.target.closest("[data-close]") || (!sticky && !e.target.closest(".modal-in"))) close(); });
  return Object.assign(close, { el: w });
}
export const topModal = () => $("#over").lastElementChild;
export function ask(text, yes, no = "Отмена") { return new Promise((r) => { const m = modal(`<p class="ask">${esc(text)}</p><div class="row"><button class="btn ghost" data-close>${esc(no)}</button><button class="btn" data-yes>${esc(yes)}</button></div>`, { onClose: () => r(false) }); $("[data-yes]", m.el).onclick = () => { r(true); m(); }; }); }
