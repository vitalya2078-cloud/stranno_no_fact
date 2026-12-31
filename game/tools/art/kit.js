// Набор для рисования арта карт «Летописи троп»: гравюра-лубок, чернила + 5 красок.
// Всё рисуется кодом, без нейросетей. Каждый SVG — 300×220, без текста.
'use strict';
const C = {
  paper: '#EFE3C8', paper2: '#E4D3AE', ink: '#2B2118', red: '#B8321F', red2: '#8E2416', grn: '#3E7666', grn2: '#2C5A4D',
  och: '#C9962E', och2: '#A87A1E', skin: '#EBC9A1', blue: '#4F7391', blue2: '#35566F', ice: '#DCE6EC', ice2: '#A9C3D4',
  pur: '#4A3B57', pur2: '#33283D', bog: '#8FA36A', bog2: '#5F7343', fire: '#E0A13A', fire2: '#F2D37A', brown: '#7A5A3A',
  brown2: '#55402A', white: '#F7F1E3', grey: '#8C8579', grey2: '#5E5850', bone: '#E9DFC4', dark: '#3A3230', night: '#2E3445',
};

let _seed = 1;
const seed = s => { _seed = 0; for (const ch of s) _seed = (_seed * 31 + ch.charCodeAt(0)) % 2147483647; _seed = _seed || 7; };
const rnd = () => { _seed = (_seed * 16807) % 2147483647; return _seed / 2147483647; };
const j = a => (rnd() - 0.5) * 2 * a;
const f = n => Math.round(n).toString();

// сглаженный путь через точки (Catmull-Rom → кубические Безье)
function smooth(pts, closed = true, t = 0.5) {
  const n = pts.length; if (n < 2) return '';
  const P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}
const poly = (pts, closed = true) => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (closed ? 'Z' : '');
const jit = (pts, a = 1) => pts.map(p => [p[0] + j(a), p[1] + j(a)]);

