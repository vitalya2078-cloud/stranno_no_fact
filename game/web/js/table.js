// Стол: живёт на телефоне хоста. Рассаживает игроков, ведёт партию, рассылает каждому его вид.
// Не знает о сети и экране: send(conn, msg) даёт вызывающий; conn 0 — сам хост.
import { act, deckError, eventsFor, makeDb, newGame, viewFor } from "./engine.js";
import { autoDeck, botMove } from "./ai.js";

export const PROTO = 1;
export const MODES = { duel: { name: "Дуэль", min: 2, max: 2, about: "Один на один" }, ring: { name: "Круг", min: 3, max: 4, about: "3–4 игрока, каждый бьёт следующего" }, teams: { name: "2 на 2", min: 4, max: 4, about: "Союзники сидят через одного" } };
const BOTS = ["Домовой", "Банник", "Кот Баюн", "Полуденница"];
const cleanName = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 16) || "Гость";

export class Table {
  constructor({ content, send, mode = "duel", turnSec = 90, onInfo = () => {}, speed = 1, level = 1 }) {
    Object.assign(this, { content, send, mode, turnSec, onInfo, speed, level });
    this.db = makeDb(content); this.seats = []; this.state = null; this.timers = {}; this.dead = false;
  }
  // ---- лобби
  seatOf(conn) { return this.seats.findIndex((s) => s.conn === conn); }
  toAll(f) { this.seats.forEach((s, i) => { if (s.conn !== null && !s.bot) this.send(s.conn, f(i)); }); }
  err(conn, text) { this.send(conn, { t: "err", text }); }
  lobby() {
    const seats = this.seats.map((s) => ({ name: s.name, hero: s.hero, bot: !!s.bot, host: s.conn === 0, on: s.bot || s.conn !== null }));
    const M = MODES[this.mode], n = seats.length;
    const why = n < M.min ? `Нужно игроков: ${M.min}` : null;
    this.toAll((i) => ({ t: "lobby", mode: this.mode, seats, you: i, why, playing: !!this.state, turnSec: this.turnSec, level: this.level }));
    this.onInfo({ name: this.seats[0]?.name || "", mode: this.mode, n, max: M.max, playing: !!this.state });
  }
  onMessage(conn, m) {
    if (this.dead || !m || typeof m !== "object") return;
    const i = this.seatOf(conn);
    if (m.t === "hello") return this.hello(conn, m);
    if (i < 0) return;
    const seat = this.seats[i];
    switch (m.t) {
      case "deck": if (!this.state) { this.setDeck(seat, m); this.lobby(); } return;
      case "act": return this.play(i, m.a, conn);
      case "emote": if (Number.isInteger(m.i) && m.i >= 0 && m.i < 8 && Date.now() - (seat.em || 0) > 1500) { seat.em = Date.now(); this.toAll(() => ({ t: "emote", p: i, i: m.i })); } return;
      case "leave": return this.leave(conn);
    }
    if (conn !== 0) return; // дальше — только хост
    if (m.t === "again") { this.clear(); this.state = null; this.seats = this.seats.filter((s) => s.bot || s.conn !== null); return this.lobby(); }
    if (this.state) return;
    switch (m.t) {
      case "mode": if (Object.hasOwn(MODES, m.mode)) { this.mode = m.mode; while (this.seats.length > MODES[m.mode].max) { const k = this.seats.findLastIndex((s) => s.bot); this.drop(k > 0 ? k : this.seats.length - 1, "Хост сменил режим: мест стало меньше"); } this.lobby(); } return;
      case "bot": if (this.seats.length < MODES[this.mode].max) { this.addBot(); this.lobby(); } return;
      case "kick": if (Number.isInteger(m.i) && m.i > 0 && m.i < this.seats.length) { this.drop(m.i, "Хост освободил твоё место"); this.lobby(); } return;
      case "swap": if (Number.isInteger(m.i) && this.seats.length > 2 && m.i > 0 && m.i < this.seats.length) { const j = m.i + 1 < this.seats.length ? m.i + 1 : 1; [this.seats[m.i], this.seats[j]] = [this.seats[j], this.seats[m.i]]; this.lobby(); } return;
      case "opts": if ([0, 45, 90, 150].includes(m.turnSec)) this.turnSec = m.turnSec; if ([0, 1].includes(m.level)) this.level = m.level; return this.lobby();
      case "start": return this.start();
    }
  }
  hello(conn, m) {
    if (m.proto !== PROTO) { this.send(conn, { t: "bye", text: "Разные версии игры. Обновите приложение на обоих телефонах." }); return; }
    if (typeof m.key !== "string" || m.key.length < 8) return;
    const back = this.seats.find((s) => s.key === m.key);
    if (back) { // вернулся после обрыва
      if (back.conn !== null && back.conn !== conn) { const old = back.conn; back.conn = conn; this.send(old, { t: "bye", text: "Игра открыта в другом окне", again: true }); }
      back.conn = conn; this.welcome(conn);
      const i = this.seats.indexOf(back);
      if (this.state) { if (!back.gone) this.state.players[i].away = false; this.lobby(); this.broadcast([]); if (this.state.active === i) this.schedule(); } else this.lobby();
      return;
    }
    if (this.state) { this.send(conn, { t: "bye", text: "За этим столом уже играют" }); return; }
    if (this.seats.length >= MODES[this.mode].max) { const b = this.seats.findIndex((s) => s.bot); if (b < 0) { this.send(conn, { t: "bye", text: "За столом нет мест" }); return; } this.seats.splice(b, 1); } // живой игрок занимает место бота
    const seat = { conn, key: m.key, name: cleanName(m.name) };
    let k = 2; const base = seat.name; while (this.seats.some((s) => s.name === seat.name)) seat.name = `${base.slice(0, 13)} ${k++}`;
    this.setDeck(seat, m); this.seats.push(seat); this.welcome(conn); this.lobby();
  }
  welcome(conn) { this.send(conn, { t: "welcome", proto: PROTO, content: conn === 0 ? null : this.content }); }
  setDeck(seat, m) { // колода, собранная на другой версии карт, заменяется готовой
    const hero = Object.hasOwn(this.db.heroes, m.hero) ? m.hero : Object.keys(this.db.heroes)[0], e = deckError(this.db, hero, m.deck);
    seat.hero = hero; seat.deck = e ? autoDeck(this.db, hero) : m.deck.slice();
    if (e && seat.conn !== null) this.err(seat.conn, "Твоя колода не подошла этому столу — играешь готовой");
  }
  addBot() { const used = new Set(this.seats.map((s) => s.name)), H = Object.keys(this.db.heroes), free = H.filter((h) => !this.seats.some((s) => s.hero === h)), pool = free.length ? free : H;
    const hero = pool[Math.floor(Math.random() * pool.length)]; this.seats.push({ conn: null, bot: true, name: BOTS.find((x) => !used.has(x)) || "Бот", hero, deck: autoDeck(this.db, hero) }); }
  drop(i, text) { const [s] = this.seats.splice(i, 1); if (s?.conn) this.send(s.conn, { t: "bye", text }); }
  onClosed(conn) { const i = this.seatOf(conn); if (i < 0) return; const s = this.seats[i]; s.conn = null;
    if (!this.state) { this.seats.splice(i, 1); this.lobby(); } else { this.state.players[i].away = true; this.lobby(); this.broadcast([]); if (this.state.active === i) this.schedule(); } }
  leave(conn) { // ушёл сам: в партии доигрывает бот
    const i = this.seatOf(conn); if (i < 0) return; const s = this.seats[i]; s.conn = null; if (this.state) { s.gone = true; s.key = null; } this.send(conn, { t: "bye", text: "" });
    if (!this.state) { this.seats.splice(i, 1); this.lobby(); } else { this.state.players[i].away = true; this.broadcast([]); if (this.state.active === i) this.schedule(); } }
  close(text = "Хост закрыл стол") { this.clear(); this.dead = true; for (const s of this.seats) if (s.conn) this.send(s.conn, { t: "bye", text }); this.seats = []; }

