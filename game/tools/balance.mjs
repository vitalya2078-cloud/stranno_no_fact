// Прогон партий ботами: node tools/balance.mjs [секунд] — доли побед фракций, преимущество первого хода, вклад карт.
import { readFileSync } from "node:fs"; import { act, makeDb, newGame } from "../web/js/engine.js"; import { autoDeck, botMove } from "../web/js/ai.js";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
if (isMainThread) { const sec = +(process.argv[2] || 40); const T = { n: 0, first: 0, rounds: 0, h: {}, c: {} };
  const add = (o, k, [w, n]) => { o[k] ??= [0, 0]; o[k][0] += w; o[k][1] += n; };
  await Promise.all([1, 2, 3].map((i) => new Promise((ok) => new Worker(new URL(import.meta.url), { workerData: { sec, i } }).on("message", (r) => { T.n += r.n; T.first += r.first; T.rounds += r.rounds; for (const k in r.h) add(T.h, k, r.h[k]); for (const k in r.c) add(T.c, k, r.c[k]); }).on("exit", ok))));
  const pc = ([w, n]) => (100 * w / n).toFixed(0) + "%";
  console.log(`партий ${T.n}, первый ход выигрывает ${pc([T.first, T.n])}, раундов в среднем ${(T.rounds / T.n).toFixed(1)}`); for (const k in T.h) console.log(k, pc(T.h[k]), T.h[k][1]);
  const L = Object.entries(T.c).filter((x) => x[1][1] > 25).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]); const f = (x) => x.map(([k, v]) => `${k} ${pc(v)}(${v[1]})`).join(", "); console.log("сильные:", f(L.slice(0, 12))); console.log("слабые:", f(L.slice(-14)));
} else { const J = (f) => JSON.parse(readFileSync(new URL("../web/content/" + f, import.meta.url))); const db = makeDb({ ...J("cards.json"), ...J("heroes.json"), rules: JSON.parse(process.env.RULES || "{}") }), H = Object.keys(db.heroes); const r = { n: 0, first: 0, rounds: 0, h: {}, c: {} }; const t = Date.now(); let g = workerData.i * 1000;
  while (Date.now() - t < workerData.sec * 1000) { g++; const a = H[g % 4], b = H[(g + 1 + (Math.floor(g / 4) % 3)) % 4]; const s = newGame(db, [a, b].map((h, i) => ({ id: i, name: h, hero: h, deck: autoDeck(db, h) })), "duel", g * 7919).state; const played = [new Set(), new Set()]; let k = 0;
    while (!s.over && k++ < 600) { const p = s.active, m = botMove(db, s, p); if (m.t === "play") played[p].add(s.players[p].hand.find((c) => c.u === m.u).id); act(db, s, p, m); }
    if (!s.over || s.over.team === null) continue; const w = s.over.team; r.n++; r.rounds += s.round; if (w === s.first) r.first++; [a, b].forEach((h, i) => { r.h[h] ??= [0, 0]; r.h[h][1]++; if (i === w) r.h[h][0]++; for (const c of played[i]) { r.c[c] ??= [0, 0]; r.c[c][1]++; if (i === w) r.c[c][0]++; } }); }
  parentPort.postMessage(r); }
