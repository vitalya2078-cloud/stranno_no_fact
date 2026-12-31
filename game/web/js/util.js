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
  const close = () => { if (!w.isConnected || w.classList.contains("out")) return; w.classList.add("out"); setTimeout(() => w.remove(), still() ? 0 : 200); onClose?.(); }; w.close = close; w.sticky = sticky; const born = Date.now();
  w.addEventListener("click", (e) => { if (e.target.closest("[data-close]") || (!sticky && Date.now() - born > 350 && !e.target.closest(".modal-in"))) close(); });
  return Object.assign(close, { el: w });
}
export const topModal = () => $$("#over > .modal:not(.out)").pop();
/** Подгоняет живой элемент под новую разметку, не пересоздавая то, что не изменилось: картинки не мигают, переходы доигрывают. */
export function morph(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; kids(el, t); }
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.dataset?.u === b.dataset?.u && a.dataset?.relic === b.dataset?.relic && a.getAttribute("src") === b.getAttribute("src")));
function kids(a, b) { const n = [...b.childNodes]; n.forEach((y, i) => { const x = a.childNodes[i]; if (!x) return a.append(y); if (!same(x, y)) return x.replaceWith(y);
  if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
  for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value); kids(x, y); });
  while (a.childNodes.length > n.length) a.lastChild.remove(); }
export const calmClass = () => document.documentElement.classList.toggle("calm", still());
export function ask(text, yes, no = "Отмена") { return new Promise((r) => { const m = modal(`<p class="ask">${esc(text)}</p><div class="row"><button class="btn ghost" data-close>${esc(no)}</button><button class="btn" data-yes>${esc(yes)}</button></div>`, { onClose: () => r(false) }); $("[data-yes]", m.el).onclick = () => { r(true); m(); }; }); }