  // ---- партия
  start() {
    const M = MODES[this.mode]; if (this.seats.length < M.min || this.seats.length > M.max) return this.lobby();
    const g = newGame(this.db, this.seats.map((s, i) => ({ id: i, name: s.name, hero: s.hero, deck: s.deck })), this.mode, (Math.random() * 2 ** 31) | 0);
    this.state = g.state; this.state.players.forEach((p, i) => { p.bot = !!this.seats[i].bot; });
    this.lobby(); this.broadcast(g.events, true); this.schedule(g.events.length);
  }
  broadcast(ev, begin = false) {
    const left = this.deadline ? Math.max(0, this.deadline - Date.now()) : 0;
    this.toAll((i) => ({ t: "game", view: viewFor(this.state, i), ev: eventsFor(ev, i), left, begin }));
  }
  play(i, a, conn = null) {
    if (!this.state) return;
    const was = this.state.active, r = act(this.db, this.state, i, a);
    if (r.error) { if (conn !== null) { this.err(conn, r.error); this.send(conn, { t: "game", view: viewFor(this.state, i), ev: [], left: this.deadline ? Math.max(0, this.deadline - Date.now()) : 0 }); } return false; }
    const turned = this.state.active !== was || r.events.some((e) => e.e === "turn");
    if (this.state.over) { this.clear(); this.broadcast(r.events); return true; }
    if (turned) this.setDeadline(r.events.length);
    this.broadcast(r.events); this.schedule(r.events.length, !turned);
    return true;
  }
  clear() { clearTimeout(this.timers.bot); clearTimeout(this.timers.turn); this.deadline = 0; }
  setDeadline(n = 0) { this.deadline = this.turnSec ? Date.now() + this.turnSec * 1000 + Math.min(n * 200, 6000) : 0; }
  /** Поставить таймер хода и, если ходит бот (или отсутствующий), его следующее действие. */
  schedule(nEvents = 0, keep = false) {
    clearTimeout(this.timers.bot); if (this.dead || !this.state || this.state.over) return;
    const i = this.state.active, p = this.state.players[i];
    if (!keep) { clearTimeout(this.timers.turn); if (!this.deadline || this.deadline < Date.now()) this.setDeadline(nEvents);
      if (this.deadline) this.timers.turn = setTimeout(() => { if (this.state && !this.state.over && this.state.active === i) this.play(i, { t: "end" }); }, this.deadline - Date.now()); }
    if (p.bot || p.away) {
      const wait = p.bot || this.seats[i].gone || p.botting ? 700 + Math.min(nEvents * 230, 4200) : 15000; // отсутствующему даём 15 секунд вернуться
      this.timers.bot = setTimeout(() => { if (!this.state || this.state.over || this.state.active !== i || !(p.bot || p.away)) return; p.botting = !p.bot;
        if (this.play(i, botMove(this.db, this.state, i, this.level)) === false) this.play(i, { t: "end" }); }, wait * this.speed);
    } else p.botting = false;
  }
}
