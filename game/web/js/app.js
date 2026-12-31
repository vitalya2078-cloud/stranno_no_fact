// Экраны: меню, одиночная игра, Wi-Fi, лобби, колоды, правила, настройки. Бой — в match.js, правила — в engine.js.
import { deckError, makeDb } from "./engine.js"; import { autoDeck } from "./ai.js"; import { MODES, PROTO, Table } from "./table.js"; import { native, onNet, inApp } from "./net.js";
import { Match } from "./match.js"; import { icon } from "./icons.js"; import { art, cardHtml, kwIcon, zoomHtml } from "./card.js"; import { fxText, KW, plural, WHEN, WHEN_HELP } from "./text.js";
import { $, $$, ask, esc, key, modal, store, toast, topModal, calmClass } from "./util.js"; import { applyVolume, hush, initSound, play as snd, playMusic } from "./sound.js";

const app = $("#app"); let content, db, cur = "menu", back = null, link = null, match = null, upd = {};
const ver = JSON.parse(native.versions());
const screen = (name, html, onBack = menu) => { match?.destroy(); match = null; app.className = "s-" + name + (cur !== name || !app.firstChild ? " enter" : ""); cur = name; back = onBack; app.innerHTML = html; app.scrollTop = 0; playMusic("menu"); };
const top = (t) => `<header class="top"><button class="back" data-back aria-label="Назад">${icon("back")}</button><h2>${t}</h2></header>`;
app.addEventListener("click", (e) => { if (e.target.closest("button")) snd("tap"); if (e.target.closest("[data-back]")) goBack(); });
document.addEventListener("click", (e) => { const z = e.target.closest("#over button"); if (z) snd("tap"); });
function goBack() { const m = topModal(); if (m) { if (!m.sticky) m.close(); return; } if (match) return match.menu(); if (back) back(); else quit(); }
async function quit() { if (await ask("Закрыть игру?", "Выйти", "Остаться")) native.exit(); }

// ---- колоды
const heroes = () => Object.values(db.heroes);
export function deckOf(h) { const d = store.get("decks", {})[h]; if (d && !deckError(db, h, d)) return d; let r = 11; return autoDeck(db, h, () => (r = (r * 16807) % 2147483647) / 2147483647); }
const saveDeck = (h, d) => store.set("decks", { ...store.get("decks", {}), [h]: d });
const myHero = () => (db.heroes[store.get("hero")] ? store.get("hero") : heroes()[0].id);
const myName = () => store.get("name", "") || "Летописец";
const hello = () => ({ t: "hello", proto: PROTO, key: key(), name: myName(), hero: myHero(), deck: deckOf(myHero()) });
const heroPick = (sel = myHero()) => `<div class="heroes">${heroes().map((h) => `<button class="hcard f-${esc(h.faction)}${h.id === sel ? " on" : ""}" data-hero="${esc(h.id)}">${art("hero_" + h.id)}<b>${esc(h.name)}</b><small>${esc(db.factions[h.faction].name)}</small></button>`).join("")}</div><div class="hdesc"></div>`;
function bindHeroes(r, f) { const show = () => { const h = db.heroes[myHero()]; $(".hdesc", r).innerHTML = `<b>${esc(h.power.name)}</b> ${esc(fxText(h.power.fx, db, h.power.target))} <small>${h.power.cost} искры, раз за ход</small>`; }; show();
  $$("[data-hero]", r).forEach((b) => (b.onclick = () => { store.set("hero", b.dataset.hero); $$("[data-hero]", r).forEach((x) => x.classList.toggle("on", x === b)); show(); f?.(); })); }