class Art {
  constructor(id, vb) { this.vb = vb || '0 0 300 220'; this.id = id; this.defs = []; this.body = []; seed(id); this.h = id + '-h'; this.h2 = id + '-x'; }
  add(s) { this.body.push(s); return this; }
  // фигура с контуром
  shape(pts, fill, o = {}) {
    const d = o.raw ? pts : (o.sharp ? poly(jit(pts, o.j ?? 0.6), o.closed !== false) : smooth(jit(pts, o.j ?? 0.6), o.closed !== false));
    const w = o.w ?? 3;
    return this.add(`<path d="${d}" fill="${fill || 'none'}" stroke="${o.stroke || C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${o.op ? ` opacity="${o.op}"` : ''}/>`);
  }
  line(pts, col = C.ink, w = 3, o = {}) {
    const d = o.sharp ? poly(jit(pts, o.j ?? 0.5), false) : smooth(jit(pts, o.j ?? 0.5), false);
    return this.add(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o.op ? ` opacity="${o.op}"` : ''}/>`);
  }
  // толстая «трубка» с контуром (руки, хвосты, шеи)
  tube(pts, col, w, o = {}) {
    const d = smooth(jit(pts, o.j ?? 0.4), false);
    this.add(`<path d="${d}" fill="none" stroke="${o.stroke || C.ink}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/>`);
    return this.add(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  circ(x, y, r, fill, o = {}) {
    const n = Math.max(8, Math.round(r / 2.2)); const p = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([x + Math.cos(a) * r * (o.sx || 1), y + Math.sin(a) * r * (o.sy || 1)]); }
    return this.shape(p, fill, { j: o.j ?? Math.min(0.8, r / 14), w: o.w, stroke: o.stroke, op: o.op });
  }
  dot(x, y, r, col = C.ink, op) { return this.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"${op ? ` opacity="${op}"` : ''}/>`); }
  // штриховка-тень: область с узором линий
  hatch(pts, o = {}) {
    const d = o.raw ? pts : smooth(pts, true);
    return this.add(`<path d="${d}" fill="url(#${o.cross ? this.h2 : this.h})" opacity="${o.op ?? 0.55}"/>`);
  }
  glow(x, y, r, col = C.fire2, op = 0.5) {
    const gid = this.id + '-g' + this.defs.length;
    this.defs.push(`<radialGradient id="${gid}"><stop offset="0" stop-color="${col}" stop-opacity="${op}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
    return this.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${gid})"/>`);
  }
  svg() {
    const pat = `<pattern id="${this.h}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V5" stroke="${C.ink}" stroke-width="1.1"/></pattern>` +
      `<pattern id="${this.h2}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V5M0 0H5" stroke="${C.ink}" stroke-width="1"/></pattern>`;
    const [vx, vy, vw, vh] = this.vb.split(' ');
    const clip = `<clipPath id="${this.id}-c"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}"/></clipPath>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${this.vb}"><defs>${pat}${clip}${this.defs.join('')}</defs><g clip-path="url(#${this.id}-c)">${this.body.join('')}</g></svg>`;
  }
}

// ───────────── ФОНЫ ─────────────
const SKIES = {
  river: ['#F3E7C9', '#E2CF9F'], dawn: ['#F6DDB0', '#EDBE82'], snow: ['#E4ECEE', '#BFD0DA'], forge: ['#F0C98A', '#C9672E'],
  swamp: ['#CFCFAE', '#8E9A73'], night: ['#59617A', '#2E3445'], field: ['#F3E7C9', '#E8D6A4'], dusk: ['#D9B48F', '#7E5A6E'],
};
function bg(a, kind, o = {}) {
  const [s1, s2] = SKIES[kind] || SKIES.field;
  const gid = a.id + '-sky';
  a.defs.push(`<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>`);
  a.add(`<rect y="-100" width="300" height="420" fill="url(#${gid})"/>`);
  const hz = o.hz ?? 150;
  // светило
  if (o.sun !== false && kind !== 'forge') {
    const [sx, sy] = o.sunAt || [228 + j(20), 46 + j(8)];
    if (kind === 'night' || kind === 'swamp' || kind === 'dusk') { a.glow(sx, sy, 34, '#F7F1E3', 0.35); a.circ(sx, sy, 15, '#EFE8D2', { w: 2.4 }); a.circ(sx + 6, sy - 3, 12, s1, { w: 0, stroke: 'none' }); }
    else if (kind === 'snow') { a.circ(sx, sy, 16, '#F7F4EA', { w: 2.4 }); }
    else { a.glow(sx, sy, 36, C.fire2, 0.45); a.circ(sx, sy, 15, kind === 'forge' ? C.fire2 : C.och, { w: 2.4 });
      for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; a.line([[sx + Math.cos(an) * 20, sy + Math.sin(an) * 20], [sx + Math.cos(an) * 26, sy + Math.sin(an) * 26]], C.ink, 2); } }
  }
  // дальний план
  if (kind === 'snow' || o.mountains) {
    const col = kind === 'snow' ? '#C3D3DD' : '#B9A98A';
    a.shape([[-10, hz], [30, hz - 50], [55, hz - 30], [95, hz - 78], [130, hz - 40], [160, hz - 58], [200, hz - 22], [240, hz - 70], [275, hz - 35], [310, hz - 50], [310, hz]], col, { sharp: true, w: 2.4 });
    // снеговые шапки
    for (const [x, y] of [[95, hz - 78], [240, hz - 70], [30, hz - 50]]) a.shape([[x - 13, y + 18], [x, y], [x + 13, y + 18], [x + 5, y + 14], [x - 3, y + 19]], C.white, { sharp: true, w: 2 });
  } else if (kind === 'forge') {
    a.shape([[-10, hz], [60, hz - 60], [100, hz - 64], [150, hz - 8], [310, hz]], '#8E4A2A', { sharp: true, w: 2.4 });
    a.glow(80, hz - 64, 30, C.fire, 0.6);
  } else if (kind === 'swamp' || kind === 'night' || kind === 'dusk') {
    const col = kind === 'night' ? '#3E465C' : (kind === 'dusk' ? '#6A4E5E' : '#6F7A58');
    for (let x = -10; x < 310; x += 26 + j(6)) firTree(a, x, hz + 4, 34 + j(10), col, 1.8);
  } else {
    a.shape([[-10, hz], [-10, hz - 20], [40, hz - 34], [110, hz - 18], [170, hz - 30], [240, hz - 16], [310, hz - 28], [310, hz]], '#B7B48A', { w: 2.4 });
    if (!o.bare) for (let x = 10; x < 300; x += 40 + j(14)) if (Math.abs(x - 150) > 50 || o.trees) birch(a, x, hz - 20 + j(4), 0.5);
  }
  // земля
  const ground = { river: '#C9C19A', snow: '#EEF2F2', forge: '#6B4A36', swamp: '#7D8A5E', night: '#4A4F5E', field: '#CDBB86', dawn: '#C9B48A', dusk: '#6A5A5A' }[kind] || '#CDBB86';
  a.add(`<rect y="${hz + 6}" width="300" height="300" fill="${ground}"/>`);
  a.shape([[-10, hz], [80, hz - 3], [170, hz + 2], [310, hz - 2], [312, 330], [-12, 330]], ground, { w: 2.6, sharp: true, j: 0 });
  for (let i = 0; i < 9; i++) { const y = hz + 10 + i * 8 + j(2), x = 10 + rnd() * 240; a.line([[x, y], [x + 22 + rnd() * 30, y + j(1)]], kind === 'snow' ? C.ice2 : C.ink, 1.3, { op: 0.6 }); }
  if (o.river) river(a, hz + 18);
  if (kind === 'snow' && !o.bare) for (let i = 0; i < 14; i++) flake(a, rnd() * 300, rnd() * (hz - 10), 2 + rnd() * 3);
  if (kind === 'forge') for (let i = 0; i < 10; i++) a.dot(rnd() * 300, rnd() * hz, 1.4 + rnd() * 1.6, i % 2 ? C.fire2 : C.fire);
  if (kind === 'swamp') for (let x = 6; x < 300; x += 30 + j(8)) reeds(a, x, 212 + j(4));
}
function river(a, y) {
  a.shape([[-10, y], [80, y - 6], [160, y + 2], [310, y - 4], [310, y + 30], [200, y + 34], [90, y + 26], [-10, y + 32]], '#8FB0B4', { w: 2.4 });
  for (let i = 0; i < 6; i++) { const x = 20 + i * 46 + j(8), yy = y + 10 + j(6); a.line([[x, yy], [x + 8, yy - 3], [x + 16, yy], [x + 24, yy - 3]], C.white, 2); }
}
function firTree(a, x, y, h, col, w = 2) {
  a.shape([[x, y - h], [x + h * 0.28, y - h * 0.5], [x + h * 0.18, y - h * 0.5], [x + h * 0.36, y], [x - h * 0.36, y], [x - h * 0.18, y - h * 0.5], [x - h * 0.28, y - h * 0.5]], col, { sharp: true, w });
}
function birch(a, x, y, s) {
  a.shape([[x - 3 * s, y], [x - 2 * s, y - 60 * s], [x + 2 * s, y - 60 * s], [x + 3 * s, y]], C.white, { w: 2 });
  a.circ(x, y - 64 * s, 18 * s, '#9DAF6E', { w: 2, sy: 1.25 });
}
function flake(a, x, y, r) { for (let i = 0; i < 3; i++) { const an = i * Math.PI / 3; a.line([[x - Math.cos(an) * r, y - Math.sin(an) * r], [x + Math.cos(an) * r, y + Math.sin(an) * r]], C.white, 1.6); } }
function reeds(a, x, y) { a.line([[x, y], [x + j(3), y - 30]], C.bog2, 2); a.line([[x + 5, y], [x + 8, y - 22]], C.bog2, 2); a.shape([[x - 2, y - 30], [x + 2, y - 42], [x + 4, y - 30]], C.brown, { w: 1.6 }); }
function shadow(a, x, y, rx) { a.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.16)}" fill="${C.ink}" opacity="0.22"/>`); }
function sparkle(a, x, y, r, col = C.fire2) { a.shape([[x, y - r], [x + r * 0.25, y - r * 0.25], [x + r, y], [x + r * 0.25, y + r * 0.25], [x, y + r], [x - r * 0.25, y + r * 0.25], [x - r, y], [x - r * 0.25, y - r * 0.25]], col, { sharp: true, w: 1.6, j: 0.2 }); }
function flame(a, x, y, h, cols = [C.red, C.fire, C.fire2]) {
  const s = h / 40;
  a.shape([[x, y - 40 * s], [x + 10 * s, y - 22 * s], [x + 15 * s, y - 8 * s], [x + 10 * s, y], [x - 10 * s, y], [x - 15 * s, y - 8 * s], [x - 9 * s, y - 20 * s]], cols[0], { w: 2.4 });
  a.shape([[x + 1, y - 27 * s], [x + 8 * s, y - 12 * s], [x + 6 * s, y - 2 * s], [x - 6 * s, y - 2 * s], [x - 8 * s, y - 10 * s]], cols[1], { w: 1.8 });
  a.shape([[x, y - 14 * s], [x + 4 * s, y - 6 * s], [x, y - 2 * s], [x - 4 * s, y - 6 * s]], cols[2], { w: 1.4 });
}

