// Описание карты строится из её данных, поэтому текст всегда совпадает с механикой (в том числе после облачной правки баланса).
export const KW = {
  rush: ["Рывок", "Бьёт в тот же ход, когда вышло на тропу"],
  guard: ["Заслон", "Прикрывает соседние пустые тропы: удар по герою принимает на себя"],
  ward: ["Оберег", "Первый полученный урон гасится полностью"],
  pierce: ["Пронзание", "Лишний урон проходит во вражеского героя"],
  drain: ["Кровопийство", "Нанесённый в бою урон лечит твоего героя"],
  venom: ["Яд", "Любое раненное им в бою существо погибает"],
  ranged: ["Дальнобой", "Атакуя, не получает ответного урона"],
  wings: ["Крылья", "Бьёт прямо во вражеского героя, даже если напротив кто-то стоит"],
  regen: ["Живучесть", "В начале твоего хода полностью исцеляется"],
};
export const WHEN = { play: "Клич", death: "Тризна", dawn: "Рассвет", dusk: "Закат", attack: "Удар", hurt: "Боль", burn: "Пепел", spell: "Отголосок" };
export const WHEN_HELP = { play: "срабатывает, когда карта сыграна", death: "срабатывает, когда существо погибает", dawn: "в начале твоего хода", dusk: "в конце твоего хода, после боя",
  attack: "перед атакой", hurt: "когда получает урон и выживает", burn: "когда эту карту сжигают из руки", spell: "когда ты сыграл заклинание" };
export const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const IF = { burned: "если в этот ход ты сжигал карту, ", low: "если у твоего героя не больше 12 здоровья, ", alone: "если это твоё единственное существо, ", full: "если все твои тропы заняты, ",
  facing: "если напротив есть враг, ", open: "если напротив пусто, ", frozenFoe: "если у врага есть существо в Морозе, " };
const NUM = { allies: "за каждое твоё существо", relics: "за каждый твой артефакт", hand: "за каждую карту в руке", atk: "равно атаке" };
// падежи целей: кому (дат.) / кого (вин.)
const T = {
  target: ["цели", "цель"], self: ["себе", "себя"], lane: ["существу на этой тропе", "существо на этой тропе"], opposite: ["существу напротив", "существо напротив"], adjacent: ["соседним существам", "соседние существа"],
  myHero: ["своему герою", "своего героя"], enemyHero: ["вражескому герою", "вражеского героя"], allEnemies: ["всем врагам на тропах", "всех врагов на тропах"], allAllies: ["всем твоим существам", "все твои существа"],
  otherAllies: ["остальным твоим существам", "остальные твои существа"], everyone: ["всем существам", "все существа"], team: ["героям твоей команды", "героев твоей команды"],
  randomEnemy: ["случайному врагу на тропе", "случайного врага на тропе"], randomAlly: ["случайному твоему существу", "случайное твоё существо"],
};
const TARGET = { enemy: ["вражескому существу", "вражеское существо"], ally: ["твоему существу", "твоё существо"], any: ["любому существу", "любое существо"], enemyOrHero: ["врагу или его герою", "врага или его героя"] };
const sg = (n) => (n > 0 ? "+" + n : "−" + Math.abs(n));