// ---- меню
function menu() {
  leaveTable(); screen("menu", `<div class="title"><small>Летопись троп</small><h1>Хроники<br>Эльтара</h1></div>
    <nav><button class="btn big" data-go="solo">${icon("solo")}Одиночная игра</button><button class="btn big" data-go="wifi">${icon("wifi")}Игра по Wi-Fi</button><div class="row"><button class="btn ghost" data-go="decks">${icon("decks")}Колоды</button><button class="btn ghost" data-go="rules">${icon("rules")}Как играть</button></div><div class="row"><button class="btn ghost" data-go="settings">${icon("settings")}Настройки</button><button class="btn ghost" data-go="quit">${icon("quit")}Выход</button></div></nav><div class="upd"></div><div class="flies">${"<i></i>".repeat(9)}</div>`, null);
  const go = { solo, wifi, decks, rules, settings, quit }; $$("[data-go]", app).forEach((b) => (b.onclick = () => go[b.dataset.go]())); showUpd();
}

// ---- одиночная игра
function solo() {
  const o = store.get("solo", { mode: "duel", level: 0 });
  screen("solo", `${top("Одиночная игра")}<h3>Твой Летописец</h3>${heroPick()}<h3>Партия</h3><div class="seg" data-k="mode">${[["duel", "Дуэль"], ["ring", "Круг на троих"], ["teams", "2 на 2"]].map(([k, t]) => `<button data-v="${k}">${t}</button>`).join("")}</div>
    <h3>Соперник</h3><div class="seg" data-k="level"><button data-v="0">Новичок</button><button data-v="1">Опытный</button></div><button class="btn big go">В бой</button>`);
  bindHeroes(app); const paint = () => $$(".seg", app).forEach((s) => $$("button", s).forEach((b) => b.classList.toggle("on", b.dataset.v === String(o[s.dataset.k])))); paint();
  $$(".seg button", app).forEach((b) => (b.onclick = () => { const k = b.parentElement.dataset.k; o[k] = k === "level" ? +b.dataset.v : b.dataset.v; store.set("solo", o); paint(); }));
  $(".go", app).onclick = () => { hostTable({ solo: true, mode: o.mode, level: o.level }); for (let i = MODES[o.mode].min; i > 1; i--) link.send({ t: "bot" }); link.send({ t: "start" }); };
}