// ───────────── ЛЮДИ ─────────────
// o: x, y (стопы), s, robe, trim, hat, hatCol, item, itemL, beard, hair, skin, pose, cape, face, shield
function figure(a, o) {
  const s = o.s || 1, X = v => o.x + v * s, Y = v => o.y + v * s, P = (x, y) => [X(x), Y(y)];
  const robe = o.robe || C.red, trim = o.trim || C.och, skin = o.skin || C.skin, hair = o.hair || C.brown;
  const wide = o.wide || 1;
  let hR = P(36, -62), hL = P(-36, -62);
  if (o.pose === 'raise') hR = P(40, -132);
  if (o.pose === 'both') { hR = P(30, -96); hL = P(-30, -96); }
  if (o.pose === 'front') { hR = P(22, -80); hL = P(-22, -80); }
  if (o.pose === 'bow') { hL = P(-40, -92); hR = P(4, -94); }
  if (o.pose === 'up2') { hR = P(40, -134); hL = P(-40, -134); }
  if (o.hR) hR = P(...o.hR); if (o.hL) hL = P(...o.hL);
  shadow(a, o.x, o.y + 2, 44 * s * wide);
  if (o.cape) { a.shape([P(-24, -104), P(24, -104), P(48, -28), P(0, -22), P(-48, -28)], o.cape, { w: 3 }); a.hatch([P(10, -100), P(24, -104), P(48, -28), P(20, -26)]); }
  if (o.itemBack) item(a, o.itemBack, hR, hL, s, o);
  // ноги
  const boot = o.boot || C.brown2;
  a.shape([P(-15, -38), P(-4, -38), P(-4, -2), P(-18, 0), P(-17, -6)], boot, { sharp: true, w: 2.6 });
  a.shape([P(4, -38), P(15, -38), P(17, -6), P(18, 0), P(4, -2)], boot, { sharp: true, w: 2.6 });
  // тело
  const hem = o.long ? -8 : -34;
  a.shape([P(-22 * wide, -104), P(22 * wide, -104), P(29 * wide, -72), P(38 * wide, hem), P(0, hem + 3), P(-38 * wide, hem), P(-29 * wide, -72)], robe, { w: 3 });
  a.hatch([P(8 * wide, -100), P(22 * wide, -104), P(29 * wide, -72), P(38 * wide, hem), P(16 * wide, hem + 2)]);
  // кайма и пояс
  a.line([P(-37 * wide, hem - 6), P(0, hem - 3), P(37 * wide, hem - 6)], trim, 6, { j: 0.3 });
  for (let i = -3; i <= 3; i++) a.dot(X(i * 10 * wide), Y(hem - 5 + Math.abs(i) * 0.6), 1.6 * s, C.ink);
  a.line([P(-29 * wide, -72), P(29 * wide, -72)], o.belt || trim, 5 * s, { j: 0.3 });
  a.line([P(0, -104), P(0, -74)], trim, 3.5 * s, { j: 0.3 });
  // руки
  const sh = o.sleeve || robe;
  a.tube([P(-21 * wide, -98), [(X(-21 * wide) + hL[0]) / 2 - 6 * s, (Y(-98) + hL[1]) / 2], hL], sh, 10 * s);
  a.tube([P(21 * wide, -98), [(X(21 * wide) + hR[0]) / 2 + 6 * s, (Y(-98) + hR[1]) / 2], hR], sh, 10 * s);
  // голова
  if (o.hair2) a.shape([P(-17, -132), P(17, -132), P(20, -100), P(0, -96), P(-20, -100)], hair, { w: 2.6 });
  a.circ(X(0), Y(-122), 17 * s, skin, { w: 2.8 });
  if (o.beard) a.shape([P(-15, -118), P(15, -118), P(12, -100), P(0, o.beardLong ? -84 : -94), P(-12, -100)], o.beard, { w: 2.6 });
  const eye = o.eyes || C.ink;
  if (o.face !== 'none') {
    a.dot(X(-6), Y(-124), 2.1 * s, eye); a.dot(X(6), Y(-124), 2.1 * s, eye);
    if (o.face === 'sing') a.circ(X(0), Y(-113), 3.4 * s, C.red2, { w: 1.6 });
    else if (o.face === 'grim') a.line([P(-5, -114), P(5, -114)], C.ink, 2);
    else if (o.face === 'fang') { a.line([P(-5, -114), P(5, -114)], C.ink, 2); a.shape([P(-4, -114), P(-2, -109), P(0, -114)], C.white, { w: 1.2, sharp: true }); a.shape([P(1, -114), P(3, -109), P(5, -114)], C.white, { w: 1.2, sharp: true }); }
    else if (!o.beard) a.line([P(-4, -114), P(0, -113), P(4, -114)], C.red2, 2);
    if (o.cheeks !== false && !o.beard) { a.dot(X(-10), Y(-117), 2.6 * s, C.red, 0.45); a.dot(X(10), Y(-117), 2.6 * s, C.red, 0.45); }
  }
  hat(a, o.hat, X, Y, s, o.hatCol || C.grn, hair, o);
  a.circ(hL[0], hL[1], 5 * s, skin, { w: 2.2 }); a.circ(hR[0], hR[1], 5 * s, skin, { w: 2.2 });
  if (o.shield) shield(a, hL[0] + 2 * s, hL[1] - 4 * s, s, o.shield, o.shieldMark);
  if (o.item) item(a, o.item, hR, hL, s, o);
  if (o.itemL) item(a, o.itemL, hL, hR, s, o, true);
  return { hR, hL, head: P(0, -122) };
}
function hat(a, t, X, Y, s, col, hair, o) {
  const P = (x, y) => [X(x), Y(y)];
  if (!t || t === 'hair') { a.shape([P(-17, -126), P(-10, -138), P(10, -139), P(17, -126), P(8, -132), P(-6, -131)], hair, { w: 2.4 }); return; }
  if (t === 'cap') { a.shape([P(-18, -128), P(-12, -146), P(4, -156), P(22, -148), P(18, -128)], col, { w: 2.6 }); a.line([P(-19, -129), P(19, -129)], C.och, 5); a.line([P(22, -148), P(30, -162)], C.ink, 2); return; }
  if (t === 'kokoshnik') { a.shape([P(-24, -126), P(-22, -146), P(0, -162), P(22, -146), P(24, -126), P(12, -134), P(-12, -134)], col, { w: 2.6 }); for (const x of [-12, 0, 12]) a.dot(X(x), Y(-146 + Math.abs(x) * 0.3), 2.6 * s, C.white); a.line([P(-22, -130), P(22, -130)], C.och, 3); return; }
  if (t === 'kerchief') { a.shape([P(-21, -118), P(-17, -138), P(0, -144), P(17, -138), P(21, -118), P(14, -128), P(-14, -128)], col, { w: 2.6 }); for (const x of [-8, 6]) a.dot(X(x), Y(-136), 2 * s, C.white); return; }
  if (t === 'hood') { a.shape([P(-24, -100), P(-25, -130), P(0, -150), P(25, -130), P(24, -100), P(16, -110), P(16, -128), P(0, -138), P(-16, -128), P(-16, -110)], col, { w: 2.6 }); a.hatch([P(6, -146), P(25, -130), P(24, -100), P(16, -110), P(16, -128)]); return; }
  if (t === 'helm') { a.shape([P(-19, -124), P(-15, -142), P(0, -158), P(15, -142), P(19, -124)], C.grey, { w: 2.6 }); a.line([P(0, -126), P(0, -112)], C.ink, 3); a.line([P(-19, -125), P(19, -125)], C.och, 4); a.line([P(0, -158), P(0, -166)], C.ink, 2.4); return; }
  if (t === 'crown' || t === 'icecrown') {
    const c = t === 'crown' ? C.och : C.ice;
    a.shape([P(-18, -130), P(-20, -152), P(-10, -140), P(-5, -160), P(0, -142), P(5, -160), P(10, -140), P(20, -152), P(18, -130)], c, { sharp: true, w: 2.4 });
    if (t === 'icecrown') for (const x of [-5, 5, 0]) a.line([P(x, -134), P(x, -128)], C.blue, 2); else a.dot(X(0), Y(-136), 2.6 * s, C.red); return;
  }
  if (t === 'fur') { a.shape([P(-20, -124), P(-18, -144), P(0, -150), P(18, -144), P(20, -124)], col, { w: 2.6 }); a.shape([P(-22, -122), P(-21, -132), P(21, -132), P(22, -122)], C.bone, { w: 2.4 }); return; }
  if (t === 'antlers') { a.shape([P(-20, -126), P(-17, -142), P(17, -142), P(20, -126)], col, { w: 2.4 }); for (const sg of [-1, 1]) { a.line([P(14 * sg, -140), P(30 * sg, -162), P(40 * sg, -170)], C.bone, 4); a.line([P(26 * sg, -156), P(38 * sg, -152)], C.bone, 3.4); } return; }
  if (t === 'reeds') { for (let i = -3; i <= 3; i++) a.line([P(i * 5, -134), P(i * 8, -160 - Math.abs(i) * -2)], C.bog2, 3); a.shape([P(-18, -128), P(-16, -140), P(16, -140), P(18, -128)], C.bog, { w: 2.4 }); return; }
}
function shield(a, x, y, s, col, mark) {
  a.shape([[x - 20 * s, y - 26 * s], [x + 20 * s, y - 26 * s], [x + 18 * s, y + 4 * s], [x, y + 28 * s], [x - 18 * s, y + 4 * s]], col, { w: 3 });
  if (mark === 'flake') flake(a, x, y - 4 * s, 11 * s); else if (mark === 'hand') { for (let i = 0; i < 3; i++) a.dot(x - 8 * s + i * 8 * s, y - 2 * s + (i % 2) * 8 * s, 4 * s, C.och); }
  else { a.line([[x, y - 22 * s], [x, y + 20 * s]], C.och, 4); a.line([[x - 15 * s, y - 6 * s], [x + 15 * s, y - 6 * s]], C.och, 4); }
}
function item(a, t, h, other, s, o, left) {
  const [x, y] = h;
  const sg = left ? -1 : 1;
  switch (t) {
    case 'spear': a.line([[x - 4 * s, y + 60 * s], [x + 6 * s, y - 80 * s]], C.brown, 4); a.shape([[x + 2 * s, y - 80 * s], [x + 8 * s, y - 100 * s], [x + 12 * s, y - 80 * s]], C.grey, { sharp: true, w: 2.2 }); break;
    case 'trident': a.line([[x - 4 * s, y + 56 * s], [x + 5 * s, y - 70 * s]], C.brown, 4); a.line([[x - 6 * s, y - 70 * s], [x + 16 * s, y - 70 * s]], C.grey, 3);
      for (const dx of [-6, 5, 16]) a.line([[x + dx * s, y - 70 * s], [x + dx * s + 1, y - 88 * s]], C.grey, 3); break;
    case 'staff': a.line([[x - 2 * s, y + 66 * s], [x + 3 * s, y - 60 * s]], C.brown, 4.4); a.circ(x + 3 * s, y - 64 * s, 6 * s, o.orb || C.och, { w: 2.2 }); break;
    case 'oar': a.line([[x - 30 * s, y + 50 * s], [x + 18 * s, y - 50 * s]], C.brown, 4); a.shape([[x - 30 * s, y + 50 * s], [x - 42 * s, y + 78 * s], [x - 30 * s, y + 84 * s], [x - 22 * s, y + 56 * s]], C.och, { w: 2.4 }); break;
    case 'hammer': a.line([[x, y + 8 * s], [x + 10 * s, y - 40 * s]], C.brown, 4.4); a.shape([[x - 4 * s, y - 52 * s], [x + 26 * s, y - 46 * s], [x + 24 * s, y - 32 * s], [x - 6 * s, y - 38 * s]], C.grey2, { sharp: true, w: 2.4 }); break;
    case 'sword': a.line([[x, y], [x + 14 * s, y - 64 * s]], C.ice, 5); a.line([[x, y], [x + 14 * s, y - 64 * s]], C.ink, 1.2); a.line([[x - 8 * s, y - 4 * s], [x + 9 * s, y + 2 * s]], C.och, 4); break;
    case 'bow': a.line([[x, y - 46 * s], [x - 14 * s, y], [x, y + 46 * s]], C.brown, 4); a.line([[x, y - 46 * s], [other[0], other[1]], [x, y + 46 * s]], C.red, 1.4, { sharp: true }); a.line([[x - 14 * s, y], [other[0] + 8 * s, other[1]]], C.ink, 2); break;
    case 'lantern': a.line([[x, y], [x, y + 12 * s]], C.ink, 2); a.glow(x, y + 24 * s, 26 * s, C.fire2, 0.6); a.shape([[x - 8 * s, y + 12 * s], [x + 8 * s, y + 12 * s], [x + 9 * s, y + 34 * s], [x - 9 * s, y + 34 * s]], C.fire2, { sharp: true, w: 2.4 }); a.line([[x, y + 14 * s], [x, y + 32 * s]], C.ink, 1.4); break;
    case 'torch': a.line([[x, y + 20 * s], [x + 4 * s, y - 20 * s]], C.brown, 4); a.glow(x + 4 * s, y - 34 * s, 24 * s, C.fire2, 0.5); flame(a, x + 4 * s, y - 18 * s, 26 * s); break;
    case 'coals': a.glow(x, y - 6 * s, 26 * s, C.fire, 0.6); a.shape([[x - 16 * s, y - 6 * s], [x + 16 * s, y - 6 * s], [x + 12 * s, y + 6 * s], [x - 12 * s, y + 6 * s]], C.brown, { w: 2.4 }); for (let i = 0; i < 4; i++) a.circ(x - 9 * s + i * 6 * s, y - 9 * s - (i % 2) * 3 * s, 4 * s, i % 2 ? C.red : C.fire, { w: 1.6 }); break;
    case 'bell': a.shape([[x - 4 * s, y], [x + 4 * s, y], [x + 8 * s, y + 18 * s], [x + 14 * s, y + 26 * s], [x - 14 * s, y + 26 * s], [x - 8 * s, y + 18 * s]], C.och, { w: 2.4 }); break;
    case 'drum': a.circ(x + 8 * s * sg, y - 6 * s, 18 * s, C.bone, { w: 2.6 }); a.circ(x + 8 * s * sg, y - 6 * s, 13 * s, null, { w: 1.4 }); break;
    case 'book': a.shape([[x - 18 * s, y - 10 * s], [x, y - 6 * s], [x + 18 * s, y - 10 * s], [x + 18 * s, y + 10 * s], [x, y + 14 * s], [x - 18 * s, y + 10 * s]], C.white, { sharp: true, w: 2.4 }); a.line([[x, y - 6 * s], [x, y + 14 * s]], C.ink, 2); break;
    case 'sickle': a.line([[x, y + 10 * s], [x, y - 14 * s]], C.brown, 4); a.line([[x, y - 14 * s], [x + 22 * s, y - 34 * s], [x + 40 * s, y - 20 * s]], C.grey, 4); break;
    case 'spindle': a.line([[x - 10 * s, y + 20 * s], [x + 10 * s, y - 20 * s]], C.brown, 3); a.circ(x, y, 8 * s, C.bog, { w: 2 }); break;
    case 'snowball': a.glow(x, y - 8 * s, 22 * s, C.ice, 0.8); flake(a, x, y - 8 * s, 10 * s); break;
    case 'shepherd': a.line([[x - 2 * s, y + 60 * s], [x + 2 * s, y - 50 * s], [x + 14 * s, y - 60 * s], [x + 18 * s, y - 48 * s]], C.brown, 4); break;
    case 'blade2': for (const d of [0, 14]) { a.line([[x + d * s, y], [x + (d + 18) * s, y - 54 * s]], C.ice, 4.6); a.line([[x + d * s, y], [x + (d + 18) * s, y - 54 * s]], C.ink, 1); } break;
    case 'ladle': a.line([[x, y], [x + 26 * s, y - 20 * s]], C.brown, 3.4); a.shape([[x + 22 * s, y - 28 * s], [x + 40 * s, y - 24 * s], [x + 36 * s, y - 12 * s], [x + 24 * s, y - 14 * s]], C.grey2, { w: 2 }); a.glow(x + 31 * s, y - 22 * s, 12 * s, C.fire, 0.8); break;
  }
}

