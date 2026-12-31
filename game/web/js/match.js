// Экран боя: рисует присланный хостом вид партии, проигрывает события и отправляет ходы.
import { atkOf, foeOf, hasKw, legalTargets } from "./engine.js"; import { cardHtml, unitHtml, zoomHtml, art, kwIcon } from "./card.js";
import { $, $$, ask, buzz, calmClass, esc, modal, morph, sleep, still, store, toast } from "./util.js"; import { play as snd } from "./sound.js"; import { cardLines, fxText, KW, plural } from "./text.js"; import { icon } from "./icons.js";
const SOFT = "cubic-bezier(.22,.8,.3,1)", SPRING = "cubic-bezier(.3,1.35,.5,1)", SWAY = "cubic-bezier(.45,0,.4,1)";
const EMO = ["Здравия!", "Хорошо сыграно", "Ого!", "Думаю…", "Ошибся", "Спасибо"];
const fire = `<svg viewBox="0 0 48 48"><path class="fl1" d="M26 3c3 9 14 14 14 27a16 16 0 0 1-32 1c0-7 4-11 7-15 1 4 3 6 6 7-2-8 0-15 5-20z"/><path class="fl2" d="M25 22c2 5 7 7 7 14a8 8 0 0 1-16 0c0-6 7-8 9-14z"/></svg>`;

export class Match {
  constructor({ root, db, send, onExit, again }) {
    Object.assign(this, { root, db, send, onExit, again }); this.q = []; this.tail = []; this.from = null; this.busy = false; this.v = null; this.sel = null; this.wait = null; this.ended = false;
    root.innerHTML = `<div class="match"><div class="chips"></div><div class="side foe"><div class="hero"></div><div class="hinfo"></div><button class="m-menu" aria-label="Меню">${icon("menu")}</button></div>
      <div class="lanes foe-l"></div><div class="mid"><i></i><span class="say"></span><i></i></div><div class="lanes my-l"></div>
      <div class="side me"><div class="hero"></div><button class="power"></button><button class="fire" aria-label="Сжечь карту">${fire}<b>+1</b></button><button class="end"></button></div>
      <div class="res"><div class="sparks"></div><div class="tleft"></div></div><div class="tip"></div><div class="hand"></div><svg class="arrow"><path/></svg></div>`;
    this.el = $(".match", root); this.el.addEventListener("pointerdown", (e) => this.down(e)); this.el.addEventListener("contextmenu", (e) => e.preventDefault());
    $(".m-menu", root).onclick = () => this.menu(); $(".end", root).onclick = () => this.endTurn(); $(".power", root).onclick = () => this.power(); $(".fire", root).onclick = () => this.burn();
    this.clock = setInterval(() => this.tick(), 250);
  }
  destroy() { this.dead = true; clearInterval(this.clock); this.unmove?.(); }
  $(q) { return $(q, this.el); }
  /** Сообщение хоста {view, ev, left} */
  push(m) { this.q.push({ ...m, at: Date.now() }); this.pump(); }
  async pump() { if (this.busy) return; this.busy = true;
    while (this.q.length && !this.dead) { const m = this.q.shift(); this.dl = m.left ? m.at + m.left : 0; this.wait = null;
      if (!this.v || m.begin) { this.v = m.view; this.ended = false; this.render(); if (m.begin) await this.intro(); }
      else { if (this.q.length < 4 && !document.hidden) { await this.animate(m.ev || []); await Promise.all(this.tail); } this.tail = []; this.v = m.view; }
      if (this.dead) return; this.render(); if (this.v.over && !this.ended) { this.ended = true; await sleep(500); this.finish(); } }
    this.busy = false; if (this.dead) return; this.render(); if (this.hint && !this.v.over) { const c = this.db.cards[this.hint]; this.hint = null; store.set("hint.relic", true); this.relicHint(c); }
    else if (this.free && !store.get("hint.spark", false)) { store.set("hint.spark", true); this.sparkHint(); } }

  get me() { return this.v.you; }
  get myTurn() { return this.v.active === this.me && !this.v.over && this.v.players[this.me].alive; }
  get free() { return this.myTurn && !this.busy && !this.wait; }
  topSeat() { const v = this.v, f = foeOf(v, this.me); if (this.peek !== undefined && v.players[this.peek]?.alive && this.peek !== this.me) return this.peek; if (v.active !== this.me && v.players[v.active].alive && v.players[v.active].team !== v.players[this.me].team && !v.over) return v.active; return f >= 0 ? f : (this.me + 1) % v.players.length; }