// ---- связь со столом
function leaveTable() { const l = link; link = null; l?.close(); match?.destroy(); match = null; $$("#over .modal").forEach((m) => m.remove()); }
function hostTable({ solo = false, mode = "duel", level = 1 } = {}) {
  leaveTable(); let ips = [], port = 0; const me = { solo, host: true, db };
  const table = new Table({ content, mode, level, turnSec: solo ? 0 : store.get("turnSec", 90), send: (c, m) => { if (c === 0) queueMicrotask(() => link === me && receive(structuredClone(m))); else native.send(c, JSON.stringify(m)); }, onInfo: (i) => { if (!solo) native.setInfo(JSON.stringify({ ...i, proto: PROTO })); } });
  let off = () => {};
  if (!solo) { off = onNet((e) => { if (e.type === "msg") { let m; try { m = JSON.parse(e.data); } catch { return; } table.onMessage(e.id, m); } else if (e.type === "closed") table.onClosed(e.id); });
    try { const r = JSON.parse(native.host(JSON.stringify({ name: myName(), mode, n: 1, max: MODES[mode].max, proto: PROTO }))); ips = r.ips; port = r.port; } catch { off(); toast("Не удалось открыть стол. Проверь Wi-Fi."); return false; } }
  Object.assign(me, { ips, port, table, send: (m) => table.onMessage(0, m), close: () => { table.close(); off(); if (!solo) setTimeout(() => { if (!link || link.solo) native.stop(); }, 300); } });
  link = me; table.onMessage(0, hello()); return true;
}
function joinTable(ip, port) {
  leaveTable(); let id = null, tries = 0, dead = false, seated = false, t; const me = { host: false, db };
  const dial = () => { if (!dead) native.connect(ip, port); };
  const retry = () => { if (dead) return; id = null; if (!seated) { fail("Не удалось подключиться. Проверьте, что оба телефона в одной сети Wi-Fi."); return; } if (++tries > 30) { fail("Связь со столом потеряна"); return; } waitNote(true); clearTimeout(t); t = setTimeout(dial, 2000); };
  const fail = (x) => { if (dead) return; menu(); wifi(); toast(x); };
  const off = onNet((e) => { if (dead) return;
    if (e.type === "open" && id === null) { id = e.id; native.send(id, JSON.stringify(hello())); }
    else if (e.type === "msg" && e.id === id) { let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "welcome") { seated = true; tries = 0; waitNote(false); if (m.content) try { me.db = makeDb(m.content); } catch {} return; }
      if (m.t === "bye") { const g = m.text; fail(g || "Ты вышел из-за стола"); return; } receive(m); }
    else if (e.type === "closed" && e.id === id) retry(); else if (e.type === "fail" && e.what === "connect") retry(); });
  Object.assign(me, { send: (m) => { if (id !== null) native.send(id, JSON.stringify(m)); else toast("Нет связи, подключаюсь снова…"); }, close: () => { dead = true; clearTimeout(t); waitNote(false); off(); if (id !== null) { native.send(id, JSON.stringify({ t: "leave" })); native.close(id); } setTimeout(() => { if (!link || link.solo) native.stop(); }, 400); } });
  link = me; screen("wait", `${top("Подключение")}<div class="center"><div class="spin"></div><p>Стучимся к столу…</p></div>`, () => { menu(); wifi(); }); dial();
}
function waitNote(on) { let e = $(".relink"); if (on && !e) { e = document.createElement("div"); e.className = "relink"; e.textContent = "Связь пропала. Подключаюсь снова…"; document.body.append(e); } if (!on) e?.remove(); }
function receive(m) {
  switch (m.t) {
    case "err": return toast(m.text);
    case "emote": return match?.emote(m.p, m.i);
    case "lobby": link.lobby = m; if (!m.playing) { if (match) { match.endModal?.(); } lobby(m); } return;
    case "game": if (!match) { app.className = "s-match"; cur = "match"; $$("#over .modal").forEach((x) => x.remove()); match = new Match({ root: app, db: link.db, send: (x) => link?.send(x), onExit: () => (link?.solo ? (menu(), solo()) : menu()), again: link.host ? () => (link.solo ? (link.send({ t: "again" }), link.send({ t: "start" })) : link.send({ t: "again" })) : null }); playMusic("battle"); } else if (m.begin) match.endModal?.(); return match.push(m);
  }
}