// ───────────── ЗВЕРИ ─────────────
// четвероногий, вид сбоку. o: x, y (земля), s, dir (1 вправо, -1 влево), kind
function beast(a, o) {
  const s = o.s || 1, d = o.dir || 1, P = (x, y) => [o.x + x * s * d, o.y + y * s];
  const K = {
    dog: { col: C.och, len: 46, h: 30, leg: 22, head: 15, ear: 'flop', tail: 'curl', snout: 12 },
    wolf: { col: C.grey, len: 54, h: 30, leg: 26, head: 16, ear: 'point', tail: 'bush', snout: 16 },
    varg: { col: '#9FB4C2', len: 56, h: 32, leg: 26, head: 17, ear: 'point', tail: 'bush', snout: 17, frost: true },
    volkolak: { col: C.pur, len: 60, h: 36, leg: 28, head: 19, ear: 'point', tail: 'bush', snout: 17, eyes: C.fire2 },
    fox: { col: C.red, len: 46, h: 24, leg: 20, head: 14, ear: 'point', tail: 'fox', snout: 15 },
    bear: { col: C.brown, len: 64, h: 46, leg: 24, head: 20, ear: 'round', tail: 'none', snout: 10, low: 26 },
    boar: { col: C.dark, len: 54, h: 34, leg: 18, head: 18, ear: 'point', tail: 'thin', snout: 14, tusk: true, bristle: true, low: 24 },
    tur: { col: C.brown2, len: 66, h: 44, leg: 26, head: 18, ear: 'round', tail: 'thin', snout: 10, horns: true, low: 22 },
    salamander: { col: C.red, len: 60, h: 16, leg: 12, head: 14, ear: 'none', tail: 'lizard', snout: 12, spots: true, low: 16 },
  }[o.kind];
  const L = K.len, H = K.h, G = K.leg;
  shadow(a, o.x, o.y + 2, (L + 14) * s);
  // хвост
  const tb = P(-L, -G - H * 0.6);
  if (K.tail === 'bush') a.shape([tb, P(-L - 26, -G - H * 0.4), P(-L - 34, -G - 4), P(-L - 18, -G - H * 0.2)], K.col, { w: 2.6 });
  if (K.tail === 'fox') { a.shape([tb, P(-L - 30, -G - H * 0.9), P(-L - 44, -G - H * 0.2), P(-L - 24, -G + 2), P(-L - 6, -G - H * 0.3)], K.col, { w: 2.6 }); a.shape([P(-L - 36, -G - H * 0.7), P(-L - 44, -G - H * 0.2), P(-L - 34, -G - H * 0.1)], C.white, { w: 2 }); }
  if (K.tail === 'curl') a.tube([tb, P(-L - 14, -G - H - 4), P(-L - 4, -G - H - 14)], K.col, 6 * s);
  if (K.tail === 'thin') a.line([tb, P(-L - 10, -G - H * 0.2), P(-L - 8, -G + 4)], C.ink, 2.4);
  if (K.tail === 'lizard') a.tube([tb, P(-L - 30, -G - 2), P(-L - 56, -G - 12), P(-L - 66, -G - 26)], K.col, 9 * s);
  // ноги: дальние темнее, задние с изгибом
  const legs = [[-L + 16, 0, 1], [L - 12, 0, 0], [-L + 8, 1, 1], [L - 20, 1, 0]];
  for (const [lx, near, hind] of legs) {
    const c = near ? K.col : shade(K.col);
    const pts = hind
      ? [P(lx - 9, -G - 10), P(lx + 9, -G - 10), P(lx + 4, -G * 0.45), P(lx + 7, -2), P(lx + 9, 0), P(lx - 2, 0), P(lx - 4, -G * 0.4)]
      : [P(lx - 7, -G - 8), P(lx + 7, -G - 8), P(lx + 5, -G * 0.4), P(lx + 6, 0), P(lx - 5, 0), P(lx - 5, -G * 0.4)];
    a.shape(pts, c, { w: 2.4, sharp: true });
  }
  // тело: холка выше крупа, живот подтянут
  const top = -G - H;
  a.shape([P(-L - 4, -G - H * 0.35), P(-L + 4, top + 5), P(-L * 0.2, top + 1), P(L * 0.55, top - 4), P(L + 4, -G - H * 0.45), P(L - 4, -G + 2), P(L * 0.2, -G + 1), P(-L * 0.25, -G + 6), P(-L + 6, -G + 1)], K.col, { w: 3 });
  a.hatch([P(-L + 2, -G - H * 0.35), P(L, -G - H * 0.3), P(L - 4, -G + 2), P(-L * 0.25, -G + 6), P(-L + 6, -G + 1)]);
  if (K.bristle) for (let i = -3; i <= 3; i++) a.line([P(i * 10, top - 1), P(i * 10 + 3, top - 10)], C.ink, 2);
  if (K.spots) for (let i = -2; i <= 2; i++) a.dot(o.x + i * 14 * s * d, o.y + (top + 8) * s, 3 * s, C.fire2);
  if (K.frost) for (let i = -2; i <= 2; i++) a.line([P(i * 14, top + 3), P(i * 14 + 4, top + 13)], C.white, 2);
  // голова
  const low = K.low || 0;
  const hx = L + 6, hy = top - 8 + low;
  if (!low) a.shape([P(L * 0.45, top), P(hx - 6, hy - 6), P(hx + 2, hy + 10), P(L + 2, -G - H * 0.35)], K.col, { w: 2.6 });
  if (K.ear === 'point') { a.shape([P(hx - 12, hy - 8), P(hx - 8, hy - 26), P(hx - 1, hy - 10)], K.col, { sharp: true, w: 2.4 }); a.shape([P(hx - 4, hy - 9), P(hx + 1, hy - 24), P(hx + 6, hy - 9)], shade(K.col), { sharp: true, w: 2.2 }); }
  if (K.ear === 'round') a.circ(...P(hx - 6, hy - 13), 6 * s, K.col, { w: 2.2 });
  const sn = K.snout, hh = K.head;
  a.shape([P(hx - hh, hy - 4), P(hx - hh * 0.6, hy - hh * 0.9), P(hx + 4, hy - hh * 0.8), P(hx + hh * 0.6 + sn, hy - 2), P(hx + hh * 0.6 + sn + 2, hy + 5), P(hx + 6, hy + hh * 0.7), P(hx - hh * 0.8, hy + hh * 0.6)], K.col, { w: 2.8 });
  a.dot(...P(hx + hh * 0.6 + sn, hy + 0), 3.2 * s, C.ink);
  if (K.ear === 'flop') a.shape([P(hx - 10, hy - 10), P(hx - 2, hy - 13), P(hx - 3, hy + 8), P(hx - 12, hy + 4)], shade(K.col), { w: 2.2 });
  a.dot(...P(hx + 2, hy - 5), 2.6 * s, K.eyes || C.ink);
  if (K.eyes) a.glow(...P(hx + 2, hy - 5), 9 * s, K.eyes, 0.8);
  if (K.tusk) a.shape([P(hx + sn, hy + 6), P(hx + sn + 6, hy - 8), P(hx + sn + 4, hy + 8)], C.white, { w: 1.6, sharp: true });
  if (K.horns) { a.line([P(hx - 6, hy - 12), P(hx - 18, hy - 26), P(hx - 8, hy - 38)], C.bone, 5); a.line([P(hx + 2, hy - 12), P(hx + 14, hy - 26), P(hx + 6, hy - 38)], C.bone, 5); }
  if (o.kind === 'wolf' || o.kind === 'varg' || o.kind === 'volkolak') a.line([P(hx + 6, hy + 7), P(hx + hh * 0.6 + sn - 2, hy + 4)], C.ink, 2);
}
function shade(hex) { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) * 0.72, g = ((n >> 8) & 255) * 0.72, b = (n & 255) * 0.72; return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }

