// Оформление: рамки карт по фракциям, значки стоимости/атаки/здоровья, рубашка, фон стола, тесьма.
// node game/tools/art/ui.js → game/web/art/ui/*.svg
'use strict';
const fs = require('fs'), path = require('path');
const { C, Art, flake, sparkle, flame, figure } = require('./kit');
const OUT = path.join(__dirname, '..', '..', 'web', 'art', 'ui');
fs.mkdirSync(OUT, { recursive: true });
const FAC = {
  prirechye: { col: '#3E7666', acc: '#C9962E' }, inei: { col: '#4F7391', acc: '#DCE6EC' }, kuzni: { col: '#B8321F', acc: '#E0A13A' },
  nav: { col: '#4A3B57', acc: '#8FA36A' }, neutral: { col: '#6B5A45', acc: '#C9962E' },
};
const W = 250, H = 350;
// плетёнка-тесьма вдоль прямоугольника
function braidRect(x, y, w, h, c1, c2, step = 9, amp = 2.6) {
  const per = 2 * (w + h), n = Math.round(per / step) * 4;
  const pt = t => { let d = t * per; if (d < w) return [x + d, y, 0, 1]; d -= w; if (d < h) return [x + w, y + d, -1, 0]; d -= h; if (d < w) return [x + w - d, y + h, 0, -1]; d -= w; return [x, y + h - d, 1, 0]; };
  let out = '';
  for (const [ph, col] of [[0, c1], [Math.PI, c2]]) {
    let dd = '';
    for (let i = 0; i <= n; i++) { const t = i / n, [px, py, nx, ny] = pt(t % 1); const o = Math.sin(t * per / step * Math.PI + ph) * amp; dd += (i ? 'L' : 'M') + (px + nx * o).toFixed(1) + ' ' + (py + ny * o).toFixed(1); }
    out += `<path d="${dd}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
  }
  return out;
}
const noise = id => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.36  0 0 0 0 0.27  0 0 0 0 0.16  0 0 0 0.09 0"/></filter>`;

// Рамка карты: окно арта прозрачное (x18 y40 w214 h156), лента названия y196–226, поле текста y232–316
function frame(f, gold) {
  const { col, acc } = FAC[f] || FAC.neutral;
  const edge = gold ? '#C9962E' : col;
  const art = 'M18 40H232V196H18Z';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${noise('n' + f)}` +
    `<clipPath id="r${f}"><rect width="${W}" height="${H}" rx="14"/></clipPath>` +
    (gold ? `<linearGradient id="gd${f}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D37A"/><stop offset=".5" stop-color="#C9962E"/><stop offset="1" stop-color="#8A6418"/></linearGradient>` : '') +
    `</defs><g clip-path="url(#r${f})">`;
  // бумага с вырезом под арт (evenodd)
  s += `<path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z${art}" fill="#F4EAD2"/>`;
  s += `<path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z${art}" filter="url(#n${f})"/>`;
  // цветная кайма
  s += `<path fill-rule="evenodd" d="M0 0H${W}V${H}H0ZM9 9V${H - 9}H${W - 9}V9Z" fill="${gold ? `url(#gd${f})` : edge}"/>`;
  s += `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="none" stroke="#2B2118" stroke-width="1.6"/>`;
  s += braidRect(13, 13, W - 26, H - 26, '#2B2118', gold ? '#B8321F' : acc === '#DCE6EC' ? '#4F7391' : acc, 8, 2.2);
  // окно арта: двойной контур
  s += `<path d="${art}" fill="none" stroke="#2B2118" stroke-width="3"/>`;
  s += `<path d="M22 44H228V192H22Z" fill="none" stroke="#2B2118" stroke-width="0.8" opacity=".5"/>`;
  // лента названия
  s += `<path d="M10 200H240L234 211L240 222H10L16 211Z" fill="${edge === '#C9962E' ? '#E9CF85' : '#EFE3C8'}" stroke="#2B2118" stroke-width="2"/>`;
  s += `<path d="M10 200L18 194V200M240 200L232 194V200" fill="${col}" stroke="#2B2118" stroke-width="1.4"/>`;
  // поле текста
  s += `<rect x="22" y="232" width="206" height="86" rx="6" fill="#FBF5E6" stroke="#2B2118" stroke-width="1.4"/>`;
  s += `<path d="M30 242H220" stroke="${col}" stroke-width="1" opacity=".4"/>`;
  // уголки-ромбики
  for (const [x, y] of [[232, 24], [125, 330]]) s += `<path d="M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z" fill="${col}" stroke="#2B2118" stroke-width="1.2"/>`;
  s += `</g><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="13" fill="none" stroke="#2B2118" stroke-width="2"/></svg>`;
  return s;
}
// значок стоимости: ромб-искра
const cost = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="M30 3L56 30L30 57L4 30Z" fill="#C9962E" stroke="#2B2118" stroke-width="3" stroke-linejoin="round"/><path d="M30 10L49 30L30 50L11 30Z" fill="#E0B24A" stroke="#2B2118" stroke-width="1.2" opacity=".9"/><path d="M30 3V10M56 30H49M30 57V50M4 30H11" stroke="#2B2118" stroke-width="1.6"/></svg>`;
// атака: красная печать с топориками
const atk = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="M30 3C44 3 57 13 57 30C57 46 45 57 30 57C14 57 3 46 3 30C3 14 15 3 30 3Z" fill="#B8321F" stroke="#2B2118" stroke-width="3"/><circle cx="30" cy="30" r="20" fill="none" stroke="#F4EAD2" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/><path d="M8 52L18 42M52 52L42 42" stroke="#2B2118" stroke-width="3" stroke-linecap="round"/></svg>`;
// здоровье: зелёный щит
const hp = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="M6 6H54L52 34C50 46 40 54 30 58C20 54 10 46 8 34Z" fill="#3E7666" stroke="#2B2118" stroke-width="3" stroke-linejoin="round"/><path d="M12 12H48L46 33C45 42 38 49 30 52C22 49 15 42 14 33Z" fill="none" stroke="#F4EAD2" stroke-width="1.4" opacity=".7"/></svg>`;
// прочность артефакта: песочные часы-свеча
const dur = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect x="16" y="14" width="28" height="40" rx="4" fill="#EFE3C8" stroke="#2B2118" stroke-width="3"/><path d="M30 2C36 8 36 12 30 14C24 12 24 8 30 2Z" fill="#E0A13A" stroke="#2B2118" stroke-width="2"/></svg>`;

// рубашка карты
function back() {
  const a = new Art('back', '0 0 250 350');
  a.add(`<rect width="250" height="350" rx="14" fill="#2B2118"/>`);
  a.add(`<rect x="8" y="8" width="234" height="334" rx="9" fill="#B8321F"/>`);
  a.add(braidRect(16, 16, 218, 318, '#EFE3C8', '#C9962E', 9, 2.6));
  a.add(`<rect x="26" y="26" width="198" height="298" rx="6" fill="#3A2A20" stroke="#EFE3C8" stroke-width="1.6"/>`);
  // узор: ромбы-искры сеткой
  for (let y = 44; y < 320; y += 30) for (let x = 44 + ((y / 30) % 2) * 15; x < 214; x += 30) a.add(`<path d="M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z" fill="#C9962E" opacity=".35"/>`);
  // медальон: книга-летопись с искрой
  a.add(`<circle cx="125" cy="175" r="62" fill="#EFE3C8" stroke="#2B2118" stroke-width="4"/><circle cx="125" cy="175" r="54" fill="none" stroke="#B8321F" stroke-width="2" stroke-dasharray="4 4"/>`);
  a.shape([[88, 168], [125, 176], [162, 168], [162, 206], [125, 214], [88, 206]], C.white, { sharp: true, w: 3 });
  a.line([[125, 176], [125, 214]], C.ink, 2.4);
  for (let i = 0; i < 3; i++) { a.line([[96, 182 + i * 8], [118, 186 + i * 8]], C.ink, 1.4, { op: 0.6 }); a.line([[132, 186 + i * 8], [154, 182 + i * 8]], C.ink, 1.4, { op: 0.6 }); }
  a.glow(125, 146, 30, C.fire2, 0.8);
  a.add(`<path d="M125 120C136 134 138 144 132 154C130 160 120 160 118 154C112 144 114 134 125 120Z" fill="#E0A13A" stroke="#2B2118" stroke-width="2.6"/><path d="M125 136C130 144 130 150 125 154C120 150 120 144 125 136Z" fill="#F2D37A"/>`);
  return a.svg().replace('<svg ', '<svg ');
}
// фон стола: тайл пергамента 256×256 с шумом и редкими пятнами
const table = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><defs>${noise('tn')}<radialGradient id="ts"><stop offset="0" stop-color="#C9A86A" stop-opacity=".22"/><stop offset="1" stop-color="#C9A86A" stop-opacity="0"/></radialGradient></defs><rect width="256" height="256" fill="#EFE3C8"/><circle cx="60" cy="80" r="70" fill="url(#ts)"/><circle cx="200" cy="190" r="60" fill="url(#ts)"/><rect width="256" height="256" filter="url(#tn)"/></svg>`;
// тесьма-разделитель (горизонтальный тайл 120×20)
let dv = ''; for (const [ph, col] of [[0, '#2B2118'], [Math.PI, '#B8321F']]) { let d = ''; for (let i = 0; i <= 120; i++) { const y = 10 + Math.sin(i / 120 * 6 * Math.PI * 2 / 2 + ph) * 5; d += (i ? 'L' : 'M') + i + ' ' + y.toFixed(1); } dv += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.2"/>`; }
const divider = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 20" width="120" height="20">${dv}</svg>`;
// искра (для счётчика ресурса): полная и пустая
const spark = (on) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50"><path d="M20 3C31 17 34 28 28 38C25 45 15 45 12 38C6 28 9 17 20 3Z" fill="${on ? '#E0A13A' : '#EFE3C8'}" stroke="#2B2118" stroke-width="3" stroke-linejoin="round"/>${on ? '<path d="M20 20C25 28 25 34 20 39C15 34 15 28 20 20Z" fill="#F2D37A"/>' : ''}</svg>`;
// заставка меню: сцена Эльтара 1080×1920 (вертикаль), без текста
function menuBg() {
  const a = new Art('menu', '0 0 300 533');
  a.defs.push(`<linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E3445"/><stop offset=".55" stop-color="#7E5A6E"/><stop offset="1" stop-color="#E9B27A"/></linearGradient>`);
  a.add(`<rect width="300" height="533" fill="url(#msky)"/>`);
  for (let i = 0; i < 40; i++) a.dot(Math.random() * 300, Math.random() * 260, 0.6 + Math.random() * 1.2, '#F7F1E3', 0.8);
  a.glow(220, 120, 60, '#F7F1E3', 0.3); a.circ(220, 120, 22, '#EFE8D2', { w: 2.4 });
  a.shape([[-10, 400], [40, 330], [80, 360], [130, 300], [170, 350], [220, 310], [260, 350], [310, 320], [310, 400]], '#4A4F6A', { sharp: true, w: 2.4 });
  for (const [x, y] of [[130, 300], [220, 310]]) a.shape([[x - 14, y + 18], [x, y], [x + 14, y + 18], [x + 5, y + 13], [x - 4, y + 19]], C.white, { sharp: true, w: 2 });
  a.shape([[-10, 420], [80, 400], [170, 412], [310, 396], [310, 540], [-10, 540]], '#6A5A5A', { w: 2.6 });
  a.shape([[-10, 450], [100, 440], [200, 454], [310, 444], [310, 470], [180, 482], [80, 470], [-10, 478]], '#8FB0B4', { w: 2.4 });
  for (let i = 0; i < 6; i++) { const x = 20 + i * 48, y = 458; a.line([[x, y], [x + 8, y - 3], [x + 16, y]], C.white, 2); }
  // деревня с огоньками
  for (const [x, s] of [[40, 1], [84, 0.8], [250, 0.9]]) { a.shape([[x - 16 * s, 420], [x + 16 * s, 420], [x + 16 * s, 400], [x - 16 * s, 400]], '#55402A', { sharp: true, w: 2 }); a.shape([[x - 20 * s, 402], [x, 384 - 4 * s], [x + 20 * s, 402]], '#B8321F', { sharp: true, w: 2 }); a.glow(x, 410, 12, '#F2D37A', 0.9); a.add(`<rect x="${x - 3}" y="406" width="6" height="7" fill="#F2D37A" stroke="#2B2118" stroke-width="1"/>`); }
  // костёр и искры
  a.glow(160, 470, 70, '#E0A13A', 0.5);
  a.line([[148, 500], [172, 488]], C.brown, 5); a.line([[148, 488], [172, 500]], C.brown, 5); flame(a, 160, 494, 44);
  for (const [x, col, hat] of [[118, C.red, 'kokoshnik'], [204, C.grn, 'cap']]) figure(a, { x, y: 506, s: 0.34, robe: col, hat, hatCol: col === C.red ? C.red : C.och, face: 'sing', pose: 'front' });
  for (let i = 0; i < 18; i++) a.dot(140 + Math.random() * 40, 360 + Math.random() * 100, 1 + Math.random() * 1.4, i % 2 ? '#F2D37A' : '#E0A13A');
  return a.svg();
}

const files = { 'cost.svg': cost, 'atk.svg': atk, 'hp.svg': hp, 'dur.svg': dur, 'card-back.svg': back(), 'table.svg': table, 'divider.svg': divider, 'spark-on.svg': spark(1), 'spark-off.svg': spark(0), 'menu-bg.svg': menuBg() };
for (const f of Object.keys(FAC)) { files[`frame-${f}.svg`] = frame(f, false); files[`frame-${f}-gold.svg`] = frame(f, true); }
for (const [n, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, n), s);
console.log('ui', Object.keys(files).length);