// ---- Wi-Fi
function wifi() {
  leaveTable(); const found = new Map(); let live = true;
  const off = onNet((e) => { if (e.type === "found") { let i; try { i = JSON.parse(e.info); } catch { return; } found.set(e.ip, { ...i, ip: e.ip, port: e.port, at: Date.now() }); paint(); } });
  const quitScan = () => { live = false; off(); clearInterval(iv); native.scan(false); };
  screen("wifi", `${top("Игра по Wi-Fi")}<label class="fld"><span>Твоё имя за столом</span><input class="name" maxlength="16" value="${esc(store.get("name", ""))}" placeholder="Летописец" autocomplete="off"></label>
    <button class="btn big mk">Создать стол</button><h3>Столы рядом</h3><div class="tables"></div><p class="muted">Телефоны должны быть в одной сети Wi-Fi. Нет роутера? Включи на одном телефоне точку доступа, а на остальных подключись к ней. Интернет не нужен.</p><button class="btn ghost addr">Ввести адрес вручную</button>`, () => { quitScan(); menu(); });
  const paint = () => { if (!live) return; const now = Date.now(); for (const [k, x] of found) if (now - x.at > 5000) found.delete(k);
    $(".tables", app).innerHTML = found.size ? [...found.values()].map((x) => `<button class="tbl" data-ip="${esc(x.ip)}"${x.playing ? " disabled" : ""}><b>${esc(x.name)}</b><small>${esc(MODES[x.mode]?.name || "")} · ${x.playing ? "идёт партия" : `${+x.n} из ${+x.max}`}</small></button>`).join("") : `<div class="none"><div class="spin"></div><span>Ищем столы…</span></div>`;
    $$("[data-ip]", app).forEach((b) => (b.onclick = () => { const x = found.get(b.dataset.ip); if (!x) return; if (x.proto !== PROTO) return toast("У хоста другая версия игры. Обновите приложение."); quitScan(); joinTable(x.ip, x.port); })); };
  const iv = setInterval(paint, 1500); $(".name", app).oninput = (e) => store.set("name", e.target.value.trim());
  $(".mk", app).onclick = () => { quitScan(); if (!hostTable({ mode: store.get("mode", "duel") })) wifi(); };
  $(".addr", app).onclick = () => { const pre = (JSON.parse(native.addresses())[0] || "192.168.0.").replace(/\d+$/, ""); const m = modal(`<h3>Адрес стола</h3><p>Он написан на экране хоста.</p><input class="ip" inputmode="decimal" value="${esc(pre)}"><div class="row"><button class="btn ghost" data-close>Отмена</button><button class="btn" data-ok>Подключиться</button></div>`); $(".ip", m.el).focus();
    $("[data-ok]", m.el).onclick = () => { const ip = $(".ip", m.el).value.trim().replace(/,/g, "."); if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) return toast("Адрес выглядит так: 192.168.0.15"); m(); quitScan(); joinTable(ip, 0); }; };
  paint(); native.scan(true);
}
function lobby(m) {
  const H = link.host, M = MODES[m.mode], me = m.seats[m.you], teams = m.mode === "teams", hid = link.db.heroes[me.hero] ? me.hero : heroes()[0].id;
  const y = cur === "lobby" ? app.scrollTop : 0;
  screen("lobby", `${top(H ? "Твой стол" : `Стол: ${esc(m.seats.find((s) => s.host)?.name || "")}`)}${H ? `<div class="seg" data-k="mode">${Object.entries(MODES).map(([k, x]) => `<button data-v="${k}" class="${k === m.mode ? "on" : ""}">${x.name}</button>`).join("")}</div>` : `<p class="muted">${M.name}. ${M.about}.</p>`}
    <div class="seats">${Array.from({ length: M.max }, (_, i) => { const s = m.seats[i]; if (!s) return `<div class="seat empty">${i < M.min ? "Свободно" : "Свободно (не обязательно)"}${H ? `<button class="btn sm" data-bot>Посадить бота</button>` : ""}</div>`; const h = link.db.heroes[s.hero];
      return `<div class="seat f-${esc(h.faction)}${teams ? " team" + (i % 2) : ""}">${art("hero_" + s.hero)}<div><b>${esc(s.name)}${i === m.you ? " (ты)" : ""}</b><small>${esc(h.name)}${s.bot ? " · бот" : s.host ? " · хост" : ""}${teams ? ` · команда ${i % 2 ? "Б" : "А"}` : ""}</small></div>${H && i > 0 ? `${m.seats.length > 2 ? `<button class="ic" data-swap="${i}" aria-label="Поменять местами">⇅</button>` : ""}<button class="ic" data-kick="${i}" aria-label="Убрать">✕</button>` : ""}</div>`; }).join("")}</div>
    ${H ? `<p class="muted">Друзья увидят стол в разделе «Игра по Wi-Fi». Если не видят, пусть введут адрес:<br><b class="ipv">${esc(link.ips?.[0] || "нет Wi-Fi")}</b></p><h3>На ход</h3><div class="seg" data-k="turnSec">${[[45, "45 с"], [90, "90 с"], [150, "2,5 мин"], [0, "Без часов"]].map(([v, t]) => `<button data-v="${v}" class="${v === m.turnSec ? "on" : ""}">${t}</button>`).join("")}</div>` : ""}
    <h3>Твой Летописец</h3>${heroPick(hid)}${H ? `<button class="btn big go"${m.why ? " disabled" : ""}>${m.why || "Начать партию"}</button>` : `<p class="center wait"><span class="spin"></span> Ждём, когда хост начнёт</p>`}`, async () => { if (m.seats.length < 2 || (await ask(H ? "Закрыть стол? Все игроки выйдут." : "Выйти из-за стола?", "Выйти"))) { menu(); wifi(); } });
  app.scrollTop = y; bindHeroes(app, () => link.send({ t: "deck", hero: myHero(), deck: deckOf(myHero()) }));
  $$(".seg button", app).forEach((b) => (b.onclick = () => { if (b.parentElement.dataset.k === "mode") { store.set("mode", b.dataset.v); link.send({ t: "mode", mode: b.dataset.v }); } else { store.set("turnSec", +b.dataset.v); link.send({ t: "opts", turnSec: +b.dataset.v }); } }));
  $$("[data-bot]", app).forEach((b) => (b.onclick = () => link.send({ t: "bot" }))); $$("[data-kick]", app).forEach((b) => (b.onclick = () => link.send({ t: "kick", i: +b.dataset.kick }))); $$("[data-swap]", app).forEach((b) => (b.onclick = () => link.send({ t: "swap", i: +b.dataset.swap })));
  const g = $(".go", app); if (g) g.onclick = () => link.send({ t: "start" });
}