// птица в полёте, вид спереди. o: x, y, s, kind (raven|harpy|firebird)
function bird(a, o) {
  const s = o.s || 1, P = (x, y) => [o.x + x * s, o.y + y * s];
  const col = { raven: C.dark, harpy: C.blue, firebird: C.red }[o.kind];
  const col2 = { raven: '#4B4240', harpy: C.ice2, firebird: C.fire }[o.kind];
  if (o.kind === 'firebird') { for (const dx of [-26, -8, 10, 28]) { a.tube([P(0, 20), P(dx * 0.6, 60), P(dx, 92)], dx % 2 ? C.fire : C.red, 6 * s); a.circ(...P(dx, 92), 7 * s, C.fire2, { w: 2 }); a.dot(...P(dx, 92), 3 * s, C.red); } a.glow(o.x, o.y, 90 * s, C.fire2, 0.5); }
  for (const sg of [-1, 1]) {
    a.shape([P(8 * sg, -10), P(50 * sg, -44), P(96 * sg, -50), P(84 * sg, -32), P(92 * sg, -20), P(74 * sg, -12), P(80 * sg, 0), P(54 * sg, 0), P(16 * sg, 16)], col, { w: 2.8 });
    for (let i = 0; i < 4; i++) a.line([P((34 + i * 14) * sg, -26 + i * 4), P((40 + i * 14) * sg, -10 + i * 2)], col2, 2);
  }
  if (o.kind !== 'firebird') a.shape([P(-12, 18), P(0, 46), P(12, 18)], col, { w: 2.4 });
  a.shape([P(-14, -10), P(14, -10), P(16, 18), P(0, 28), P(-16, 18)], col, { w: 2.8 });
  if (o.kind === 'harpy') {
    a.shape([P(-16, -34), P(16, -34), P(18, -12), P(-18, -12)], C.ice, { w: 2.4 }); // волосы
    a.circ(...P(0, -24), 13 * s, C.ice, { w: 2.4 }); a.dot(...P(-5, -25), 2 * s); a.dot(...P(5, -25), 2 * s); a.line([P(-4, -18), P(4, -18)], C.blue2, 2);
  } else {
    a.circ(...P(0, -20), 13 * s, col, { w: 2.6 });
    a.shape([P(-4, -16), P(0, -2), P(4, -16)], C.och, { w: 2, sharp: true });
    a.dot(...P(-5, -22), 2.4 * s, o.kind === 'raven' ? C.fire2 : C.white); a.dot(...P(5, -22), 2.4 * s, o.kind === 'raven' ? C.fire2 : C.white);
    if (o.kind === 'firebird') for (const dx of [-8, 0, 8]) { a.line([P(dx * 0.4, -32), P(dx, -46)], C.ink, 1.6); a.dot(...P(dx, -47), 2.6 * s, C.fire2); }
  }
}

