// Бот: перебирает доступные действия, проигрывает каждое на копии партии и берёт лучшее.
import { act, atkOf, foeOf, legalTargets, shuffle } from "./engine.js";
const clone = (x) => JSON.parse(JSON.stringify(x));
const KW = { rush: 0.4, guard: 1.2, ward: 1.5, pierce: 0.8, drain: 1.2, venom: 2, ranged: 1.3, wings: 1.5, regen: 1.2 };

function value(db, s, p) {
  if (s.over) return s.over.team === s.players[p].team ? 1000 : s.over.team === null ? -200 : -1000;
  if (!s.players[p].alive) return -900;
  const side = (q) => { const x = s.players[q]; let v = 0;
    x.lanes.forEach((ln, l) => { if (ln.unit) { v += atkOf(db, s, q, l) * 1.3 + ln.unit.hp + 0.6 + (ln.unit.frozen ? -1.5 : 0); if (!ln.unit.mute) for (const k of ln.unit.kw) v += KW[k] || 0; if (!ln.unit.mute && db.cards[ln.unit.id].fx) v += 0.7; } if (ln.relic) v += 2; });
    return v + x.hand.length * 1.4 + Math.min(x.sparks, 6) * 0.35 + x.hp * 0.55 - (x.hp < 9 ? (9 - x.hp) * 0.9 : 0); };
  const f = foeOf(s, p); let v = side(p) - side(f) * 1.05;
  // угроза: что противник ударит в ответ по пустым тропам
  s.players.forEach((x, q) => { if (x.alive && x.team !== s.players[p].team && foeOf(s, q) === p) x.lanes.forEach((ln, l) => { if (ln.unit && !s.players[p].lanes[l].unit) v -= atkOf(db, s, q, l) * 0.6; }); });
  return v;
}
export function options(db, s, p) {
  const me = s.players[p], out = [];
  for (const h of me.hand) {
    const c = db.cards[h.id];
    if (!me.burned) out.push({ t: "burn", u: h.u });
    if (c.cost > me.sparks) continue;
    const lanes = c.type === "spell" ? [undefined] : [0, 1, 2];
    for (const lane of lanes) {
      const ts = c.target ? legalTargets(db, s, p, c.target).filter((t) => lane === undefined || t.u === undefined || t.u !== me.lanes[lane].unit?.u) : [];
      if (c.target && !ts.length && c.type === "spell") continue;
      for (const target of ts.length ? ts : [undefined]) out.push({ t: "play", u: h.u, lane, target });
    }
  }
  const pw = db.heroes[me.hero].power;
  if (!me.power && me.sparks >= pw.cost) for (const target of pw.target ? legalTargets(db, s, p, pw.target) : [undefined]) out.push({ t: "power", target });
  return out;
}
/** level: 0 — новичок, 1 — опытный */
export function botMove(db, s, p, level = 1) {
  const base = clone(s); base.rng = (Math.random() * 1e9) | 0; // бот не подглядывает в порядок колоды
  for (const x of base.players) shuffle(base, x.deck);
  const score = (a) => { const c = clone(base); if (a) { const r = act(db, c, p, a); if (r.error) return -1e9; }
    if (!c.over && c.active === p) act(db, c, p, { t: "end" });
    return value(db, c, p) + (level ? 0 : Math.random() * 9); };
  let best = { t: "end" }, bv = score(null) + 0.05;
  for (const a of options(db, base, p)) { const v = score(a); if (v > bv) { bv = v; best = a; } }
  return best;
}
export function autoDeck(db, heroId, rand = Math.random) {
  const f = db.heroes[heroId].faction, R = db.rules, pool = [];
  for (const c of Object.values(db.cards)) if (!c.token && (c.faction === f || c.faction === "neutral")) for (let i = 0; i < (c.rarity === 4 ? 1 : R.copies); i++) pool.push({ id: c.id, w: rand() + (c.faction === f ? 0.45 : 0) + (c.cost <= 3 ? 0.15 : 0) });
  return pool.sort((a, b) => b.w - a.w).slice(0, R.deck).map((x) => x.id);
}