// ---- колоды
function decks() {
  let h = myHero(), cost = null, d = deckOf(h).slice(); const R = db.rules;
  screen("decks", `${top("Колоды")}<div class="tabs">${heroes().map((x) => `<button class="f-${esc(x.faction)}" data-t="${x.id}">${art("hero_" + x.id)}<span>${esc(x.name.split(" ").pop())}</span></button>`).join("")}</div><div class="costs">${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => `<button data-c="${c}"><i></i><b>${c}</b></button>`).join("")}</div><div class="grid"></div><footer><b class="cnt"></b><button class="btn sm ghost" data-auto>Собрать за меня</button><button class="btn sm ghost" data-clr>Очистить</button></footer>`, async () => { if (d.length !== R.deck && !(await ask(`В колоде ${d.length} из ${R.deck} карт. Она не сохранится.`, "Выйти", "Дособрать"))) return; menu(); });
  const all = () => Object.values(db.cards).filter((c) => !c.token && (c.faction === db.heroes[h].faction || c.faction === "neutral")).sort((a, b) => (a.faction === "neutral") - (b.faction === "neutral") || a.cost - b.cost || a.name.localeCompare(b.name));
  const cnt = (id) => d.filter((x) => x === id).length, lim = (c) => (c.rarity === 4 ? 1 : R.copies);
  const save = () => { if (d.length === R.deck && !deckError(db, h, d)) saveDeck(h, d.slice()); };
  const foot = () => { $(".cnt", app).textContent = `${d.length} / ${R.deck}`; $(".cnt", app).classList.toggle("ok", d.length === R.deck); const n = Array(8).fill(0); d.forEach((id) => n[db.cards[id].cost]++); const mx = Math.max(4, ...n); $$("[data-c]", app).forEach((b, i) => { b.classList.toggle("on", cost === i); $("i", b).style.height = (n[i] / mx) * 26 + "px"; }); };
  const upd1 = (id) => { const e = $(`[data-id="${id}"]`, app), n = cnt(id), c = db.cards[id]; if (!e) return; e.classList.toggle("in", n > 0); $(".n", e).textContent = `${n} / ${lim(c)}`; $("[data-m]", e).disabled = !n; $("[data-p]", e).disabled = n >= lim(c) || d.length >= R.deck; };
  const paint = () => { $$("[data-t]", app).forEach((b) => b.classList.toggle("on", b.dataset.t === h)); const L = all().filter((c) => cost === null || c.cost === cost); $(".grid", app).innerHTML = L.map((c) => `<div class="dc" data-id="${esc(c.id)}">${cardHtml(c, db, { lazy: true })}<div class="pm"><button data-m aria-label="Убрать">−</button><span class="n"></span><button data-p aria-label="Добавить">+</button></div></div>`).join("") || `<p class="muted">Таких карт нет</p>`; L.forEach((c) => upd1(c.id)); foot(); };
  $(".grid", app).onclick = (e) => { const x = e.target.closest("[data-id]"); if (!x) return; const id = x.dataset.id; if (e.target.closest(".pm")) { if (e.target.closest("[data-m]") && cnt(id)) d.splice(d.indexOf(id), 1); else if (e.target.closest("[data-p]") && cnt(id) < lim(db.cards[id]) && d.length < R.deck) d.push(id); save(); all().forEach((c) => upd1(c.id)); foot(); } else modal(zoomHtml(db.cards[id], db), { cls: "z" }); };
  $$("[data-t]", app).forEach((b) => (b.onclick = async () => { if (b.dataset.t === h) return; if (d.length !== R.deck && !(await ask(`В колоде ${d.length} из ${R.deck} карт. Она не сохранится.`, "Сменить", "Дособрать"))) return; h = b.dataset.t; d = deckOf(h).slice(); $(".grid", app).scrollTop = 0; paint(); }));
  $$("[data-c]", app).forEach((b) => (b.onclick = () => { cost = cost === +b.dataset.c ? null : +b.dataset.c; paint(); }));
  $("[data-auto]", app).onclick = () => { d = autoDeck(db, h); save(); paint(); toast("Колода собрана"); }; $("[data-clr]", app).onclick = async () => { if (await ask("Убрать из колоды все карты?", "Очистить")) { d = []; paint(); } }; paint();
}