// змей: тело-трубка по кривой. o: pts, col, col2, s, head(x,y,dir), spikes, heads
function serpent(a, o) {
  const s = o.s || 1;
  a.tube(o.pts, o.col, (o.w || 24) * s);
  a.line(o.pts.map(p => [p[0], p[1] + 5 * s]), o.col2, 4 * s, { op: 0.9 });
  if (o.spikes) for (let i = 1; i < o.pts.length - 1; i++) { const [x, y] = o.pts[i]; a.shape([[x - 6, y - 10 * s], [x, y - 24 * s], [x + 6, y - 10 * s]], o.spikeCol || C.ice, { sharp: true, w: 2 }); }
  for (const hd of (o.heads || [o.head])) serpentHead(a, hd[0], hd[1], hd[2], s * (hd[3] || 1), o);
}
function serpentHead(a, x, y, dir, s, o) {
  const P = (dx, dy) => [x + dx * s * dir, y + dy * s];
  a.shape([P(-16, -14), P(10, -16), P(34, -6), P(38, 4), P(14, 6), P(34, 12), P(30, 18), P(4, 16), P(-16, 12)], o.col, { w: 2.8 });
  a.dot(...P(8, -6), 3.4 * s, o.eye || C.fire2); a.dot(...P(8, -6), 1.4 * s, C.ink);
  if (o.eye) a.glow(...P(8, -6), 10 * s, o.eye, 0.7);
  a.shape([P(20, 6), P(24, 12), P(28, 6)], C.white, { w: 1.2, sharp: true });
  if (o.horns) a.line([P(-6, -14), P(-20, -30), P(-30, -32)], o.hornCol || C.ice, 4);
  if (o.whisk) a.line([P(34, 2), P(48, 10), P(56, 4)], C.ink, 2);
}