  // ---- отрисовка
  lanes(p) { return this.v.players[p].lanes.map((ln, l) => { const r = ln.relic && this.db.cards[ln.relic.id];
    return `<div class="lane${ln.unit ? "" : " solo"}" data-p="${p}" data-l="${l}">${r ? this.relic(r, ln.relic.dur) : ""}${ln.unit ? this.unit(p, l) : `<div class="slot"></div>`}</div>`; }).join(""); }
  /** Артефакт на тропе — маленькая карточка: арт, название (пока тропа свободна) и сколько ходов осталось */
  relic(c, dur) { return `<div class="relic f-${esc(c.faction)}" data-relic="${esc(c.id)}">${art(c.id, "relic")}<span>${esc(c.name)}</span><b>${dur ? `${+dur} ${plural(+dur, "ход", "хода", "ходов")}` : "навсегда"}</b></div>`; }
  unit(p, l) { const x = this.v.players[p].lanes[l].unit; return unitHtml(this.db.cards[x.id], x, atkOf(this.db, this.v, p, l), Object.keys(KW).filter((k) => hasKw(this.db, this.v, p, l, k))); }
  hero(p) { const x = this.v.players[p]; return `<div class="face f-${esc(this.db.heroes[x.hero].faction)}" data-h="${p}">${art("hero_" + x.hero, "unit")}</div><div class="hp${x.hp <= 8 ? " low" : ""}"><b>${Math.max(0, x.hp)}</b></div>`; }
  render() {
    const v = this.v; if (!v) return; const me = v.players[this.me], t = this.topSeat(), foe = v.players[t], H = this.db.heroes[me.hero]; this.top = t;
    this.el.classList.toggle("mine", this.myTurn); this.el.classList.toggle("fallen", !me.alive); this.el.classList.toggle("many", v.players.length > 2);
    const many = v.players.length > 2, target = foeOf(v, this.me), next = v.players.findIndex((x, i) => i !== this.me && x.alive && foeOf(v, i) === this.me);
    morph(this.$(".chips"), many ? v.players.map((x, i) => i === this.me ? "" : `<button class="chip f-${esc(this.db.heroes[x.hero].faction)}${i === t ? " on" : ""}${i === v.active ? " act" : ""}${x.alive ? "" : " out"}${x.team === me.team ? " ally" : ""}" data-chip="${i}"><span>${esc(x.name)}</span><b data-h2="${i}">${x.alive ? x.hp : "✕"}</b><small>${!x.alive ? "выбыл" : x.team === me.team ? "союзник" : i === target && i === next ? "ты бьёшь · бьёт тебя" : i === target ? "ты бьёшь" : i === next ? "бьёт тебя" : ""}</small></button>`).join("") : "");
    morph(this.$(".foe .hero"), this.hero(t));
    morph(this.$(".hinfo"), `<b>${esc(foe.name)}${foe.away ? " · нет связи" : ""}</b><small>${esc(this.db.heroes[foe.hero].name)}</small><div class="cnt"><span title="Искры"><i class="dia"></i>${foe.sparks}</span><span title="Карт в руке"><i class="bk"></i>${foe.handN}</span><span title="Карт в колоде"><i class="bk pile"></i>${foe.deck}</span></div>`);
    morph(this.$(".foe-l"), this.lanes(t)); morph(this.$(".my-l"), this.lanes(this.me)); morph(this.$(".me .hero"), this.hero(this.me));
    morph(this.$(".sparks"), "<em>Искры</em>" + Array.from({ length: this.db.rules.bank }, (_, i) => `<i class="spark${i < me.sparks ? " on" : ""}"></i>`).join("") + `<b>${me.sparks}</b><small>из ${this.db.rules.bank}</small>`);
    const pw = this.$(".power"); pw.innerHTML = `<b>${esc(H.power.name)}</b><small><i class="dia"></i>${H.power.cost}</small>`; pw.className = "power" + (me.power ? " used" : this.myTurn && me.sparks >= H.power.cost ? " can" : "") + (this.sel?.power ? " sel" : "");
    this.$(".fire").classList.toggle("can", this.myTurn && !me.burned && me.hand.length > 0);
    const e = this.$(".end"); e.textContent = v.over ? "Конец" : this.myTurn ? "Закончить ход" : "Ход врага"; if (!this.myTurn && !v.over && foe.team !== v.players[v.active].team) e.textContent = "Ждём"; e.classList.toggle("can", this.myTurn); e.classList.toggle("glow", this.myTurn && !this.anyMove());
    this.$(".say").textContent = v.over ? "" : this.myTurn ? "Твой ход" : `Ходит ${v.players[v.active].name}`;
    this.hand(); this.marks(); this.tick();
  }
  hand() { const me = this.v.players[this.me], h = this.$(".hand"), have = new Map($$(".inhand", h).map((x) => [+x.dataset.card, x]));
    h.querySelector(".spect")?.remove(); h.style.setProperty("--n", me.hand.length);
    me.hand.forEach((c, i) => { const d = this.db.cards[c.id]; let x = have.get(c.u); if (x && x.dataset.id !== c.id) x = null; if (!x) x = this.handCard(c); else have.delete(c.u);
      if (h.children[i] !== x) h.insertBefore(x, h.children[i] || null); this.place(x, i, me.hand.length); if (!this.unmove) this.unhook(x);
      x.classList.toggle("can", this.myTurn && d.cost <= me.sparks); x.classList.toggle("sel", this.sel?.u === c.u); });
    have.forEach((x) => x.remove()); if (!me.hand.length && !me.alive) h.innerHTML = `<p class="spect">Ты выбыл. Смотришь партию.</p>`; }
  handCard(c) { const t = document.createElement("div"); t.innerHTML = cardHtml(this.db.cards[c.id], this.db, { cls: "inhand", attrs: `data-card="${+c.u}" data-id="${esc(c.id)}"` }); return t.firstElementChild; }
  place(x, i, n) { x.style.setProperty("--i", i); x.style.setProperty("--a", (i - (n - 1) / 2).toFixed(1)); }
  fan() { const h = this.$(".hand"), c = $$(".inhand", h); h.style.setProperty("--n", c.length); c.forEach((x, i) => this.place(x, i, c.length)); }
  unhook(x) { x.classList.remove("drag"); x.style.removeProperty("--dx"); x.style.removeProperty("--dy"); }
  anyMove() { const me = this.v.players[this.me]; return me.hand.some((c) => this.db.cards[c.id].cost <= me.sparks); }
  tick() { const t = this.$(".tleft"); if (!this.v || !this.dl || this.v.over) { t.textContent = ""; return; } const s = Math.max(0, Math.ceil((this.dl - Date.now()) / 1000)); t.textContent = s <= 30 ? `${s} с` : ""; t.classList.toggle("hot", s <= 10); }

