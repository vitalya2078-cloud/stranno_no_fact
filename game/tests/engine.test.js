import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { act, deckError, eventsFor, foeOf, makeDb, newGame, viewFor } from "../web/js/engine.js"; import { autoDeck, botMove, options } from "../web/js/ai.js";
const J = (f) => JSON.parse(readFileSync(new URL("../web/content/" + f, import.meta.url)));
const real = makeDb({ ...J("cards.json"), ...J("heroes.json") });
const U = (id, atk, hp, kw = [], x = {}) => ({ id, name: id, type: "unit", faction: "neutral", cost: 0, atk, hp, rarity: 1, kw, ...x });
const T = [U("v", 2, 3), U("wall", 0, 5, ["guard"]), U("fly", 2, 2, ["wings"]), U("ward", 1, 1, ["ward"]), U("pierce", 5, 5, ["pierce"]), U("venom", 1, 1, ["venom"]), U("bow", 2, 1, ["ranged"]), U("rush", 3, 1, ["rush"]), U("drain", 3, 3, ["drain"]),
  U("tok", 1, 1, [], { token: true }), U("tomb", 1, 1, [], { fx: { death: [{ do: "summon", card: "tok", n: 1, to: "here" }] } }), U("dear", 1, 1, [], { cost: 7 }), U("ash", 1, 1, [], { fx: { burn: [{ do: "damage", n: 4, to: "enemyHero" }] } }),
  U("loop", 1, 99, [], { fx: { hurt: [{ do: "damage", n: 1, to: "opposite" }] } }),
  { id: "bolt", name: "bolt", type: "spell", faction: "neutral", cost: 1, rarity: 1, target: "enemyOrHero", fx: { play: [{ do: "damage", n: 3, to: "target" }] } }, { id: "ice", name: "ice", type: "spell", faction: "neutral", cost: 0, rarity: 1, target: "enemy", fx: { play: [{ do: "freeze", to: "target" }] } },
  { id: "flag", name: "flag", type: "relic", faction: "neutral", cost: 0, rarity: 1, dur: 2, aura: { atk: 2, hp: 1 } }, { id: "ne_ugolek", name: "у", type: "spell", faction: "neutral", cost: 0, rarity: 1, token: true, fx: { play: [{ do: "spark", n: 1 }] } }];
const hero = { id: "h", name: "h", faction: "neutral", power: { name: "p", cost: 2, target: "enemyOrHero", fx: [{ do: "damage", n: 1, to: "target" }] } };
const db = makeDb({ cards: T, heroes: [hero], factions: {}, rules: { late: 0 } }); // механика проверяется при равном здоровье
function game(n = 2, mode = "duel") { // активен игрок 0, руки пустые
  const s = newGame(db, Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "P" + i, hero: "h", deck: Array(24).fill("v") })), mode, 5).state;
  s.active = 0; s.first = 0; s.players.forEach((p) => { p.hand = []; p.sparks = 7; }); return s; }
let uid = 1000;
const give = (s, p, id) => { const c = { u: uid++, id }; s.players[p].hand.push(c); return c.u; };
const put = (s, p, l, id) => { const c = db.cards[id], x = { u: uid++, id, atk: c.atk, hp: c.hp, max: c.hp, kw: c.kw.slice(), ward: c.kw.includes("ward"), sleep: false, frozen: false, mute: false, by: p }; s.players[p].lanes[l].unit = x; return x; };
const ok = (r) => { assert.equal(r.error, undefined); return r.events; };
const end = (s, p = s.active) => ok(act(db, s, p, { t: "end" }));

test("бой: размен напротив, удар по герою в пустую тропу", () => { const s = game(); const a = put(s, 0, 0, "v"), b = put(s, 1, 0, "v"); put(s, 0, 1, "v"); end(s); assert.equal(a.hp, 1); assert.equal(b.hp, 1); assert.equal(s.players[1].hp, 23); });
test("новое существо ждёт ход, Рывок бьёт сразу", () => { const s = game(); ok(act(db, s, 0, { t: "play", u: give(s, 0, "v"), lane: 0 })); ok(act(db, s, 0, { t: "play", u: give(s, 0, "rush"), lane: 1 })); end(s); assert.equal(s.players[1].hp, 22); });
test("Заслон закрывает соседнюю тропу, но не дальнюю; Крылья его обходят", () => { const s = game(); put(s, 0, 1, "v"); const w = put(s, 1, 0, "wall"); put(s, 0, 2, "v"); end(s); assert.equal(w.hp, 3); assert.equal(s.players[1].hp, 23);
  const q = game(); put(q, 0, 0, "fly"); put(q, 1, 0, "wall"); end(q); assert.equal(q.players[1].hp, 23); });
