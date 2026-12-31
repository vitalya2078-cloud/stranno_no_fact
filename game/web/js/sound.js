// Звук. Файлы берутся по списку audio/sounds.json; чего там нет — озвучивается коротким синтезом, чтобы игра не была немой.
import { store } from "./util.js";
const NAME = { tap: "ui_click", pick: "select", play: "card_play", hit: "hurt", hero: "hurt", swing: "attack", turn: "your_turn", foeturn: "turn", win: "victory", lose: "defeat", nope: "error" }; // наши события → имена в списке
let ctx, sfx, map = {}, buf = {}, music = null, want = null;
const vol = (k) => store.get(k, k === "music" ? 0.45 : 0.8);
export async function initSound() { try { const r = await fetch("audio/sounds.json"); if (r.ok) map = await r.json(); } catch {}
  addEventListener("pointerdown", unlock, { capture: true }); }
function unlock() { if (!ctx) { ctx = new AudioContext(); sfx = ctx.createGain(); sfx.connect(ctx.destination); applyVolume(); for (const [k, v] of Object.entries(map.sfx || {})) load(k, v.file); } if (ctx.state === "suspended") ctx.resume(); if (want) playMusic(want); }
async function load(k, v) { for (const f of [].concat(v)) try { const r = await fetch(f); if (r.ok) (buf[k] = buf[k] || []).push(await ctx.decodeAudioData(await r.arrayBuffer())); } catch {} }
export function applyVolume() { if (sfx) sfx.gain.value = vol("sfx") ** 1.5; if (music) music.volume = vol("music") ** 1.5; }
export function playMusic(k) { want = k; const f = map.music?.[k]; if (!ctx || music?.key === k) return; if (music) { music.pause(); music = null; } if (!f) return; music = new Audio([].concat(f)[Math.floor(Math.random() * [].concat(f).length)]); music.key = k; music.loop = true; applyVolume(); music.play().catch(() => { music = null; }); }
export function hush(on) { if (on) { music?.pause(); } else if (music) music.play().catch(() => {}); }
function tone(f0, f1, d, type = "sine", g = 0.3, at = 0) { const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(sfx); o.start(t); o.stop(t + d + 0.02); }
function noise(d, f, q = 1, g = 0.3, at = 0, f1 = f) { const t = ctx.currentTime + at, n = Math.ceil(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = b; l.type = "bandpass"; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(l).connect(a).connect(sfx); s.start(t); }
const SYN = {
  tap: () => noise(0.04, 2200, 2, 0.18), draw: () => noise(0.13, 1600, 0.8, 0.22, 0, 3600), play: () => { noise(0.1, 500, 0.8, 0.5); tone(150, 70, 0.14, "sine", 0.4); },
  hit: () => { noise(0.1, 900, 0.7, 0.6, 0, 300); tone(170, 55, 0.16, "triangle", 0.5); }, hero: () => { tone(110, 38, 0.32, "sine", 0.7); noise(0.16, 300, 0.7, 0.5); },
  heal: () => { tone(520, 540, 0.25, "sine", 0.15); tone(780, 800, 0.3, "sine", 0.12, 0.09); }, burn: () => { noise(0.5, 900, 0.6, 0.35, 0, 2600); noise(0.3, 3000, 2, 0.12, 0.1); }, freeze: () => { [1900, 2500, 3100].forEach((f, i) => tone(f, f * 0.98, 0.3, "sine", 0.08, i * 0.05)); noise(0.2, 5000, 3, 0.1); },
  death: () => { noise(0.35, 700, 0.6, 0.35, 0, 120); tone(120, 45, 0.35, "sine", 0.35); }, buff: () => { tone(330, 495, 0.2, "triangle", 0.2); }, ward: () => tone(900, 1200, 0.18, "triangle", 0.18), spell: () => { noise(0.35, 500, 1.2, 0.25, 0, 3200); tone(300, 620, 0.3, "sine", 0.14); },
  turn: () => { tone(294, 294, 0.5, "triangle", 0.22); tone(440, 440, 0.6, "triangle", 0.18, 0.12); }, win: () => [294, 370, 440, 587].forEach((f, i) => tone(f, f, 0.7, "triangle", 0.22, i * 0.14)), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, f * 0.99, 0.8, "triangle", 0.2, i * 0.2)),
};
export function play(k) { if (!ctx || vol("sfx") <= 0) return; const f = NAME[k] || k, b = buf[f]; if (b?.length) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[Math.floor(Math.random() * b.length)]; g.gain.value = map.sfx[f].vol ?? 1; s.connect(g).connect(sfx); s.start(); } else SYN[k]?.(); }