  // ---- выбор и подсветка
  card(u) { const c = this.v.players[this.me].hand.find((x) => x.u === u); return c && this.db.cards[c.id]; }
  marks() { $$(".ok,.aim", this.el).forEach((x) => x.classList.remove("ok", "aim", "busy")); this.el.classList.remove("choosing"); this.tip();
    const s = this.sel; if (!s || !this.myTurn) return;
    const c = s.power ? null : this.card(s.u), tk = s.power ? this.db.heroes[this.v.players[this.me].hero].power.target : c?.target;
    if (c && c.type !== "spell" && s.lane === undefined) { $$(".my-l .lane", this.el).forEach((x, l) => { x.classList.add("ok"); const n = this.v.players[this.me].lanes[l]; x.classList.toggle("busy", !!(c.type === "unit" ? n.unit : n.relic)); }); this.el.classList.add("choosing"); return; }
    if (tk) { for (const t of this.targets()) { const e = t.h !== undefined ? this.$(`.face[data-h="${t.h}"]`)?.parentElement : this.$(`.unit[data-u="${t.u}"]`); e?.classList.add("aim"); } this.el.classList.add("choosing"); } }
  targets() { const s = this.sel, H = this.db.heroes[this.v.players[this.me].hero]; const c = s.power ? null : this.card(s.u); const tk = s.power ? H.power.target : c?.target; if (!tk) return [];
    const old = s.lane !== undefined ? this.v.players[this.me].lanes[s.lane].unit?.u : null; return legalTargets(this.db, this.v, this.me, tk).filter((t) => t.u === undefined || t.u !== old); }
  tip() { const t = this.$(".tip"), s = this.sel; let h = "";
    if (s?.power) { const p = this.db.heroes[this.v.players[this.me].hero].power; h = `<b>${esc(p.name)}</b> ${esc(fxText(p.fx, this.db, p.target))} <u>Выбери цель</u>`; }
    else if (s) { const c = this.card(s.u); if (c) { const need = c.type !== "spell" && s.lane === undefined ? (c.cost > this.v.players[this.me].sparks ? `Нужно искр: ${c.cost}, у тебя ${this.v.players[this.me].sparks}` : "Выбери тропу") : c.target ? "Выбери цель" : "Нажми на поле, чтобы сыграть"; h = `<u>${need}</u>`; } }
    t.innerHTML = h; t.classList.toggle("on", !!h); }
  select(s) { this.sel = s; $$(".inhand", this.el).forEach((e) => e.classList.toggle("sel", +e.dataset.card === s?.u)); this.$(".power").classList.toggle("sel", !!s?.power); this.marks(); if (s) snd("pick"); }
  act(a) { if (!this.free) return; this.sel = null; this.wait = true; setTimeout(() => { this.wait = null; if (!this.busy && !this.dead) this.hand(); }, 2500); this.send({ t: "act", a }); }
  /** Продолжить розыгрыш выбранной карты: тропа → цель → отправка */
  commit(x = {}) { const s = this.sel; if (!s || !this.free) return; Object.assign(s, x);
    if (s.power) { if (s.target) this.act({ t: "power", target: s.target }); return; }
    const c = this.card(s.u), me = this.v.players[this.me]; if (!c) return this.select(null);
    if (c.cost > me.sparks) { this.poor(c.cost); return this.select(null); }
    if (c.type !== "spell" && s.lane === undefined) return this.marks();
    if (c.target && !s.target) { const t = this.targets(); if (t.length) return this.marks(); if (c.type === "spell") { this.nope("Нет подходящей цели"); return this.select(null); } }
    const old = c.type === "unit" && me.lanes[s.lane]?.unit, relic = c.type === "relic" && me.lanes[s.lane]?.relic, own = s.target?.u && me.lanes.some((l) => l.unit?.u === s.target.u) && c.fx?.play?.some((f) => f.do === "destroy" && f.to === "target");
    const nm = (id) => `«${this.db.cards[id].name}»`, go = () => this.act({ t: "play", u: s.u, lane: s.lane, target: s.target });
    if (!old && !relic && !own) return go();
    ask(own ? `${nm(c.id)} уничтожит твоё же существо. Точно?` : `Тропа занята. ${nm(c.id)} встанет вместо ${nm((old || relic).id)}, и та карта пропадёт.`, own ? "Уничтожить" : "Заменить").then((ok) => { if (this.dead || this.sel !== s) return; if (ok && this.free) go(); else this.select(null); }); }
  /** Не хватает искр: сказать сколько и показать где */
  poor(n) { const have = this.v.players[this.me].sparks; this.nope(`Нужно искр: ${n}, у тебя ${have}`); const b = this.$(".sparks"); this.shake(b, 7); this.glow(b, 1.5); }
  nope(t) { toast(t); buzz(25); snd("nope"); }
  power() { if (!this.v) return; const me = this.v.players[this.me], H = this.db.heroes[me.hero], p = H.power;
    if (!this.free || me.power || me.sparks < p.cost) { modal(`<div class="pinfo">${art("hero_" + me.hero, "unit")}<h3>${esc(p.name)}</h3><p>${esc(fxText(p.fx, this.db, p.target))}</p><small>Стоит ${p.cost} искры, раз за ход.${me.power ? " Уже использовано." : ""}</small></div>`); return; }
    if (this.sel?.power) return this.select(null);
    if (!p.target) return this.act({ t: "power" });
    this.select({ power: true }); if (!this.targets().length) { this.select(null); this.nope("Нет подходящей цели"); } }
  burn(u = this.sel?.u) { if (!this.free) return; const me = this.v.players[this.me]; if (me.burned) return this.nope("Сжигать можно одну карту за ход"); if (!u) return toast("Выбери карту и нажми на огонь — получишь искру"); this.act({ t: "burn", u }); }
  async endTurn() { if (!this.free) return; this.select(null); this.act({ t: "end" }); }
  menu() { const m = modal(`<h3>Партия</h3><div class="emos">${EMO.map((x, i) => `<button class="btn ghost" data-em="${i}">${x}</button>`).join("")}</div><button class="btn ghost" data-calm>${still() ? "Включить анимации" : "Убрать анимации"}</button><button class="btn ghost" data-out>${this.v?.over || !this.v?.players[this.me].alive ? "Выйти из-за стола" : "Сдаться"}</button><button class="btn" data-close>Играть дальше</button>`);
    $$("[data-em]", m.el).forEach((b) => (b.onclick = () => { this.send({ t: "emote", i: +b.dataset.em }); m(); })); $("[data-calm]", m.el).onclick = () => { store.set("calm", !store.get("calm", false)); calmClass(); m(); };
    $("[data-out]", m.el).onclick = async () => { m(); if (!this.v || this.v.over || !this.v.players[this.me].alive) return this.onExit(); if (await ask("Сдаться? Партия будет проиграна.", "Сдаться")) this.send({ t: "act", a: { t: "concede" } }); }; }
  emote(p, i) { const e = p === this.me ? this.$(".me .hero") : p === this.top ? this.$(".foe .hero") : this.$(`[data-chip="${p}"]`); if (!e || !EMO[i]) return; const b = document.createElement("div"); b.className = "bubble" + (p === this.me ? " low" : ""); b.textContent = EMO[i]; const r = e.getBoundingClientRect(); b.style.left = r.left + "px"; b.style.top = (p === this.me ? r.top - 40 : r.bottom + 6) + "px"; this.el.append(b); setTimeout(() => b.remove(), 2200); }