function one(f, db, tk, again) {
  const who = (k) => (f.to === "target" && again ? ["ему же", "него же"][k] : f.to === "target" && tk ? TARGET[tk][k] : (T[f.to] || ["", ""])[k]);
  const dyn = typeof f.n === "string", n = f.n ?? 1, by = dyn ? (f.n === "atk" ? ", " + NUM.atk : " " + NUM[f.n]) : "";
  switch (f.do) {
    case "damage": return `${dyn ? (f.n === "atk" ? "урон" : "1 урон") : n === 1 ? "1 урон" : n + " урона"} ${who(0)}${by}`;
    case "heal": return `исцели ${who(1)} на ${dyn ? 1 : n}${by}`;
    case "buff": return `${f.atk && f.hp ? `${sg(f.atk)} атаки и ${sg(f.hp)} здоровья` : f.atk ? `${sg(f.atk)} атаки` : `${sg(f.hp || 0)} здоровья`} ${who(0)}`;
    case "draw": return dyn ? `возьми по карте${by}` : n === 1 ? "возьми карту" : `возьми ${n} ${plural(n, "карту", "карты", "карт")}`;
    case "spark": return dyn ? `+1 искра${by}` : `${sg(n)} ${plural(n, "искра", "искры", "искр")}`;
    case "summon": { const c = db.cards[f.card], cnt = n > 1 ? ` (${n})` : ""; return `призови «${c?.name || "?"}» ${c?.atk}/${c?.hp}${cnt}${f.to === "here" ? " на эту тропу" : ""}`; }
    case "destroy": return `уничтожь ${who(1)}`;
    case "kw": return `дай ${who(0)} «${KW[f.add]?.[0] || f.add}»`;
    case "freeze": return `наложи Мороз на ${who(1)}`;
    case "silence": return `предай забвению ${who(1)}`;
    case "bounce": return `верни в руку ${who(1)}`;
    case "burnRandom": if (f.to === "mine") return "сожги случайную свою карту из руки, её Пепел сработает"; return n === 1 ? "враг теряет случайную карту из руки" : `враг теряет ${n} ${plural(n, "случайную карту", "случайные карты", "случайных карт")} из руки`;
    case "shatter": return n === 1 ? "разбей артефакт врага" : `разбей артефакты врага (${n})`;
    case "recall": return n === 1 ? "верни в руку случайное своё павшее существо" : `верни в руку ${n} случайных своих павших существа`;
    default: return "";
  }
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export function fxText(list, db, tk) { const out = []; let last = null, again = false; for (const f of list) { const t = one(f, db, tk, again); if (f.to === "target") again = true; if (f.if && f.if === last) out.push("и " + t); else out.push((f.if ? IF[f.if] : "") + t); last = f.if || null; } return cap(out.join("; ").replaceAll("; и ", " и ")) + "."; }
/** Список строк: [{b: "Появление", t: "2 урона цели."}] */
export function cardLines(c, db) {
  const out = [];
  if (c.kw?.length) out.push({ b: c.kw.map((k) => KW[k]?.[0] || k).join(", "), t: "", kw: true });
  if (c.aura) { const a = []; if (c.aura.atk) a.push(`${sg(c.aura.atk)} атаки`); if (c.aura.hp) a.push(`${sg(c.aura.hp)} здоровья`); for (const k of c.aura.kw || []) a.push(`«${KW[k]?.[0]}»`); out.push({ b: "Тропа", t: `существо здесь получает ${a.join(" и ")}.` }); }
  if (c.dur) out.push({ b: "", t: `Держится ${c.dur} ${plural(c.dur, "рассвет", "рассвета", "рассветов")}.` });
  for (const [w, list] of Object.entries(c.fx || {})) out.push({ b: c.type === "spell" && w === "play" ? "" : WHEN[w], t: fxText(list, db, c.target) });
  if (c.dur) out.push(out.shift && out.splice(out.findIndex((x) => x.t.startsWith("Держится")), 1)[0]);
  return out;
}
export const TYPE = { unit: "Существо", spell: "Заклинание", relic: "Артефакт" };
export const RARITY = ["", "Обычная", "Редкая", "Эпическая", "Легендарная"];
/** Слова для подсказок под увеличенной картой */
export function glossary(c) { const o = (c.kw || []).map((k) => KW[k]).filter(Boolean), fx = Object.entries(c.fx || {});
  for (const [w] of fx) if (!(c.type === "spell" && w === "play")) o.push([WHEN[w], WHEN_HELP[w]]);
  for (const [, l] of fx) for (const f of l) { if (f.do === "freeze") o.push(["Мороз", "существо пропускает ближайший удар и не отвечает"]); if (f.do === "silence") o.push(["Забвение", "существо теряет свойства и эффекты"]); if (f.do === "kw") o.push(KW[f.add]); }
  for (const k of c.aura?.kw || []) o.push(KW[k]);
  return [...new Map(o.map((x) => [x[0], x])).values()]; }