// дух/тень. kind: wisp|shade|sprite|wraith
function spirit(a, o) {
  const s = o.s || 1, P = (x, y) => [o.x + x * s, o.y + y * s];
  if (o.kind === 'wisp') {
    a.glow(o.x, o.y - 30 * s, 60 * s, o.glowCol || C.bog, 0.6);
    flame(a, o.x, o.y, 70 * s, o.cols || [C.bog2, C.bog, '#E6F0C0']);
    a.dot(...P(-6, -26), 3 * s); a.dot(...P(6, -26), 3 * s); a.circ(...P(0, -16), 3 * s, C.ink, { w: 1.4 });
    return;
  }
  const col = o.col || C.pur;
  if (o.kind === 'shade' || o.kind === 'wraith') {
    a.glow(o.x, o.y - 60 * s, 70 * s, o.glowCol || C.pur, 0.35);
    const hem = []; for (let i = 0; i <= 8; i++) hem.push(P(-40 + i * 10, -6 - (i % 2) * 16 + j(3)));
    a.shape([P(-24, -100), P(0, -130), P(24, -100), P(34, -50), P(44, -10), ...hem.reverse(), P(-44, -10), P(-34, -50)], col, { w: 2.8 });
    a.hatch([P(6, -124), P(24, -100), P(34, -50), P(44, -10), P(10, -10)], { op: 0.5 });
    a.shape([P(-14, -112), P(0, -124), P(14, -112), P(12, -92), P(-12, -92)], C.night, { w: 2 });
    a.dot(...P(-6, -106), 3 * s, o.eyes || C.bog); a.dot(...P(6, -106), 3 * s, o.eyes || C.bog);
    a.glow(...P(0, -106), 16 * s, o.eyes || C.bog, 0.7);
    if (o.kind === 'wraith') for (const sg of [-1, 1]) a.tube([P(24 * sg, -86), P(48 * sg, -70), P(64 * sg, -84)], col, 8 * s);
    return;
  }
}