  // ---- жесты: нажатие, перетаскивание, удержание
  hit(x, y) { const e = document.elementFromPoint(x, y); if (!e) return {}; const u = e.closest(".unit"), h = e.closest(".hero"), l = e.closest(".lane"); return { u: u ? +u.dataset.u : undefined, h: h ? +h.firstElementChild.dataset.h : undefined, lane: l && +l.dataset.p === this.me ? +l.dataset.l : undefined, field: !!e.closest(".lanes,.mid"), fire: !!e.closest(".fire") }; }
  down(e) { if (!this.v || e.button) return; const t = e.target;
    const chip = t.closest("[data-chip]"); if (chip) { this.peek = this.peek === +chip.dataset.chip ? undefined : +chip.dataset.chip; if (!this.busy) this.render(); return; }
    if (t.closest("button")) return; e.preventDefault(); this.unmove?.();
    const ce = t.closest("[data-card]"), x0 = e.clientX, y0 = e.clientY; let drag = false, long = false, x = x0, y = y0;
    const info = () => ce ? this.card(+ce.dataset.card) : t.closest(".unit") ? this.unitInfo(+t.closest(".unit").dataset.u) : t.closest(".relic") ? this.db.cards[t.closest(".relic").dataset.relic] : null;
    const hold = setTimeout(() => { if (drag) return; const c = info(); if (c) { long = true; this.zoom(c); buzz(12); } }, 380);
    const move = (ev) => { x = ev.clientX; y = ev.clientY; if (!drag && !long && ce && Math.hypot(x - x0, y - y0) > 12) { drag = true; clearTimeout(hold); this.select({ u: +ce.dataset.card }); ce.classList.add("drag"); }
      if (drag) { const live = this.$(`[data-card="${ce.dataset.card}"]`); if (!live) return; const c = this.card(+ce.dataset.card); live.classList.add("drag"); live.style.setProperty("--dx", x - x0 + "px"); live.style.setProperty("--dy", y - y0 + "px"); if (!c) return; const g = this.hit(x, y); $$(".over", this.el).forEach((z) => z.classList.remove("over")); if (g.fire) this.$(".fire").classList.add("over"); else if (c.type !== "spell" && g.lane !== undefined) this.$(`.my-l .lane[data-l="${g.lane}"]`)?.classList.add("over"); } };
    const up = () => { this.unmove(); $$(".over", this.el).forEach((z) => z.classList.remove("over")); if (long) return;
      if (drag) { const live = this.$(`[data-card="${ce.dataset.card}"]`); const g = this.hit(x, y); if (live) setTimeout(() => { if (!this.wait) this.unhook(live); }); if (!this.sel) return; const c = this.card(this.sel.u); if (!c) return;
        if (!this.free) { this.select(null); if (g.field) this.nope(this.myTurn ? "Подожди немного" : "Сейчас не твой ход"); return; }
        if (g.fire) return this.burn(this.sel.u); if (!g.field && g.u === undefined && g.h === undefined) return this.select(null);
        if (c.type !== "spell") return g.lane !== undefined ? this.commit({ lane: g.lane }) : this.select(null); return this.commit({ target: this.pick(g) }); }
      this.tap(ce, x, y); };
    const stop = () => { clearTimeout(hold); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", cancel); this.unmove = null; };
    const cancel = () => { stop(); const live = ce && this.$(`[data-card="${ce.dataset.card}"]`); if (live) this.unhook(live); if (drag) this.select(null); };
    this.unmove = stop; addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", cancel); }
  pick(g) { return this.targets().find((t) => (t.u !== undefined && t.u === g.u) || (t.h !== undefined && t.h === g.h)); }
  tap(ce, x, y) { const g = this.hit(x, y), s = this.sel;
    if (ce) { const u = +ce.dataset.card; if (s?.u === u) { this.zoom(this.card(u)); return; } return this.select({ u }); }
    if (s && this.free) { const c = s.power ? null : this.card(s.u);
      if (c && c.type !== "spell" && s.lane === undefined) { if (g.lane !== undefined) return this.commit({ lane: g.lane }); }
      else if (s.power || c?.target) { const t = this.pick(g); if (t) return this.commit({ target: t }); } else if (g.field || g.u || g.h !== undefined) return this.commit(); }
    if (g.u) { const c = this.unitInfo(g.u); if (c && !s) return this.zoom(c); } const rl = document.elementFromPoint(x, y)?.closest(".relic"); if (rl && !s) return this.zoom(this.db.cards[rl.dataset.relic]);
    if (g.h !== undefined && !s) { const p = this.v.players[g.h], H = this.db.heroes[p.hero]; modal(`<div class="pinfo">${art("hero_" + p.hero, "unit")}<h3>${esc(H.name)}</h3><small>${esc(H.title || "")} · ${esc(p.name)}</small><p><b>${esc(H.power.name)}</b> (${H.power.cost}): ${esc(fxText(H.power.fx, this.db, H.power.target))}</p><em>${esc(H.lore || "")}</em></div>`); }
    this.select(null); }
  unitInfo(u) { for (const p of this.v.players) for (const l of p.lanes) if (l.unit?.u === u) { const x = l.unit; return { ...this.db.cards[x.id], _x: x }; } return null; }
  zoom(c) { if (!c) return; const x = c._x, n = []; if (x) { if (x.mute) n.push("Предано забвению: свойства и эффекты не действуют."); if (x.frozen) n.push("В Морозе: пропустит ближайший удар."); if (x.sleep) n.push("Только вышло на тропу, ударит со следующего хода."); n.push(`Сейчас: атака ${x.atk}, здоровье ${x.hp} из ${x.max}.`); } modal(zoomHtml(c, this.db, n.join(" ")), { cls: "z" }); }

  /** Один раз, в первый свой ход */
  sparkHint() { const R = this.db.rules; modal(`<div class="pinfo hint"><h3>Искры</h3><div class="sparks big">${'<i class="spark on"></i>'.repeat(3)}</div><p>Карты играют за искры. Цена написана на карте слева вверху, твой запас показан прямо над рукой.</p><p>Каждый ход приходит ещё ${R.income}, копить можно до ${R.bank}. Не хватает одной? Перетащи ненужную карту в огонь: раз за ход это даёт +1.</p><p>Карты с золотой каймой можно сыграть прямо сейчас.</p><button class="btn" data-close>Понятно</button></div>`); }
  /** Один раз, при первом артефакте на столе */
  relicHint(c) { modal(`<div class="pinfo hint"><h3>Это артефакт</h3>${this.relic(c, c.dur)}<p><b>${esc(c.name)}.</b> ${cardLines(c, this.db).map((l) => `${l.b ? `${esc(l.b)}${l.kw ? "" : "."} ` : ""}${esc(l.t)}`).join(" ")}</p><p>Артефакт лежит на тропе рядом с существом и места у него не занимает. Внизу подписано, сколько ходов он ещё продержится.</p><small>Удержи палец на любой карте, чтобы прочитать её.</small><button class="btn" data-close>Понятно</button></div>`); }

  // ---- анимация событий
  uEl(u) { return this.$(`.unit[data-u="${u}"]`); }
  hEl(p) { return p === this.me ? this.$(".me .hero") : p === this.top ? this.$(".foe .hero") : this.$(`[data-chip="${p}"]`); }
  float(el, txt, cls) { if (!el) return; const r = el.getBoundingClientRect(), f = document.createElement("div"); f.className = "float " + cls; f.textContent = txt; f.style.left = r.left + r.width / 2 + "px"; f.style.top = r.top + r.height / 2 + "px"; this.el.append(f); setTimeout(() => f.remove(), 1250); }
  embers(el, n = 14, cls = "") { if (!el || still()) return; const r = el.getBoundingClientRect(); for (let i = 0; i < n; i++) { const d = document.createElement("i"); d.className = "ember " + cls; d.style.left = r.left + Math.random() * r.width + "px"; d.style.top = r.top + r.height * (0.4 + Math.random() * 0.6) + "px"; this.el.append(d); d.animate([{ transform: "translate(0,0) rotate(45deg)", opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 50}px,${-40 - Math.random() * 70}px) rotate(200deg)`, opacity: 0 }], { duration: 750 + Math.random() * 650, easing: SOFT }).onfinish = () => d.remove(); } }
  shake(el, k = 6) { if (!el || still()) return; try { el.animate([0, 1, -0.75, 0.45, -0.2, 0].map((x) => ({ transform: `translateX(${x * k}px)` })), { duration: 420, easing: "ease-out", composite: "add" }); } catch {} }
  glow(el, k = 1.45) { if (!el || still()) return; el.animate([{ filter: "brightness(1)" }, { filter: `brightness(${k})`, offset: 0.25 }, { filter: "brightness(1)" }], { duration: 460, easing: "ease-out" }); }
  bump(el) { if (!el || still()) return; el.animate([{ transform: "scale(1)" }, { transform: "scale(1.45)", offset: 0.3 }, { transform: "scale(1)" }], { duration: 420, easing: SOFT }); }
  /** Перелёт элемента из прежнего места на экране */
  fly(el, r, o = {}) { if (!el || !r) return; const q = el.getBoundingClientRect(), k = r.width / q.width; return this.anim(el, [{ transform: `translate(${r.left + r.width / 2 - q.left - q.width / 2}px,${r.top + r.height / 2 - q.top - q.height / 2}px) scale(${k})` }, { transform: "translateY(-10px) scale(1.07)", offset: 0.72 }, { transform: "none" }], { duration: 480, easing: SOFT, ...o }); }
  async anim(el, kf, o) { if (!el || still()) return; try { await el.animate(kf, o).finished; } catch {} }
  setStat(u, k, val) { const e = this.uEl(u)?.querySelector(k + " b"); if (e && e.textContent !== String(Math.max(0, val))) { e.textContent = Math.max(0, val); this.bump(e); } }
  drop(p, l, html) { const ln = this.$(`.lane[data-p="${p}"][data-l="${l}"]`); if (!ln) return null; ln.querySelector(".slot,.unit")?.remove(); ln.classList.toggle("solo", !html.includes("data-u=")); ln.insertAdjacentHTML("beforeend", html); return ln.lastElementChild; }
  async showCard(c, p) { // показать, что сыграл соперник
    if (!c || p === this.me) return; const d = document.createElement("div"); d.className = "played"; d.innerHTML = cardHtml(c, this.db, { size: "l" }); this.el.append(d); await this.anim(d, [{ opacity: 0, transform: "translateY(-26vh) scale(.55) rotate(-5deg)" }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }], { duration: 440, easing: SOFT }); await sleep(750); await this.anim(d, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-12px) scale(.94)" }], { duration: 240, easing: SWAY }); d.remove(); }
  /** Своё заклинание или артефакт: карта поднимается из руки и растворяется */
  async rise(x, cls) { if (!x) return; const r = x.getBoundingClientRect(), g = x.cloneNode(true); g.className = x.className.replace(/inhand|drag|sel|can/g, "") + " lifted " + (cls || ""); g.removeAttribute("data-card"); g.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`; this.el.append(g); x.remove(); this.fan();
    const b = "translate(-50%,-50%)"; await this.anim(g, [{ transform: b, opacity: 1 }, { transform: b + " translateY(-46px) scale(1.16)", opacity: 1, offset: 0.55 }, { transform: b + " translateY(-78px) scale(1.2)", opacity: 0 }], { duration: 560, easing: SOFT }); g.remove(); }
  async animate(ev) {
    this.select(null); this.$(".end").classList.remove("can", "glow"); const S = still() ? 0.35 : 1;
    for (const e of ev) { if (this.dead) return; const el = e.u !== undefined ? this.uEl(e.u) : null;
      switch (e.e) {
        case "play": { const c = this.db.cards[e.card.id], x = e.p === this.me ? this.$(`[data-card="${e.card.u}"]`) : null; snd(c.type === "spell" ? "spell" : "play"); if (x && c.type === "unit") { this.from = x.getBoundingClientRect(); x.remove(); this.fan(); } else if (x) { this.embers(x, 9, "gold"); await this.rise(x); } await this.showCard(c, e.p); break; }
        case "burn": { snd("burn"); if (e.p === this.me) $$(".sparks .spark", this.el).forEach((x, i) => x.classList.toggle("on", i < e.now)); if (e.p === this.me) { const x = this.$(`[data-card="${e.card.u}"]`); this.embers(x || this.$(".fire"), 22); this.bump(this.$(".fire svg")); await this.rise(x, "burning"); } else { this.float(this.hEl(e.p), "сжёг карту", "note"); await this.showCard(this.db.cards[e.card.id], e.p); } break; }
        case "summon": { const x = e.unit, c = this.db.cards[x.id], n = this.drop(e.p, e.l, unitHtml(c, x, x.atk, x.kw)); if (n) { snd("play"); n.style.zIndex = 6; if (this.from) await this.fly(n, this.from); else await this.anim(n, [{ transform: `translateY(${e.p === this.me ? 30 : -30}px) scale(.8)`, opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: "none", opacity: 1 }], { duration: 420, easing: SPRING }); this.from = null; n.style.zIndex = ""; this.glow(n, 1.2); } break; }
        case "replace": this.drop(e.p, e.l, `<div class="slot"></div>`); break;
        case "relic": { if (!store.get("hint.relic", false)) this.hint = e.id; const ln = this.$(`.lane[data-p="${e.p}"][data-l="${e.l}"]`); if (ln) { ln.querySelector(".relic")?.remove(); ln.insertAdjacentHTML("afterbegin", this.relic(this.db.cards[e.id], this.db.cards[e.id].dur)); await this.anim(ln.firstElementChild, [{ transform: "scale(1.9) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 440, easing: SPRING }); } break; }
        case "attack": { snd("swing"); const a = this.uEl(e.u), t = e.t !== undefined ? this.uEl(e.t) : this.hEl(e.h); if (a && t) { const r = a.getBoundingClientRect(), q = t.getBoundingClientRect(), dx = (q.left + q.width / 2 - r.left - r.width / 2) * 0.62, dy = (q.top + q.height / 2 - r.top - r.height / 2) * 0.62; a.style.zIndex = 5; await this.anim(a, [{ transform: "none" }, { transform: `translate(${-dx * 0.12}px,${-dy * 0.12}px) scale(1.06)`, offset: 0.42, easing: "cubic-bezier(.5,0,.85,.5)" }, { transform: `translate(${dx}px,${dy}px) scale(1.04)` }], { duration: 400, easing: SWAY }); this.tail.push(this.anim(a, [{ transform: `translate(${dx}px,${dy}px) scale(1.04)` }, { transform: "none" }], { duration: 480, easing: SOFT }).then(() => { a.style.zIndex = ""; })); } break; }
        case "dmg": { const t = el || (e.h !== undefined ? this.hEl(e.h) : null); if (!t) break; this.float(t, "−" + e.n, "dmg"); this.shake(t, e.h !== undefined ? 8 : 5); this.glow(t); if (e.h !== undefined) { snd("hero"); const b = t.querySelector(".hp b,[data-h2]"); if (b) { b.textContent = Math.max(0, e.hp); this.bump(b); } if (e.h === this.me) { if (e.hp <= 8 && e.hp > 0 && e.hp + e.n > 8) snd("tension"); buzz(40); this.el.classList.add("hurt"); setTimeout(() => this.el.classList.remove("hurt"), 320); } } else { snd("hit"); this.setStat(e.u, ".c-hp", e.hp); } await sleep(240 * S); break; }
        case "heal": { const t = el || this.hEl(e.h); this.float(t, "+" + e.n, "heal"); this.embers(t, 8, "leaf"); this.glow(t, 1.25); snd("heal"); if (e.h !== undefined) { const b = t?.querySelector(".hp b,[data-h2]"); if (b) { b.textContent = e.hp; this.bump(b); } } else this.setStat(e.u, ".c-hp", e.hp); await sleep(260 * S); break; }
        case "death": case "destroy": if (e.e === "destroy") { this.shake(el, 4); break; } if (el) { snd("death"); this.embers(el, 10, "ink"); await this.anim(el, [{ opacity: 1, transform: "none", filter: "grayscale(0)" }, { opacity: 0.85, transform: "scale(.97)", filter: "grayscale(1)", offset: 0.4 }, { opacity: 0, transform: "translateY(14px) scale(.86) rotate(2deg)", filter: "grayscale(1)" }], { duration: 480, easing: SWAY }); el.outerHTML = `<div class="slot"></div>`; } break;
        case "bounce": if (el) { await this.anim(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${el.closest(".my-l") ? 70 : -70}px) scale(.8)` }], { duration: 400, easing: SWAY }); el.outerHTML = `<div class="slot"></div>`; } break;
        case "buff": if (el) { this.float(el, `${e.atk >= 0 ? "+" : "−"}${Math.abs(e.atk)}/${e.hp >= 0 ? "+" : "−"}${Math.abs(e.hp)}`, "buff"); for (const [k, n] of [[".c-atk", e.atk], [".c-hp", e.hp]]) { const b = el.querySelector(k + " b"); if (b && n) { b.textContent = Math.max(0, +b.textContent + n); this.bump(b); } } this.glow(el, 1.25); snd("buff"); await sleep(260 * S); } break;
        case "kw": if (el) { this.float(el, KW[e.k]?.[0], "note"); snd("buff"); await sleep(200 * S); } break;
        case "ward": if (el) { el.classList.remove("ward"); this.float(el, "Оберег!", "note"); snd("ward"); await sleep(200 * S); } break;
        case "freeze": if (el) { el.classList.add("frozen"); this.glow(el, 1.6); snd("freeze"); await sleep(280 * S); } break;
        case "thaw": if (el) { this.shake(el, 3); await sleep(150 * S); el.classList.remove("frozen"); } break;
        case "silence": if (el) { el.classList.add("mute"); this.float(el, "Забвение", "note"); await sleep(200 * S); } break;
        case "trigger": { const t = e.relic ? this.$(`.lane[data-p="${e.relic.p}"][data-l="${e.relic.l}"] .relic`) : el; await this.anim(t, [{ transform: "none", filter: "brightness(1)" }, { transform: "scale(1.09)", filter: "brightness(1.3)", offset: 0.4 }, { transform: "none", filter: "brightness(1)" }], { duration: 380, easing: SWAY }); break; }
        case "power": { const p = this.db.heroes[this.v.players[e.p].hero].power; snd("spell"); this.float(this.hEl(e.p), p.name, "note"); this.embers(this.hEl(e.p), 12, "gold"); this.glow(this.hEl(e.p), 1.35); await sleep(420 * S); break; }
        case "draw": if (e.p === this.me && e.card) { snd("draw"); const x = this.handCard(e.card); this.$(".hand").append(x); this.fan(); this.tail.push(this.anim(x, [{ transform: "translate(46vw,-30vh) rotate(24deg) scale(.55)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: getComputedStyle(x).transform, opacity: 1 }], { duration: 520, easing: SOFT })); await sleep(190 * S); } break;
        case "overdraw": this.float(this.hEl(e.p), "Рука полна", "note"); await sleep(250 * S); break;
        case "discard": this.float(this.hEl(e.p), `Сгорела: ${this.db.cards[e.card.id].name}`, "note"); snd("burn"); if (e.p === this.me) await this.rise(this.$(`[data-card="${e.card.u}"]`), "burning"); await sleep(300 * S); break;
        case "fatigue": this.float(this.hEl(e.p), "Колода пуста", "note"); await sleep(250 * S); break;
        case "shatter": { const r = this.$(`.lane[data-p="${e.p}"][data-l="${e.l}"] .relic`); if (r) { snd("death"); await this.anim(r, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.5) rotate(12deg)" }], { duration: 380, easing: SOFT }); r.remove(); } break; }
        case "spark": case "coin": if (e.p === this.me) { $$(".sparks .spark", this.el).forEach((x, i) => x.classList.toggle("on", i < e.now)); this.$(".sparks b").textContent = e.now; snd("spark"); } break;
        case "fallen": this.float(this.hEl(e.p), "Глава окончена", "note"); snd("death"); this.embers(this.hEl(e.p), 20); await sleep(500 * S); break;
        case "turn": { this.v.active = e.p; if (e.p === this.me) { snd("turn"); buzz(20); await this.banner("Твой ход"); } else { snd("foeturn"); this.$(".say").textContent = `Ходит ${this.v.players[e.p].name}`; this.el.classList.remove("mine"); await sleep(120 * S); }
          if (this.v.players.length > 2 && this.top !== this.topSeat()) { const k = ev.slice(ev.indexOf(e)); if (k.length) this.softSwap(); } break; }
      } } }
  softSwap() { this.top = this.topSeat(); morph(this.$(".foe .hero"), this.hero(this.top)); morph(this.$(".foe-l"), this.lanes(this.top)); for (const q of [".foe .hero", ".foe-l"]) this.anim(this.$(q), [{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: SOFT }); }
  async banner(t) { const b = document.createElement("div"); b.className = "banner"; b.innerHTML = `<span>${esc(t)}</span>`; this.el.append(b); await this.anim(b, [{ opacity: 0, transform: "scale(.94,.5)" }, { opacity: 1, transform: "none", offset: 0.28 }, { opacity: 1, transform: "none", offset: 0.74 }, { opacity: 0, transform: "scale(1.02,.8)" }], { duration: 1050, easing: SWAY }); b.remove(); }
  async intro() { const v = this.v, a = v.players[this.me], f = v.players[foeOf(v, this.me)], d = document.createElement("div"); d.className = "intro"; const side = (x) => `<div class="f-${esc(this.db.heroes[x.hero].faction)}">${art("hero_" + x.hero)}<b>${esc(x.name)}</b><small>${esc(this.db.heroes[x.hero].name)}</small></div>`;
    d.innerHTML = `${side(f)}<span>против</span>${side(a)}<p>${v.active === this.me ? `Ты ходишь первым. У соперника +${this.db.rules.late} здоровья` : `Первым ходит ${esc(v.players[v.active].name)}. У тебя за это +${this.db.rules.late} здоровья`}</p>`; this.el.append(d); await sleep(still() ? 900 : 1700); await this.anim(d, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.05)" }], { duration: 480, easing: SWAY }); d.remove(); }
  finish() { const v = this.v, w = v.over.team, win = w !== null && w === v.players[this.me].team, names = v.players.filter((x) => x.team === w).map((x) => x.name).join(" и ");
    const st = store.get("stat", { w: 0, l: 0 }); if (win) st.w++; else st.l++; store.set("stat", st); snd(win ? "win" : "lose");
    const m = modal(`<div class="result ${win ? "win" : ""}">${art("hero_" + v.players[this.me].hero)}<h2>${win ? "Победа" : w === null ? "Ничья" : "Поражение"}</h2><p>${win ? "Твоя глава вписана в Летопись." : w === null ? "Обе главы оборвались на одной строке." : `Главу дописывает ${esc(names)}.`}</p>${this.again ? `<button class="btn" data-again>К столу</button>` : `<p class="muted">Хост может начать новую партию</p>`}<button class="btn ghost" data-exit>В меню</button></div>`, { sticky: true });
    this.endModal = m; $("[data-again]", m.el)?.addEventListener("click", () => { m(); this.again(); }); $("[data-exit]", m.el).onclick = () => { m(); this.onExit(); }; }
}