// ---- правила и настройки
function rules() { const R = db.rules;
  screen("rules", `${top("Как играть")}<div class="book"><p>Доведи здоровье вражеского Летописца с ${R.hp} до нуля.</p><h3>Ход</h3><p>В начале хода ты получаешь <b>${R.income} искры</b> и <b>${R.draw} карты</b>. Искры копятся до ${R.bank}: иногда выгодно подождать ради сильной карты. Самый первый ход партии даёт ${R.income1} ${plural(R.income1, "искру", "искры", "искр")}, остальные игроки взамен получают карту «Уголёк» и +${R.late} здоровья.</p>
    <h3>Тропы</h3><p>Троп три. На каждой у тебя место для одного существа и одного артефакта. Поставишь новое существо на занятую тропу — прежнее пропадёт, игра об этом предупредит.</p><h3>Бой</h3><p>Существа бьют сами, когда ты заканчиваешь ход: слева направо, того, кто напротив. Враг отвечает своей атакой. Если напротив пусто, удар получает вражеский Летописец. Только что вышедшее существо ждёт следующего хода.</p>
    <h3>Огонь</h3><p>Раз за ход можно сжечь ненужную карту и получить искру. У некоторых карт при этом срабатывает <b>Пепел</b>.</p><h3>Управление</h3><p>Перетащи карту на тропу, на цель или в огонь. Можно и нажатиями: сначала карта, потом место. Удержи палец на карте, чтобы прочитать её целиком.</p>
    <h3>Свойства</h3>${Object.entries(KW).map(([k, [a, b]]) => `<p class="kwr">${kwIcon(k)}<span><b>${a}</b>. ${b}.</span></p>`).join("")}<h3>Когда срабатывает</h3>${Object.entries(WHEN).map(([k, a]) => `<p><b>${a}</b> — ${WHEN_HELP[k]}.</p>`).join("")}
    <h3>Больше двух игроков</h3><p><b>Круг.</b> Ты бьёшь следующего по кругу, а тебя бьёт предыдущий. Побеждает последний.</p><p><b>2 на 2.</b> Союзники сидят через одного. Команда проиграла, когда выбыли оба.</p><h3>Пустая колода</h3><p>Карты кончились — каждый недобор ранит: 1, 2, 3 и дальше.</p></div>`); }
