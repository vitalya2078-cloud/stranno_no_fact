// Движок правил. Чистая логика без DOM и сети: работает на телефоне-хосте, в тестах и у бота.
// Всё содержание (карты, герои) приходит данными — см. content/*.json.
export const RULES = { hp: 25, deck: 30, copies: 2, hand0: 4, handMax: 8, draw: 2, income: 3, bank: 7, lanes: 3, burnGain: 1, extra: 0, income1: 2, draw1: 1, low: 2, late: 5, coin: "ne_ugolek" };

export function makeDb(content) {
  const cards = {}, heroes = {};
  for (const c of content.cards) cards[c.id] = c;
  for (const h of content.heroes) heroes[h.id] = h;
  return { cards, heroes, factions: content.factions, version: content.version, rules: { ...RULES, ...(content.rules || {}) } };
}

function rnd(s) { // mulberry32: состояние хранится в партии, поэтому партию можно повторить по seed
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
export function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Проверка колоды; возвращает текст ошибки или null. */
export function deckError(db, heroId, deck) {
  const R = db.rules, hero = db.heroes[heroId];
  if (!hero) return "Неизвестный герой";
  if (!Array.isArray(deck) || deck.length !== R.deck) return `В колоде должно быть ${R.deck} карт`;
  const n = {};
  for (const id of deck) {
    const c = Object.hasOwn(db.cards, id) ? db.cards[id] : null;
    if (!c || c.token) return "В колоде есть неизвестная карта";
    if (c.faction !== "neutral" && c.faction !== hero.faction) return `«${c.name}» — карта чужой фракции`;
    n[id] = (n[id] || 0) + 1;
    if (n[id] > (c.rarity === 4 ? 1 : R.copies)) return `Слишком много копий «${c.name}»`;
  }
  return null;
}

/** seats: [{id,name,hero,deck,bot}]; mode: duel | teams | ring */
export function newGame(db, seats, mode, seed) {
  const R = db.rules;
  const s = { mode, rng: seed | 0, uid: 1, round: 1, active: 0, over: null, players: [] };
  seats.forEach((p, i) => {
    const pl = { id: p.id, name: p.name, hero: p.hero, team: mode === "teams" ? i % 2 : i, hp: R.hp, max: R.hp, sparks: 0,
      deck: shuffle(s, p.deck.slice()), hand: [], lanes: Array.from({ length: R.lanes }, () => ({ unit: null, relic: null })),
      burned: 0, power: false, fatigue: 0, alive: true, grave: [] };
    s.players.push(pl);
    for (let k = 0; k < R.hand0; k++) pl.hand.push({ u: s.uid++, id: pl.deck.pop() });
    // на старте всегда есть что сыграть: если дешёвых существ нет, меняем самую дорогую карту на такое из колоды
    const low = (id) => db.cards[id].type === "unit" && db.cards[id].cost <= R.low;
    if (!pl.hand.some((c) => low(c.id))) { const j = pl.deck.findIndex(low); if (j >= 0) { const h = pl.hand.reduce((a, c) => (db.cards[c.id].cost > db.cards[a.id].cost ? c : a)); [h.id, pl.deck[j]] = [pl.deck[j], h.id]; } }
  });
  s.first = Math.floor(rnd(s) * seats.length);
  // кто ходит не первым, получает лишнюю карту и жетон «Уголёк»; в круге третий и четвёртый — ещё по карте
  for (let k = 1; k < seats.length; k++) { const p = s.players[(s.first + k) % seats.length];
    for (let x = 0; x < R.extra + (k > 1 ? 1 : 0); x++) p.hand.push({ u: s.uid++, id: p.deck.pop() });
    p.hp = p.max = R.hp + R.late; // ходит позже — чуть крепче
    if (db.cards[R.coin]) p.hand.push({ u: s.uid++, id: R.coin }); }
  s.active = s.first;
  const ev = [];
  startTurn(db, s, ev, true);
  return { state: s, events: ev };
}

/** Противник места p: следующий по кругу живой игрок не из своей команды. */
export function foeOf(s, p) {
  const n = s.players.length;
  for (let k = 1; k < n; k++) { const i = (p + k) % n; if (s.players[i].alive && s.players[i].team !== s.players[p].team) return i; }
  return -1;
}
export function locate(s, u) {
  for (let p = 0; p < s.players.length; p++) for (let l = 0; l < s.players[p].lanes.length; l++) if (s.players[p].lanes[l].unit?.u === u) return { p, l, unit: s.players[p].lanes[l].unit };
  return null;
}
const relicOf = (db, s, p, l) => { const r = s.players[p].lanes[l].relic; return r ? db.cards[r.id] : null; };
export function atkOf(db, s, p, l) { const x = s.players[p].lanes[l].unit; return x ? Math.max(0, x.atk + (relicOf(db, s, p, l)?.aura?.atk || 0)) : 0; }
export function hasKw(db, s, p, l, k) { const x = s.players[p].lanes[l].unit; return !!x && (x.kw.includes(k) || !!relicOf(db, s, p, l)?.aura?.kw?.includes(k)); }

function mkUnit(s, c, p) { return { u: s.uid++, id: c.id, atk: c.atk, hp: c.hp, max: c.hp, kw: (c.kw || []).slice(), ward: !!c.kw?.includes("ward"), sleep: !c.kw?.includes("rush"), frozen: false, mute: false, by: p }; }

/** Поставить существо на тропу; прибавка здоровья от артефакта даётся один раз при встрече. */
function settle(db, s, p, l, x) { s.players[p].lanes[l].unit = x; const h = relicOf(db, s, p, l)?.aura?.hp || 0; x.hp += h; x.max += h; return x; }

function drawCards(db, s, ev, p, n) {
  const pl = s.players[p];
  for (let i = 0; i < n && pl.alive; i++) {
    if (!pl.deck.length) { pl.fatigue++; ev.push({ e: "fatigue", p, n: pl.fatigue }); hitHero(s, ev, p, pl.fatigue); continue; }
    const card = { u: s.uid++, id: pl.deck.pop() };
    if (pl.hand.length >= db.rules.handMax) { ev.push({ e: "overdraw", p, id: card.id }); continue; }
    pl.hand.push(card); ev.push({ e: "draw", p, card });
  }
}
function hitHero(s, ev, p, n) { const pl = s.players[p]; if (!pl.alive || n <= 0) return 0; pl.hp -= n; ev.push({ e: "dmg", h: p, n, hp: pl.hp }); return n; }
function healHero(s, ev, p, n) { const pl = s.players[p]; if (!pl.alive) return; const k = Math.min(n, pl.max - pl.hp); if (k > 0) { pl.hp += k; ev.push({ e: "heal", h: p, n: k, hp: pl.hp }); } }

function hitUnit(db, s, ev, at, n, ctx) { // возвращает нанесённый урон
  const x = at.unit; if (n <= 0 || x.hp <= 0) return 0;
  if (x.ward) { x.ward = false; x.kw = x.kw.filter((k) => k !== "ward"); ev.push({ e: "ward", u: x.u }); return 0; }
  x.hp -= n; ev.push({ e: "dmg", u: x.u, n, hp: x.hp });
  if (x.hp > 0) fire(db, s, ev, "hurt", { p: at.p, l: at.l, unit: x, depth: (ctx?.depth || 0) + 1 });
  return n;
}

/** Срабатывание существа (или артефакта на тропе). */
function fire(db, s, ev, when, ctx) {
  if ((ctx.depth || 0) > 6) return; // защита от бесконечных цепочек
  const fx = ctx.unit && !ctx.relic ? (ctx.unit.mute ? null : db.cards[ctx.unit.id].fx?.[when]) : db.cards[ctx.relic.id].fx?.[when];
  if (!fx) return;
  ev.push({ e: "trigger", when, u: ctx.relic ? null : ctx.unit?.u, relic: ctx.relic ? { p: ctx.p, l: ctx.l } : null, p: ctx.p });
  run(db, s, ev, fx, ctx);
}
function fireAll(db, s, ev, p, when) {
  for (let l = 0; l < s.players[p].lanes.length; l++) {
    if (!s.players[p].alive || s.over) return;
    const ln = s.players[p].lanes[l];
    if (ln.unit) fire(db, s, ev, when, { p, l, unit: ln.unit });
    if (ln.relic) fire(db, s, ev, when, { p, l, relic: ln.relic });
    sweep(db, s, ev);
  }
}

function condition(s, c, ctx) {
  const me = s.players[ctx.p], foe = s.players[foeOf(s, ctx.p)];
  switch (c) {
    case "burned": return me.burned > 0;
    case "low": return me.hp <= 12;
    case "alone": return me.lanes.filter((x) => x.unit && x.unit.hp > 0).length <= 1;
    case "full": return me.lanes.every((x) => x.unit);
    case "facing": return !!foe?.lanes[ctx.l]?.unit;
    case "open": return !!foe && !foe.lanes[ctx.l]?.unit;
    case "frozenFoe": return !!foe?.lanes.some((x) => x.unit?.frozen);
    default: return true;
  }
}
function amount(s, n, ctx) {
  if (typeof n === "number") return n;
  const me = s.players[ctx.p];
  switch (n) {
    case "allies": return me.lanes.filter((x) => x.unit).length;
    case "relics": return me.lanes.filter((x) => x.relic).length;
    case "hand": return me.hand.length;
    case "atk": return ctx.unit ? ctx.unit.atk : 0;
    default: return 0;
  }
}
/** Список целей: {h:место} или {p,l,unit}. */
function targets(db, s, to, ctx) {
  const f = foeOf(s, ctx.p), side = (p) => p < 0 ? [] : s.players[p].lanes.map((x, l) => ({ p, l, unit: x.unit })).filter((x) => x.unit && x.unit.hp > 0);
  const at = (p, l) => p >= 0 && s.players[p].lanes[l]?.unit?.hp > 0 ? [{ p, l, unit: s.players[p].lanes[l].unit }] : [];
  switch (to) {
    case "target": { const t = ctx.target; if (!t) return []; if (t.h !== undefined) return s.players[t.h]?.alive ? [{ h: t.h }] : []; const x = locate(s, t.u); return x ? [x] : []; }
    case "self": { if (!ctx.unit) return []; const x = locate(s, ctx.unit.u); return x ? [x] : []; }
    case "lane": return at(ctx.p, ctx.l);
    case "opposite": return at(f, ctx.l);
    case "adjacent": return [...at(ctx.p, ctx.l - 1), ...at(ctx.p, ctx.l + 1)];
    case "myHero": return [{ h: ctx.p }];
    case "enemyHero": return f >= 0 ? [{ h: f }] : [];
    case "allEnemies": return side(f);
    case "allAllies": return side(ctx.p);
    case "otherAllies": return side(ctx.p).filter((x) => x.unit.u !== ctx.unit?.u);
    case "everyone": return s.players.flatMap((_, p) => side(p));
    case "team": return s.players.map((x, i) => ({ h: i, x })).filter((o) => o.x.alive && o.x.team === s.players[ctx.p].team).map((o) => ({ h: o.h }));
    case "randomEnemy": { const a = side(f); return a.length ? [pick(s, a)] : []; }
    case "randomAlly": { const a = side(ctx.p).filter((x) => x.unit.u !== ctx.unit?.u); return a.length ? [pick(s, a)] : []; }
    default: return [];
  }
}

function run(db, s, ev, list, ctx) {
  for (const fx of list) {
    if (s.over) return;
    if (fx.if && !condition(s, fx.if, ctx)) continue;
    const n = amount(s, fx.n ?? 1, ctx), me = s.players[ctx.p];
    switch (fx.do) {
      case "draw": drawCards(db, s, ev, ctx.p, n); continue;
      case "spark": me.sparks = Math.max(0, Math.min(db.rules.bank, me.sparks + n)); ev.push({ e: "spark", p: ctx.p, n, now: me.sparks }); continue;
      case "summon": {
        const c = db.cards[fx.card]; let left = n;
        const order = fx.to === "here" ? [ctx.l] : [ctx.l, 0, 1, 2].filter((l) => l !== undefined && l >= 0);
        for (const l of order) { if (left <= 0 || !me.alive) break; const ln = me.lanes[l]; if (ln.unit) continue;
          settle(db, s, ctx.p, l, mkUnit(s, c, ctx.p)); left--; ev.push({ e: "summon", p: ctx.p, l, unit: { ...ln.unit } }); }
        continue;
      }
      case "recall": for (let k = 0; k < n && me.grave.length && me.hand.length < db.rules.handMax; k++) {
        const card = { u: s.uid++, id: me.grave.splice(Math.floor(rnd(s) * me.grave.length), 1)[0] }; me.hand.push(card); ev.push({ e: "draw", p: ctx.p, card, from: "grave" }); } continue;
      case "shatter": { const f = foeOf(s, ctx.p); if (f < 0) continue; const ls = s.players[f].lanes.map((x, l) => l).filter((l) => s.players[f].lanes[l].relic);
        for (let k = 0; k < n && ls.length; k++) { const l = ls.splice(Math.floor(rnd(s) * ls.length), 1)[0]; s.players[f].lanes[l].relic = null; ev.push({ e: "shatter", p: f, l }); } continue; }
      case "burnRandom": { // to:"mine" — своя карта, и её Пепел срабатывает
        const mine = fx.to === "mine", f = mine ? ctx.p : foeOf(s, ctx.p); if (f < 0) continue; const h = s.players[f].hand;
        for (let k = 0; k < n && h.length; k++) { const c = h.splice(Math.floor(rnd(s) * h.length), 1)[0]; ev.push({ e: "discard", p: f, card: c });
          const ash = db.cards[c.id].fx?.burn; if (mine && ash && (ctx.depth || 0) < 3) run(db, s, ev, ash, { p: f, l: -1, depth: (ctx.depth || 0) + 1 }); } continue; }
    }
    for (const t of targets(db, s, fx.to, ctx)) {
      if (t.h !== undefined) {
        if (fx.do === "damage") hitHero(s, ev, t.h, n);
        else if (fx.do === "heal") healHero(s, ev, t.h, n);
        continue;
      }
      const x = t.unit;
      switch (fx.do) {
        case "damage": hitUnit(db, s, ev, t, n, ctx); break;
        case "heal": { const k = Math.min(n, x.max - x.hp); if (k > 0) { x.hp += k; ev.push({ e: "heal", u: x.u, n: k, hp: x.hp }); } break; }
        case "buff": x.atk = Math.max(0, x.atk + (fx.atk || 0)); x.max += fx.hp || 0; x.hp += fx.hp || 0;
          ev.push({ e: "buff", u: x.u, atk: fx.atk || 0, hp: fx.hp || 0 }); break;
        case "kw": if (!x.kw.includes(fx.add)) x.kw.push(fx.add); if (fx.add === "ward") x.ward = true; if (fx.add === "rush") x.sleep = false; ev.push({ e: "kw", u: x.u, k: fx.add }); break;
        case "destroy": x.hp = 0; ev.push({ e: "destroy", u: x.u }); break;
        case "freeze": x.frozen = true; ev.push({ e: "freeze", u: x.u }); break;
        case "silence": x.mute = true; x.kw = []; x.ward = false; ev.push({ e: "silence", u: x.u }); break;
        case "bounce": { s.players[t.p].lanes[t.l].unit = null; ev.push({ e: "bounce", u: x.u, p: t.p });
          const c = db.cards[x.id], o = s.players[t.p]; if (!c.token && o.hand.length < db.rules.handMax) { const card = { u: s.uid++, id: x.id }; o.hand.push(card); ev.push({ e: "draw", p: t.p, card }); } break; }
      }
    }
  }
}

function sweep(db, s, ev) { // убрать погибших, сработать «Последней строке», проверить конец партии
  for (let guard = 0; guard < 40; guard++) {
    const dead = [];
    s.players.forEach((pl, p) => pl.lanes.forEach((ln, l) => { if (ln.unit && ln.unit.hp <= 0) { dead.push({ p, l, unit: ln.unit }); ln.unit = null; } }));
    if (!dead.length) break;
    for (const d of dead) { ev.push({ e: "death", u: d.unit.u, p: d.p, l: d.l }); if (!db.cards[d.unit.id].token) s.players[d.p].grave.push(d.unit.id); }
    for (const d of dead) if (s.players[d.p].alive) fire(db, s, ev, "death", d);
  }
  let fell = false;
  s.players.forEach((pl, p) => { if (pl.alive && pl.hp <= 0) { fell = true; pl.alive = false; pl.lanes.forEach((x) => { x.unit = null; x.relic = null; }); pl.hand = []; ev.push({ e: "fallen", p }); } });
  if (fell && !s.over) {
    const teams = [...new Set(s.players.filter((x) => x.alive).map((x) => x.team))];
    if (teams.length <= 1) { s.over = { team: teams.length ? teams[0] : null }; ev.push({ e: "over", team: s.over.team }); }
  }
}

function startTurn(db, s, ev, first = false) {
  const p = s.active, pl = s.players[p];
  pl.burned = 0; pl.power = false;
  pl.sparks = Math.min(db.rules.bank, pl.sparks + (first ? db.rules.income1 : db.rules.income));
  ev.push({ e: "turn", p, round: s.round, sparks: pl.sparks });
  for (const [l, x] of pl.lanes.entries()) if (x.unit) { x.unit.sleep = false; if (hasKw(db, s, p, l, "regen") && x.unit.hp < x.unit.max) { const n = x.unit.max - x.unit.hp; x.unit.hp = x.unit.max; ev.push({ e: "heal", u: x.unit.u, n, hp: x.unit.hp }); } }
  drawCards(db, s, ev, p, first ? db.rules.draw1 : db.rules.draw); sweep(db, s, ev); // самый первый ход — с одной картой
  if (pl.alive && !s.over) fireAll(db, s, ev, p, "dawn");
  pl.lanes.forEach((x, l) => { if (x.relic?.dur && --x.relic.dur <= 0) { x.relic = null; ev.push({ e: "shatter", p, l }); } });
}

function combat(db, s, ev) {
  const p = s.active;
  for (let l = 0; l < db.rules.lanes; l++) {
    const x = s.players[p].lanes[l].unit;
    if (s.over || !s.players[p].alive) return;
    if (!x) continue;
    if (x.frozen) { x.frozen = false; ev.push({ e: "thaw", u: x.u }); continue; }
    if (x.sleep || atkOf(db, s, p, l) <= 0) continue;
    const f = foeOf(s, p); if (f < 0) return;
    fire(db, s, ev, "attack", { p, l, unit: x });
    if (s.players[p].lanes[l].relic) fire(db, s, ev, "attack", { p, l, relic: s.players[p].lanes[l].relic });
    sweep(db, s, ev);
    if (s.over || !s.players[p].alive || s.players[p].lanes[l].unit !== x) continue;
    const f2 = foeOf(s, p), lanes = s.players[f2].lanes, atk = atkOf(db, s, p, l);
    let tl = lanes[l].unit ? l : -1;
    if (tl < 0) for (const k of [l - 1, l + 1]) if (lanes[k]?.unit && hasKw(db, s, f2, k, "guard")) { tl = k; break; }
    if (hasKw(db, s, p, l, "wings")) tl = -1;
    if (tl < 0) {
      ev.push({ e: "attack", u: x.u, h: f2 });
      const d = hitHero(s, ev, f2, atk); if (hasKw(db, s, p, l, "drain")) healHero(s, ev, p, d);
    } else {
      const y = lanes[tl].unit, back = hasKw(db, s, p, l, "ranged") || lanes[tl].unit.frozen ? 0 : atkOf(db, s, f2, tl), hp0 = y.hp;
      const venom = hasKw(db, s, p, l, "venom"), venomBack = hasKw(db, s, f2, tl, "venom") && !y.frozen, drainBack = hasKw(db, s, f2, tl, "drain");
      ev.push({ e: "attack", u: x.u, t: y.u });
      const d = hitUnit(db, s, ev, { p: f2, l: tl, unit: y }, atk), b = hitUnit(db, s, ev, { p, l, unit: x }, back);
      if (d > 0 && venom) y.hp = Math.min(y.hp, 0);
      if (b > 0 && venomBack) x.hp = Math.min(x.hp, 0);
      if (hasKw(db, s, p, l, "drain")) healHero(s, ev, p, d);
      if (b > 0 && drainBack) healHero(s, ev, f2, b);
      if (d > 0 && hasKw(db, s, p, l, "pierce") && atk > hp0) hitHero(s, ev, f2, atk - hp0);
    }
    sweep(db, s, ev);
  }
}

function endTurn(db, s, ev) {
  combat(db, s, ev);
  if (!s.over && s.players[s.active].alive) fireAll(db, s, ev, s.active, "dusk");
  if (!s.over) passTurn(db, s, ev);
}
function passTurn(db, s, ev) {
  for (let guard = 0; guard < 8 && !s.over; guard++) {
    const n = s.players.length; let i = s.active;
    do { i = (i + 1) % n; if (i === s.first) s.round++; } while (!s.players[i].alive);
    s.active = i; startTurn(db, s, ev);
    if (s.players[i].alive) return;
  }
}

/** Допустимые цели карты/умения: список {h} и {u}. */
export function legalTargets(db, s, p, kind) {
  const f = foeOf(s, p), side = (q) => q < 0 ? [] : s.players[q].lanes.filter((x) => x.unit).map((x) => ({ u: x.unit.u }));
  switch (kind) {
    case "enemy": return side(f);
    case "ally": return side(p);
    case "any": return [...side(f), ...side(p)];
    case "enemyOrHero": return f < 0 ? [] : [...side(f), { h: f }];
    default: return [];
  }
}
const same = (a, b) => !!a && !!b && (a.h !== undefined ? a.h === b.h : a.u !== undefined && a.u === b.u);

/** Выполнить действие места p. Возвращает {events} или {error}; при ошибке партия не меняется. */
export function act(db, s, p, a) {
  const ev = [], me = s.players[p];
  if (s.over) return { error: "Партия окончена" };
  if (!me || !me.alive) return { error: "Ты уже выбыл" };
  if (!a || typeof a !== "object") return { error: "Неверный ход" };
  if (a.t === "concede") { ev.push({ e: "concede", p }); me.hp = 0; sweep(db, s, ev); if (!s.over && s.active === p) passTurn(db, s, ev); return { events: ev }; }
  if (s.active !== p) return { error: "Сейчас не твой ход" };
  if (a.t === "end") { endTurn(db, s, ev); return { events: ev }; }
  if (a.t === "power") {
    const pw = db.heroes[me.hero].power;
    if (me.power) return { error: "Умение уже использовано" };
    if (me.sparks < pw.cost) return { error: "Не хватает искр" };
    let target = null;
    if (pw.target) { target = legalTargets(db, s, p, pw.target).find((x) => same(x, a.target)); if (!target) return { error: "Выбери цель" }; }
    me.sparks -= pw.cost; me.power = true; ev.push({ e: "power", p, target, now: me.sparks });
    run(db, s, ev, pw.fx, { p, l: -1, target }); sweep(db, s, ev);
    if (!s.over && !me.alive) passTurn(db, s, ev);
    return { events: ev };
  }
  const hi = me.hand.findIndex((c) => c.u === a.u);
  if (hi < 0) return { error: "Карты нет в руке" };
  const card = me.hand[hi], c = db.cards[card.id];
  if (a.t === "burn") {
    if (me.burned) return { error: "Сжигать можно одну карту за ход" };
    me.hand.splice(hi, 1); me.burned++; me.sparks = Math.min(db.rules.bank, me.sparks + db.rules.burnGain);
    ev.push({ e: "burn", p, card, now: me.sparks });
    if (c.fx?.burn) run(db, s, ev, c.fx.burn, { p, l: -1 });
  } else if (a.t === "play") {
    if (me.sparks < c.cost) return { error: "Не хватает искр" };
    const onLane = c.type !== "spell", l = a.lane;
    if (onLane && !(Number.isInteger(l) && l >= 0 && l < db.rules.lanes)) return { error: "Выбери тропу" };
    let target = null;
    if (c.target) {
      const legal = legalTargets(db, s, p, c.target).filter((t) => !(onLane && me.lanes[l].unit && t.u === me.lanes[l].unit.u));
      target = legal.find((x) => same(x, a.target)) || null;
      if (!target && (legal.length || c.type === "spell")) return { error: legal.length ? "Выбери цель" : "Нет подходящей цели" };
    }
    me.sparks -= c.cost; me.hand.splice(hi, 1);
    ev.push({ e: "play", p, card, lane: onLane ? l : null, target, now: me.sparks });
    if (c.type === "unit") {
      const old = me.lanes[l].unit;
      if (old) ev.push({ e: "replace", u: old.u, p, l }); // смена на тропе: прежнее существо уходит без «Последней строки»
      const x = settle(db, s, p, l, mkUnit(s, c, p)); ev.push({ e: "summon", p, l, unit: { ...x } });
      if (c.fx?.play) run(db, s, ev, c.fx.play, { p, l, unit: x, target });
    } else if (c.type === "relic") {
      me.lanes[l].relic = { u: s.uid++, id: c.id, dur: c.dur || 0 }; ev.push({ e: "relic", p, l, id: c.id });
      const h = c.aura?.hp || 0, y = me.lanes[l].unit; if (h && y) { y.hp += h; y.max += h; ev.push({ e: "buff", u: y.u, atk: 0, hp: h }); }
      if (c.fx?.play) run(db, s, ev, c.fx.play, { p, l, relic: me.lanes[l].relic, target });
    } else {
      run(db, s, ev, c.fx?.play || [], { p, l: -1, target }); sweep(db, s, ev);
      if (!s.over && me.alive) fireAll(db, s, ev, p, "spell");
    }
  } else return { error: "Неверный ход" };
  sweep(db, s, ev);
  if (!s.over && !me.alive) passTurn(db, s, ev);
  return { events: ev };
}

/** Что видит место p: чужие руки и все колоды скрыты. */
export function viewFor(s, p) {
  return { mode: s.mode, round: s.round, active: s.active, over: s.over, you: p, players: s.players.map((x, i) => ({
    name: x.name, hero: x.hero, team: x.team, hp: x.hp, max: x.max, sparks: x.sparks, alive: x.alive, burned: x.burned, power: x.power, away: !!x.away, bot: !!x.bot,
    deck: x.deck.length, grave: x.grave.length, handN: x.hand.length, hand: i === p ? x.hand : null, lanes: x.lanes })) };
}
/** Скрыть в событиях чужие взятые карты. */
export function eventsFor(ev, p) { return ev.map((x) => (x.e === "draw" && x.p !== p ? { e: "draw", p: x.p } : x)); }