test("Оберег, Пронзание, Яд, Дальнобой, Кровопийство", () => { let s = game(); const w = put(s, 1, 0, "ward"); put(s, 0, 0, "v"); end(s); assert.equal(w.hp, 1); assert.equal(w.ward, false);
  s = game(); put(s, 0, 0, "pierce"); put(s, 1, 0, "v"); end(s); assert.equal(s.players[1].hp, 23); assert.equal(s.players[1].lanes[0].unit, null);
  s = game(); put(s, 0, 0, "venom"); put(s, 1, 0, "wall"); end(s); assert.equal(s.players[1].lanes[0].unit, null);
  s = game(); const b = put(s, 0, 0, "bow"); put(s, 1, 0, "v"); end(s); assert.equal(b.hp, 1);
  s = game(); s.players[0].hp = 10; put(s, 0, 0, "drain"); end(s); assert.equal(s.players[0].hp, 13); });
test("Мороз: пропускает удар и не отвечает", () => { const s = game(); const f = put(s, 1, 0, "v"), a = put(s, 0, 0, "v"); ok(act(db, s, 0, { t: "play", u: give(s, 0, "ice"), target: { u: f.u } })); end(s); assert.equal(a.hp, 3); assert.equal(f.hp, 1); end(s); assert.equal(a.hp, 3); assert.equal(f.frozen, false); });
test("Тризна призывает на ту же тропу; смена на тропе Тризну не включает", () => { let s = game(); put(s, 0, 0, "v"); put(s, 1, 0, "tomb"); end(s); assert.equal(s.players[1].lanes[0].unit.id, "tok");
  s = game(); put(s, 0, 0, "tomb"); ok(act(db, s, 0, { t: "play", u: give(s, 0, "v"), lane: 0 })); assert.equal(s.players[0].lanes[0].unit.id, "v"); assert.ok(!s.players[0].lanes.some((x) => x.unit?.id === "tok")); });
test("артефакт: атака и здоровье на тропе, срок действия", () => { const s = game(); const a = put(s, 0, 0, "v"); ok(act(db, s, 0, { t: "play", u: give(s, 0, "flag"), lane: 0 })); assert.equal(a.hp, 4); end(s); assert.equal(s.players[1].hp, 21); end(s); assert.ok(s.players[0].lanes[0].relic); end(s); end(s); assert.equal(s.players[0].lanes[0].relic, null); });
test("сжигание: +1 искра, один раз за ход, Пепел работает", () => { const s = game(); s.players[0].sparks = 2; const a = give(s, 0, "ash"), b = give(s, 0, "v"); ok(act(db, s, 0, { t: "burn", u: a })); assert.equal(s.players[0].sparks, 3); assert.equal(s.players[1].hp, 21); assert.ok(act(db, s, 0, { t: "burn", u: b }).error); });
test("запрещённые ходы не меняют партию", () => { const s = game(); s.players[0].sparks = 3; const d = give(s, 0, "dear"), b = give(s, 0, "bolt"), v = give(s, 1, "v"); const was = JSON.stringify(s);
  for (const [p, a] of [[1, { t: "end" }], [0, { t: "play", u: d, lane: 0 }], [0, { t: "play", u: b }], [0, { t: "play", u: b, target: { u: 999999 } }], [0, { t: "play", u: b, target: { h: 0 } }], [0, { t: "play", u: v, lane: 0 }], [0, null], [0, { t: "x" }], [0, { t: "power" }], [7, { t: "end" }], [0, { t: "play", u: d, lane: "0" }]]) assert.ok(act(db, s, p, a).error, JSON.stringify(a)); assert.equal(JSON.stringify(s), was); });