// голем из блоков. o: x, y, s, col, col2, core, crack, beard
function golem(a, o) {
  const s = o.s || 1, P = (x, y) => [o.x + x * s, o.y + y * s];
  shadow(a, o.x, o.y + 2, 56 * s);
  const blk = (pts, c) => a.shape(pts.map(p => P(...p)), c, { sharp: true, w: 3, j: 1 });
  blk([[-30, -40], [-12, -40], [-10, 0], [-34, 0]], o.col2); blk([[12, -40], [30, -40], [34, 0], [10, 0]], o.col2);
  blk([[-40, -112], [40, -112], [46, -46], [-46, -46]], o.col);
  a.hatch([P(10, -110), P(40, -112), P(46, -46), P(16, -46)]);
  blk([[-70, -108], [-44, -110], [-40, -50], [-62, -40], [-74, -60]], o.col2); blk([[44, -110], [70, -108], [74, -60], [62, -40], [40, -50]], o.col2);
  blk([[-22, -150], [22, -150], [26, -114], [-26, -114]], o.col);
  a.dot(...P(-9, -134), 4 * s, o.eye || C.fire2); a.dot(...P(9, -134), 4 * s, o.eye || C.fire2);
  if (o.core) { a.glow(...P(0, -80), 30 * s, o.core, 0.8); a.circ(...P(0, -80), 11 * s, o.core, { w: 2.4 }); }
  if (o.crack) { a.line([P(-20, -100), P(-6, -84), P(-14, -66), P(2, -54)], C.ink, 1.8, { sharp: true }); a.line([P(20, -146), P(10, -130)], C.ink, 1.6); }
  if (o.beard) for (let i = -2; i <= 2; i++) a.shape([P(i * 8 - 4, -116), P(i * 8 + 4, -116), P(i * 8, -96 + Math.abs(i) * 4)], C.ice, { sharp: true, w: 1.8 });
  if (o.crown) hat(a, 'icecrown', v => o.x + v * s * 1.2, v => o.y + (v + 20) * s, s * 1.2, C.ice, C.ice, {});
}

module.exports = { C, Art, bg, river, firTree, birch, flake, reeds, shadow, sparkle, flame, figure, hat, shield, item, beast, bird, serpent, serpentHead, spirit, golem, shade, rnd, j };
