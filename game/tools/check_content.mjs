// Проверка содержания: каждая карта должна быть понятна движку. Запуск: node tools/check_content.mjs [--texts]
import { readFileSync, existsSync } from "node:fs";
import { makeDb } from "../web/js/engine.js"; import { cardLines, KW, WHEN } from "../web/js/text.js";
const R = (f) => JSON.parse(readFileSync(new URL("../web/content/" + f, import.meta.url)));
const content = { ...R("cards.json"), ...R("heroes.json") }, db = makeDb(content), err = [];
const DO = "damage heal buff draw spark summon destroy kw freeze silence bounce burnRandom shatter recall".split(" "), TO = "target self lane opposite adjacent myHero enemyHero allEnemies allAllies otherAllies everyone team randomEnemy randomAlly here mine".split(" ");
const IFS = "burned low alone full facing open frozenFoe".split(" ");
const seen = new Set();
const fxs = (id, list, target) => { for (const f of list) { if (!DO.includes(f.do)) err.push(`${id}: do ${f.do}`); if (f.to && !TO.includes(f.to)) err.push(`${id}: to ${f.to}`); if (f.if && !IFS.includes(f.if)) err.push(`${id}: if ${f.if}`);
  if (f.do === "summon" && db.cards[f.card]?.type !== "unit") err.push(`${id}: призыв ${f.card}`); if (f.to === "target" && !target) err.push(`${id}: нет target`); if (!f.to && ["damage", "heal", "buff", "destroy", "kw", "freeze", "silence", "bounce"].includes(f.do)) err.push(`${id}: нет to`);
  if (f.do === "kw" && !KW[f.add]) err.push(`${id}: kw ${f.add}`); } };
for (const c of content.cards) {
  if (seen.has(c.id)) err.push("повтор " + c.id); seen.add(c.id);
  if (!content.factions[c.faction]) err.push(`${c.id}: фракция`); if (!["unit", "spell", "relic"].includes(c.type)) err.push(`${c.id}: тип`);
  if (!(c.cost >= 0 && c.cost <= 7)) err.push(`${c.id}: цена`); if (c.type === "unit" && !(c.hp > 0 && c.atk >= 0)) err.push(`${c.id}: характеристики`);
  for (const k of c.kw || []) if (!KW[k]) err.push(`${c.id}: свойство ${k}`);
  for (const [w, l] of Object.entries(c.fx || {})) { if (!WHEN[w]) err.push(`${c.id}: момент ${w}`); fxs(c.id, l, c.target); }
  if (process.argv.includes("--texts")) console.log(`${c.name} — ${cardLines(c, db).map((x) => (x.b ? x.b + ": " : "") + x.t).join(" | ")}`);
}
for (const h of content.heroes) fxs(h.id, h.power.fx, h.power.target);
const noArt = content.cards.map((c) => c.id).concat(content.heroes.map((h) => "hero_" + h.id)).filter((x) => !existsSync(new URL(`../web/art/${x}.svg`, import.meta.url)));
console.log(`карт ${content.cards.length}, героев ${content.heroes.length}, без арта ${noArt.length}`); if (err.length) { console.error(err.join("\n")); process.exit(1); }