test("взаимные срабатывания не зацикливаются", () => { const s = game(); put(s, 0, 0, "loop"); put(s, 1, 0, "loop"); end(s); assert.ok(!s.over); });
test("пустая колода ранит всё сильнее", () => { const s = game(); s.players[1].deck = []; end(s); assert.equal(s.players[1].hp, 25 - 3); });
test("круг: бьёшь следующего, выбывший уходит, побеждает последний", () => { const s = game(3, "ring"); assert.deepEqual([0, 1, 2].map((p) => foeOf(s, p)), [1, 2, 0]); s.players[1].hp = 1; put(s, 0, 0, "v"); end(s); assert.equal(s.players[1].alive, false); assert.equal(s.active, 2); assert.equal(foeOf(s, 0), 2); ok(act(db, s, 0, { t: "concede" })); assert.equal(s.over.team, 2); });
test("2 на 2: союзника не атакуешь, команда живёт, пока жив хоть один", () => { const s = game(4, "teams"); assert.deepEqual([0, 1, 2, 3].map((p) => foeOf(s, p)), [1, 2, 3, 0]); ok(act(db, s, 1, { t: "concede" })); assert.equal(foeOf(s, 0), 3); assert.equal(s.over, null); ok(act(db, s, 3, { t: "concede" })); assert.equal(s.over.team, 0); });
test("сдача в свой ход передаёт ход дальше", () => { const s = game(3, "ring"); ok(act(db, s, 0, { t: "concede" })); assert.equal(s.active, 1); assert.equal(s.over, null); });
test("чужая рука и добор скрыты", () => { const s = game(); give(s, 1, "bolt"); const v = viewFor(s, 0); assert.equal(v.players[1].hand, null); assert.equal(v.players[1].handN, 1); assert.equal(eventsFor([{ e: "draw", p: 1, card: { id: "bolt" } }], 0)[0].card, undefined); assert.ok(!JSON.stringify(v).includes('"deck":[')); });
test("колоды: размер, копии, чужая фракция, токены", () => { const d = autoDeck(real, "gorn"); assert.equal(deckError(real, "gorn", d), null); assert.ok(deckError(real, "gorn", d.slice(1))); assert.ok(deckError(real, "gorn", [...d.slice(1), "nv_ten"])); assert.ok(deckError(real, "gorn", [...d.slice(1), "in_varg"])); assert.ok(deckError(real, "gorn", Array(24).fill("ku_lisa"))); assert.ok(deckError(real, "gorn", [...d.slice(1), "constructor"])); });
test("случайные партии всех режимов доигрываются без нарушений", () => { const H = Object.keys(real.heroes); let r = 7; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let g = 0; g < 160; g++) { const [mode, n] = [["duel", 2], ["ring", 3], ["ring", 4], ["teams", 4]][g % 4]; const s = newGame(real, Array.from({ length: n }, (_, i) => ({ id: i, name: "" + i, hero: H[(g + i) % 4], deck: autoDeck(real, H[(g + i) % 4], rand) })), mode, g).state; let k = 0;
    while (!s.over) { assert.ok(++k < 3000, "партия не кончается"); const o = options(real, s, s.active); const a = o.length && rand() < 0.8 ? o[Math.floor(rand() * o.length)] : { t: "end" }; const e = act(real, s, s.active, a); assert.equal(e.error, undefined, JSON.stringify(a) + e.error);
      for (const p of s.players) { assert.ok(p.hand.length <= 8 && p.sparks >= 0 && p.sparks <= 7 && p.hp <= p.max); for (const l of p.lanes) assert.ok(!l.unit || (l.unit.hp > 0 && l.unit.hp <= l.unit.max)); } if (!s.over) assert.ok(s.players[s.active].alive); } } });
test("бот делает только разрешённые ходы", () => { const H = Object.keys(real.heroes); const s = newGame(real, [0, 1].map((i) => ({ id: i, name: "" + i, hero: H[i], deck: autoDeck(real, H[i]) })), "duel", 3).state; let k = 0; while (!s.over && k++ < 400) assert.equal(act(real, s, s.active, botMove(real, s, s.active)).error, undefined); assert.ok(s.over); });

test("старт: есть чем сыграть в первый ход, ходящие позже крепче", async () => { const { autoDeck } = await import("../web/js/ai.js"), { newGame: ng, RULES: R } = await import("../web/js/engine.js");
  for (let i = 0; i < 300; i++) { const hs = Object.keys(real.heroes), s = ng(real, [0, 1].map((k) => { const h = hs[(i + k) % 4]; return { id: k, name: "И" + k, hero: h, deck: autoDeck(real, h) }; }), "duel", i * 7919).state, f = s.players[s.first], o = s.players[1 - s.first];
    assert.equal(f.sparks, R.income1); assert.ok(f.hand.some((c) => real.cards[c.id].type === "unit" && real.cards[c.id].cost <= f.sparks)); assert.equal(f.hp, R.hp); assert.equal(o.hp, R.hp + R.late); assert.equal(o.max, o.hp); assert.equal(f.hand.length + f.deck.length, R.deck); } });
