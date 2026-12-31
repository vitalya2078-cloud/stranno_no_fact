// Вид карты. Разметка одна для руки, стола, колоды и увеличения — оформляется классами из css.
import { esc } from "./util.js"; import { cardLines, glossary, KW, RARITY, TYPE } from "./text.js";
const long = (n) => (n.length > 19 ? " xl" : n.length > 15 ? " lg" : "");
const safe = (id) => encodeURIComponent(String(id));
const STUB = { unit: "M50 14c10 0 17 8 17 18 0 7-3 12-7 15 16 4 26 16 28 35H12c2-19 12-31 28-35-4-3-7-8-7-15 0-10 7-18 17-18z", spell: "M54 8c4 16 22 24 22 46a26 26 0 0 1-52 2c0-10 5-17 11-23 1 6 4 9 8 10-3-13 2-26 11-35z", relic: "M22 10h56v52L50 86 22 62zM50 24l6 13 14 1-11 9 4 14-13-8-13 8 4-14-11-9 14-1z" };
document.addEventListener("error", (e) => { const i = e.target; if (i.tagName === "IMG" && i.dataset.stub) { const d = document.createElement("div"); d.className = "stub"; d.innerHTML = `<svg viewBox="0 0 100 90"><path fill-rule="evenodd" d="${STUB[i.dataset.stub] || STUB.unit}"/></svg>`; i.replaceWith(d); } }, true);
export const art = (id, type = "unit", lazy = false) => `<img class="art" src="art/${safe(id)}.svg" alt="" draggable="false" data-stub="${esc(type)}"${lazy ? ' loading="lazy"' : ""}>`;
const statCls = (v, b) => (v > b ? " up" : v < b ? " down" : "");
export const KWI = { rush: "M13 2 5 13h5l-1 9 9-13h-6z", guard: "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z", ward: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10z", pierce: "M12 2l4 8h-3v12h-2V10H8z", drain: "M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z", venom: "M12 3a7 7 0 0 0-4 13v4h8v-4a7 7 0 0 0-4-13zM9 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm6 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z", ranged: "M5 3c9 3 13 9 14 18l-3-3C15 11 12 7 6 6zM4 20 18 6l-1 5 4-8-8 4 5-1L4 20z", wings: "M2 6c6 0 9 3 10 7 1-4 4-7 10-7-1 7-4 11-10 13C6 17 3 13 2 6z", regen: "M12 21C5 15 3 12 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4-2 7-9 13z" };
export const kwIcon = (k) => `<i class="kwi k-${esc(k)}" title="${esc(KW[k]?.[0])}"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${KWI[k] || ""}"/></svg></i>`;

/** Карта целиком. o: {size:"s"|"l", lazy, cls, attrs} */
export function cardHtml(c, db, o = {}) {
  const big = o.size === "l", lines = big ? cardLines(c, db) : [];
  if (big) { const len = lines.reduce((a, l) => a + l.b.length + l.t.length, lines.length > 2 ? 35 : 0);
    return `<div class="card big f-${esc(c.faction)} t-${esc(c.type)} r${+c.rarity} ${o.cls || ""}" ${o.attrs || ""}><div class="b-art">${art(c.id, c.type)}</div><div class="b-frame" style="background-image:url(art/ui/frame-${esc(c.faction)}${c.rarity === 4 ? "-gold" : ""}.svg)"></div>
      <div class="b-cost"><b>${+c.cost}</b></div><div class="b-name${long(c.name)}">${esc(c.name)}</div><div class="b-text${len > 118 ? " xxs xt" : len > 90 ? " xxs" : len > 58 ? " xs" : ""}">${lines.map((l) => `<p>${l.b ? `<b>${esc(l.b)}${l.kw ? "" : "."}</b> ` : ""}${esc(l.t)}</p>`).join("") || `<p><em>${esc(c.flavor || "")}</em></p>`}</div>
      ${c.type === "unit" ? `<div class="c-atk"><b>${+c.atk}</b></div><div class="c-hp"><b>${+c.hp}</b></div>` : ""}</div>`; }
  return `<div class="card f-${esc(c.faction)} t-${esc(c.type)} r${+c.rarity} ${o.cls || ""}" ${o.attrs || ""}>
    <div class="c-art">${art(c.id, c.type, o.lazy)}</div><div class="c-cost"><b>${+c.cost}</b></div><div class="c-name${long(c.name)}"><span>${esc(c.name)}</span></div>
    <div class="c-kw">${(c.kw || []).map(kwIcon).join("")}</div>
    ${c.type === "unit" ? `<div class="c-atk"><b>${+c.atk}</b></div><div class="c-hp"><b>${+c.hp}</b></div>` : ""}</div>`;
}
/** Существо на тропе: x — состояние, atk — атака с учётом артефакта, kw — свойства с учётом артефакта */
export function unitHtml(c, x, atk, kw) {
  return `<div class="card unit f-${esc(c.faction)} r${+c.rarity}${x.frozen ? " frozen" : ""}${x.sleep ? " sleep" : ""}${x.ward ? " ward" : ""}${x.mute ? " mute" : ""}${kw.includes("guard") ? " guard" : ""}" data-u="${+x.u}">
    <div class="c-art">${art(c.id, "unit")}</div><div class="c-name${long(c.name)}"><span>${esc(c.name)}</span></div><div class="c-kw">${kw.map(kwIcon).join("")}${!x.mute && c.fx?.death ? `<i class="kwi k-death" title="Тризна"><svg viewBox="0 0 24 24"><path d="M11 2h2v5h5v2h-5v13h-2V9H6V7h5z"/></svg></i>` : ""}</div>
    <div class="c-atk${statCls(atk, c.atk)}"><b>${atk}</b></div><div class="c-hp${x.hp < x.max ? " down" : statCls(x.hp, c.hp)}"><b>${+x.hp}</b></div></div>`;
}
export function zoomHtml(c, db, note = "") {
  const g = glossary(c), tk = Object.values(c.fx || {}).flat().filter((f) => f.do === "summon").map((f) => db.cards[f.card]).filter((x) => x && x.id !== c.id);
  return `<div class="zoom">${cardHtml(c, db, { size: "l" })}<div class="z-side"><small>${TYPE[c.type]} · ${RARITY[c.rarity].toLowerCase()} · ${esc(db.factions?.[c.faction]?.name || "")}</small>${note ? `<p>${esc(note)}</p>` : ""}${g.map(([a, b]) => `<p><b>${esc(a)}</b> — ${esc(b)}.</p>`).join("")}${tk.map((t) => `<p><b>${esc(t.name)}</b> ${t.atk}/${t.hp}${t.kw?.length ? ", " + t.kw.map((k) => KW[k][0]).join(", ") : ""}</p>`).join("")}${c.flavor && cardLines(c, db).length ? `<em>${esc(c.flavor)}</em>` : ""}</div></div>`;
}