function settings() { const st = store.get("stat", { w: 0, l: 0 });
  const rng = (k, t, d) => `<label class="fld"><span>${t}</span><input type="range" min="0" max="1" step="0.05" data-r="${k}" value="${store.get(k, d)}"></label>`, chk = (k, t, d) => `<label class="chk"><span>${t}</span><input type="checkbox" data-b="${k}"${store.get(k, d) ? " checked" : ""}></label>`;
  screen("settings", `${top("Настройки")}<label class="fld"><span>Имя</span><input class="name" maxlength="16" value="${esc(store.get("name", ""))}" placeholder="Летописец" autocomplete="off"></label>${rng("music", "Музыка", 0.45)}${rng("sfx", "Звуки", 0.8)}${chk("buzz", "Вибрация", true)}${chk("calm", "Меньше анимаций", false)}<h3>Обновления</h3><p class="muted">Приложение ${esc(ver.apkName)}, карты и игра: сборка ${+(ver.web || content.build || 0)}</p><button class="btn ghost chkupd">Проверить обновления</button><div class="upd"></div><p class="muted">Побед ${st.w}, поражений ${st.l}</p><p class="muted">Значки: game-icons.net, авторы Lorc, Delapouite и другие (CC BY 3.0, перекрашены); Lucide (ISC). Шрифты: Alegreya, Ruslan Display (OFL).</p>`);
  $(".name", app).oninput = (e) => store.set("name", e.target.value.trim()); $$("[data-r]", app).forEach((i) => { i.oninput = () => { store.set(i.dataset.r, +i.value); applyVolume(); }; if (i.dataset.r === "sfx") i.onchange = () => snd("hit"); }); $$("[data-b]", app).forEach((i) => (i.onchange = () => { store.set(i.dataset.b, i.checked); calmClass(); }));
  $(".chkupd", app).onclick = () => { if (!inApp) return toast("Обновления работают в приложении"); upd = { asked: true, text: "Смотрим в облако…" }; showUpd(); check(); }; showUpd(); }

// ---- облачные обновления
let manifests = []; const check = () => native.checkUpdate(JSON.stringify(manifests));
function onUpdate(e) { const mb = (n) => (n / 1048576).toFixed(1);
  if (e.k === "offline") upd.text = upd.asked ? "Нет связи с облаком. Играть можно и без него." : ""; else if (e.k === "latest") upd.text = upd.asked ? "Установлена последняя версия" : ""; else if (e.k === "progress") upd.text = `Загрузка: ${mb(e.got)}${e.size > 0 ? " из " + mb(e.size) : ""} МБ`; else if (e.k === "allow") upd.text = "Разреши установку в настройках Android, вернись и нажми «Обновить» ещё раз"; else if (e.k === "error") upd.text = "Обновление не загрузилось: " + e.text;
  else if (e.k === "web") { upd.web = e; upd.text = ""; } else if (e.k === "apk") { upd.apk = e; upd.text = ""; } showUpd(); }
function showUpd() { const u = $(".upd", app); if (!u) return; u.innerHTML = upd.apk ? `<p><b>Вышла версия ${esc(upd.apk.apk.name)}</b> ${esc(upd.apk.notes)}</p><button class="btn sm" data-apk>Обновить</button>` : upd.web ? `<p><b>Обновление загружено.</b> ${esc(upd.web.notes)}</p><button class="btn sm" data-web>Перезапустить игру</button>` : ""; if (upd.text) u.insertAdjacentHTML("beforeend", `<p class="muted">${esc(upd.text)}</p>`);
  const a = $("[data-apk]", u); if (a) a.onclick = () => { upd.text = "Загрузка…"; showUpd(); native.installApk(upd.apk.apk.url, upd.apk.apk.sha256); }; const w = $("[data-web]", u); if (w) w.onclick = () => native.restart(); }

onNet((e) => { if (e.type === "back") goBack(); else if (e.type === "hidden") hush(true); else if (e.type === "shown") hush(false); else if (e.type === "update") onUpdate(e); });
async function boot() { calmClass();
  const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
  const [c, h, v, u] = await Promise.all([get("content/cards.json"), get("content/heroes.json"), get("version.json"), get("content/update.json").catch(() => ({ manifests: [] }))]);
  content = { ...c, ...h, build: v.v }; db = makeDb(content); manifests = u.manifests; await initSound(); menu(); native.ready(); if (inApp && manifests.length) check();
}
boot().catch((e) => { app.innerHTML = `<div class="center"><p>Игра не загрузилась: ${esc(e.message)}</p></div>`; });
