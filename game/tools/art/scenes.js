// Сцены для каждой карты: id → (art) => рисует.
'use strict';
const K = require('./kit');
const { C, bg, river, firTree, birch, flake, reeds, shadow, sparkle, flame, figure, beast, bird, serpent, serpentHead, spirit, golem, rnd, j } = K;

const S = {};
const smallFolk = (a, x, y, s, robe, hat, hatCol, extra = {}) => figure(a, { x, y, s, robe, hat, hatCol, face: 'plain', ...extra });

// ═════════ ПРИРЕЧЬЕ ═════════
S.pr_rybak = a => { bg(a, 'river', { river: true }); figure(a, { x: 150, y: 206, s: 0.95, robe: C.grn, trim: C.och, hat: 'cap', hatCol: C.red, beard: C.brown, item: 'trident', itemL: 'none' });
  a.shape([[60, 190], [90, 182], [100, 190], [90, 196]], '#B7C7C6', { w: 2.2 }); a.dot(94, 188, 1.6); };
S.pr_buyan = a => { bg(a, 'snow'); beast(a, { x: 150, y: 196, s: 1.15, kind: 'dog', dir: 1 }); for (const x of [222, 240]) a.line([[x, 120], [x + 10, 112]], C.ink, 2); };
S.pr_grebec = a => { bg(a, 'river', { river: true, hz: 140 });
  a.shape([[40, 172], [260, 172], [236, 196], [64, 196]], C.och, { w: 3 }); a.line([[50, 180], [250, 180]], C.red, 4);
  figure(a, { x: 150, y: 176, s: 0.8, robe: C.red, trim: C.och, hat: 'kerchief', hatCol: C.grn, item: 'oar', pose: 'front' }); };
S.pr_veda = a => { bg(a, 'field');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.grn, trim: C.red, hat: 'kerchief', hatCol: C.red, long: true, hair: C.grey, item: 'ladle', itemL: 'none' });
  for (const [x, y] of [[60, 186], [78, 194], [238, 190]]) { a.line([[x, y + 12], [x, y]], C.grn2, 2); a.circ(x, y - 3, 5, C.white, { w: 1.6 }); a.dot(x, y - 3, 2, C.och); } };
S.pr_ratibor = a => { bg(a, 'snow');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.red, trim: C.och, hat: 'cap', hatCol: C.grn, pose: 'bow', item: 'none', itemL: 'bow', cape: C.grn2 }); };
S.pr_plotogony = a => { bg(a, 'river', { river: true, hz: 138, bare: true });
  for (let i = 0; i < 6; i++) a.shape([[40 + i * 37, 170], [74 + i * 37, 170], [74 + i * 37, 194], [40 + i * 37, 194]], i % 2 ? C.och : C.och2, { sharp: true, w: 2.4 });
  figure(a, { x: 100, y: 176, s: 0.7, robe: C.grn, hat: 'cap', hatCol: C.red, item: 'oar' });
  figure(a, { x: 196, y: 176, s: 0.7, robe: C.red, hat: 'kerchief', hatCol: C.och, face: 'sing', pose: 'front' }); };
S.pr_fonarshik = a => { bg(a, 'night', { sun: false });
  a.shape([[214, 210], [226, 60], [256, 60], [268, 210]], C.white, { w: 2.6 }); for (const y of [100, 140, 180]) a.line([[220, y], [262, y]], C.red, 7);
  a.glow(241, 50, 50, C.fire2, 0.7); a.shape([[222, 60], [260, 60], [252, 36], [230, 36]], C.och, { w: 2.4 });
  figure(a, { x: 120, y: 206, s: 0.95, robe: C.blue, trim: C.och, hat: 'fur', hatCol: C.brown, beard: C.grey, item: 'lantern', pose: 'raise' }); };
S.pr_druzhinnik = a => { bg(a, 'field');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.red, trim: C.och, hat: 'helm', beard: C.och2, item: 'spear', shield: C.grn, shieldMark: 'hand', hL: [-30, -84] }); };
S.pr_melnik = a => { bg(a, 'river', { river: true });
  const cx = 228, cy = 116; a.shape([[196, 160], [260, 160], [256, 86], [200, 86]], C.brown, { sharp: true, w: 2.6 }); a.shape([[190, 88], [228, 56], [266, 88]], C.red, { sharp: true, w: 2.6 });
  a.circ(206, 150, 26, null, { w: 3 }); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; a.line([[206, 150], [206 + Math.cos(an) * 26, 150 + Math.sin(an) * 26]], C.ink, 2); }
  figure(a, { x: 110, y: 206, s: 0.92, robe: C.white, trim: C.och, hat: 'cap', hatCol: C.white, beard: C.white, beardLong: true, item: 'staff' }); };
S.pr_shodka = a => { bg(a, 'field', { bare: true });
  a.shape([[118, 200], [182, 200], [182, 160], [118, 160]], C.brown, { sharp: true, w: 2.6 }); for (const y of [170, 180, 190]) a.line([[118, y], [182, y]], C.ink, 1.6);
  a.line([[122, 160], [122, 100]], C.brown, 5); a.line([[178, 160], [178, 100]], C.brown, 5); a.shape([[110, 104], [150, 80], [190, 104]], C.red, { sharp: true, w: 2.6 }); a.shape([[142, 130], [158, 130], [156, 146], [144, 146]], C.och, { w: 2 }); a.line([[150, 104], [150, 130]], C.ink, 1.6);
  figure(a, { x: 68, y: 206, s: 0.72, robe: C.grn, hat: 'kerchief', hatCol: C.red, item: 'none', face: 'sing' });
  figure(a, { x: 236, y: 206, s: 0.72, robe: C.red, hat: 'cap', hatCol: C.grn, beard: C.brown, item: 'staff' }); };
S.pr_pesnya = a => { bg(a, 'dawn', { river: true });
  figure(a, { x: 140, y: 206, s: 0.95, robe: C.white, trim: C.red, hat: 'kokoshnik', hatCol: C.red, hair: C.och2, hair2: true, face: 'sing', pose: 'up2', long: true });
  for (const [x, y] of [[214, 70], [240, 100], [62, 80], [228, 140]]) { a.line([[x, y], [x + 7, y - 4], [x + 14, y]], C.ink, 2.4); a.dot(x + 7, y + 1, 1.6, C.red); }
  for (const [x, y] of [[76, 118], [250, 60]]) { a.line([[x, y], [x, y - 18]], C.ink, 2); a.circ(x - 4, y, 4.4, C.ink, { w: 1 }); } };
S.pr_ugli = a => { bg(a, 'snow', { sun: false });
  a.glow(150, 120, 90, C.fire, 0.6);
  a.shape([[78, 150], [110, 118], [150, 132], [190, 118], [222, 150], [196, 182], [104, 182]], C.skin, { w: 3 });
  a.line([[150, 134], [150, 176]], C.ink, 2);
  for (let i = 0; i < 7; i++) a.circ(112 + i * 13, 128 + (i % 3) * 5 - (i === 3 ? 8 : 0), 9, i % 2 ? C.red : C.fire, { w: 2 });
  for (let i = 0; i < 6; i++) sparkle(a, 120 + rnd() * 60, 50 + rnd() * 50, 4 + rnd() * 3); };
S.pr_kolokol = a => { bg(a, 'field');
  a.line([[96, 206], [104, 70]], C.brown, 7); a.line([[204, 206], [196, 70]], C.brown, 7); a.line([[84, 72], [216, 72]], C.brown, 8); a.shape([[80, 72], [150, 40], [220, 72]], C.red, { sharp: true, w: 2.6 });
  a.shape([[138, 76], [162, 76], [170, 110], [186, 140], [114, 140], [130, 110]], C.och, { w: 3 }); a.hatch([[154, 80], [162, 76], [170, 110], [186, 140], [160, 140]]); a.circ(150, 146, 7, C.grey2, { w: 2 });
  for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) a.line([[150 + sg * (50 + k * 14), 92], [150 + sg * (58 + k * 14), 112], [150 + sg * (50 + k * 14), 132]], C.ink, 2.2); };
S.pr_ladya = a => { bg(a, 'river', { hz: 130 }); river(a, 150);
  a.shape([[40, 150], [262, 150], [232, 184], [70, 184]], C.red, { w: 3 }); for (let i = 0; i < 7; i++) a.circ(78 + i * 24, 166, 5, C.och, { w: 1.6 });
  a.shape([[262, 150], [270, 110], [286, 96], [292, 108], [278, 116], [272, 150]], C.och, { w: 2.6 }); a.dot(282, 104, 2);
  a.shape([[40, 150], [30, 120], [16, 112], [22, 102], [38, 110], [50, 150]], C.och, { w: 2.6 });
  a.line([[150, 150], [150, 40]], C.brown, 5); a.shape([[154, 46], [220, 60], [214, 130], [154, 120]], C.white, { w: 2.6 }); a.shape([[170, 74], [198, 80], [194, 108], [170, 102]], C.red, { w: 2 }); };
S.pr_horovod = a => { bg(a, 'night', { bare: true, sun: false });
  a.glow(150, 150, 90, C.fire, 0.6); a.line([[130, 186], [170, 166]], C.brown, 6); a.line([[130, 166], [170, 186]], C.brown, 6); flame(a, 150, 176, 70);
  const cols = [C.red, C.grn, C.white, C.och, C.blue];
  for (let i = 0; i < 5; i++) { const x = [56, 96, 204, 244, 150][i], y = [200, 172, 172, 200, 150][i], s = [0.55, 0.42, 0.42, 0.55, 0.32][i]; if (i === 4) continue; figure(a, { x, y, s, robe: cols[i], hat: i % 2 ? 'kerchief' : 'cap', hatCol: cols[(i + 2) % 5], pose: 'both', face: 'sing' }); } };
S.pr_medved = a => { bg(a, 'snow'); beast(a, { x: 146, y: 198, s: 1.15, kind: 'bear', dir: -1 }); for (let i = 0; i < 3; i++) a.line([[60 + i * 8, 100], [48 + i * 8, 84]], C.ink, 2.4); };
S.pr_vodyanoy = a => { bg(a, 'river', { hz: 120, sun: false });
  a.shape([[-10, 132], [310, 132], [310, 230], [-10, 230]], '#7FA2A8', { w: 2.4 });
  figure(a, { x: 150, y: 250, s: 1.15, robe: '#5E8C85', trim: C.och, hat: 'reeds', beard: '#7DA07A', beardLong: true, skin: '#B9CFC0', item: 'trident', pose: 'raise', face: 'grim' });
  a.shape([[-10, 186], [60, 178], [120, 190], [200, 178], [310, 188], [310, 230], [-10, 230]], '#7FA2A8', { w: 2.4 });
  for (let i = 0; i < 7; i++) { const x = 20 + i * 44, y = 190 + j(4); a.line([[x, y], [x + 10, y - 4], [x + 20, y]], C.white, 2.2); }
  for (const x of [30, 270]) { a.shape([[x - 10, 140], [x + 10, 140], [x + 6, 150], [x - 6, 150]], C.grn, { w: 1.6 }); a.circ(x, 138, 5, C.white, { w: 1.4 }); } };
S.pr_polovodye = a => { bg(a, 'river', { hz: 150 });
  for (const x of [40, 80, 230]) birch(a, x, 150, 0.8);
  a.shape([[-10, 210], [-10, 150], [40, 110], [96, 90], [150, 88], [196, 104], [176, 120], [150, 112], [140, 134], [190, 150], [250, 140], [310, 150], [310, 230], [-10, 230]], '#7FA8AE', { w: 3 });
  a.hatch([[-10, 210], [-10, 160], [140, 160], [310, 170], [310, 230], [-10, 230]], { op: 0.35 });
  for (let i = 0; i < 6; i++) a.line([[30 + i * 40, 128 + i * 6], [44 + i * 40, 122 + i * 6], [58 + i * 40, 128 + i * 6]], C.white, 3);
  a.shape([[150, 88], [196, 104], [180, 100], [162, 98]], C.white, { w: 2 }); };
S.pr_opolchenec = a => { bg(a, 'field');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.och, trim: C.red, hat: 'cap', hatCol: C.brown, item: 'trident', beard: C.brown }); };

// ═════════ СЕВЕРНЫЙ ПРЕДЕЛ ═════════
S.in_ineyka = a => { bg(a, 'snow');
  for (const sg of [-1, 1]) a.shape([[150 + sg * 14, 120], [150 + sg * 70, 70], [150 + sg * 84, 110], [150 + sg * 60, 140]], C.ice, { w: 2.4, op: 0.95 });
  figure(a, { x: 150, y: 200, s: 0.7, robe: C.ice, trim: C.blue, hat: 'icecrown', skin: '#F0F2F2', hair: C.white, hair2: true, long: true, pose: 'raise', item: 'snowball' }); };
S.in_varg = a => { bg(a, 'snow'); beast(a, { x: 150, y: 198, s: 1.1, kind: 'varg', dir: 1 }); for (let i = 0; i < 3; i++) a.line([[250 + i * 4, 104 - i * 10], [270 + i * 6, 96 - i * 12]], C.white, 2.4); };
S.in_strazh = a => { bg(a, 'snow');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.ice2, trim: C.blue, hat: 'helm', beard: C.white, skin: '#D8E2E6', item: 'spear', shield: C.blue, shieldMark: 'flake', hL: [-30, -84], face: 'grim' });
  for (let i = 0; i < 4; i++) a.shape([[118 + i * 20, 58], [124 + i * 20, 58], [121 + i * 20, 70]], C.ice, { sharp: true, w: 1.4 }); };
S.in_garpiya = a => { bg(a, 'snow'); bird(a, { x: 150, y: 110, s: 1.15, kind: 'harpy' }); for (let i = 0; i < 4; i++) a.line([[30 + i * 70, 180], [60 + i * 70, 170], [70 + i * 70, 186]], C.white, 2.2); };
S.in_shchit = a => { bg(a, 'snow', { sun: false }); a.glow(150, 110, 100, C.ice, 0.8);
  a.shape([[96, 46], [204, 46], [200, 124], [150, 190], [100, 124]], C.ice, { w: 3.4 }); a.shape([[110, 58], [190, 58], [186, 120], [150, 174], [114, 120]], C.ice2, { w: 1.6 });
  flake(a, 150, 104, 30); a.hatch([[150, 50], [204, 46], [200, 124], [150, 190]], { op: 0.25 }); };
S.in_vyuga = a => { bg(a, 'snow', { sun: false, bare: true });
  for (const x of [60, 200]) { a.shape([[x - 30, 190], [x + 30, 190], [x + 30, 160], [x - 30, 160]], C.brown, { sharp: true, w: 2.4 }); a.shape([[x - 38, 162], [x, 132], [x + 38, 162]], C.white, { sharp: true, w: 2.4 }); a.shape([[x - 8, 168], [x + 8, 168], [x + 8, 180], [x - 8, 180]], C.och, { w: 1.6 }); }
  for (let k = 0; k < 5; k++) { const y = 40 + k * 26; a.line([[10, y + 10], [80, y - 6], [150, y + 6], [220, y - 4], [260, y + 8], [270, y - 6], [256, y - 12]], k % 2 ? C.white : C.ice2, 4); }
  for (let i = 0; i < 10; i++) flake(a, rnd() * 300, rnd() * 200, 2 + rnd() * 4); };
S.in_oskolok = a => { bg(a, 'night', { sun: false }); a.glow(150, 110, 80, '#9FD0F0', 0.7);
  a.shape([[150, 30], [192, 96], [166, 196], [120, 150], [116, 80]], C.ice, { sharp: true, w: 3.4 }); a.line([[150, 30], [150, 110], [166, 196]], C.ice2, 2, { sharp: true }); a.line([[116, 80], [150, 110], [192, 96]], C.ice2, 2, { sharp: true });
  a.line([[142, 92], [158, 92], [150, 104], [158, 120], [140, 120]], C.red, 3.4, { sharp: true }); a.glow(150, 106, 22, C.red, 0.5); };
S.in_kuznec = a => { bg(a, 'snow', { bare: true });
  a.shape([[200, 200], [256, 200], [250, 180], [262, 172], [196, 172], [206, 180]], C.ice2, { w: 2.6 });
  figure(a, { x: 130, y: 206, s: 0.95, robe: C.blue, trim: C.ice, hat: 'fur', hatCol: C.white, beard: C.white, skin: '#E2E6E4', item: 'hammer', pose: 'raise' });
  for (let i = 0; i < 6; i++) flake(a, 214 + rnd() * 40, 140 + rnd() * 26, 3); };
S.in_velikan = a => { bg(a, 'snow', { mountains: true }); golem(a, { x: 150, y: 206, s: 1.05, col: C.ice, col2: C.ice2, eye: '#6FB7E6', crack: true, beard: true, crown: true }); };
S.in_shaman = a => { bg(a, 'snow');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.white, trim: C.blue, hat: 'antlers', hatCol: C.ice2, sleeve: C.ice2, item: 'none', itemL: 'drum', pose: 'both', face: 'grim', skin: '#E0E4E0' });
  for (let i = 0; i < 4; i++) a.line([[40 + i * 10, 60 + i * 20], [70 + i * 10, 50 + i * 20], [90 + i * 10, 62 + i * 20]], C.ice2, 2.6); };
S.in_golem = a => { bg(a, 'snow'); golem(a, { x: 150, y: 206, s: 1.0, col: C.ice, col2: C.ice2, eye: '#6FB7E6', crack: true }); };
S.in_ilvir = a => { bg(a, 'night', { sun: false }); a.glow(160, 100, 120, '#9FD0F0', 0.4);
  serpent(a, { pts: [[20, 210], [60, 170], [40, 120], [90, 90], [150, 120], [200, 160], [250, 120], [230, 70]], col: C.ice2, col2: C.white, w: 30, spikes: true, spikeCol: C.ice, head: [214, 56, 1, 1.3], eye: '#7FD0FF', horns: true, whisk: true });
  for (let i = 0; i < 12; i++) flake(a, rnd() * 300, rnd() * 200, 2 + rnd() * 3); };
S.in_korona = a => { bg(a, 'night', { sun: false }); a.glow(150, 110, 90, '#9FD0F0', 0.6);
  a.shape([[70, 170], [230, 170], [214, 196], [86, 196]], C.red, { w: 2.6 });
  a.shape([[90, 160], [84, 80], [110, 118], [124, 50], [150, 106], [176, 50], [190, 118], [216, 80], [210, 160]], C.ice, { sharp: true, w: 3.2 });
  a.line([[92, 146], [208, 146]], C.blue, 4); for (const x of [112, 150, 188]) a.circ(x, 146, 5, '#7FD0FF', { w: 1.6 }); };
S.in_resnicy = a => { bg(a, 'snow', { sun: false });
  a.shape([[50, 110], [100, 70], [150, 60], [200, 70], [250, 110], [200, 150], [150, 160], [100, 150]], C.white, { w: 3.4 });
  a.circ(150, 110, 34, C.blue, { w: 2.6 }); a.circ(150, 110, 15, C.ink, { w: 2 }); a.dot(158, 102, 5, C.white);
  for (let i = 0; i < 11; i++) { const t = i / 10, x = 54 + t * 192, y = 110 - Math.sin(t * Math.PI) * 50; a.line([[x, y], [x + (t - 0.5) * 20, y - 18]], C.ink, 2.4); a.dot(x + (t - 0.5) * 20, y - 20, 2.6, C.ice); }
  for (let i = 0; i < 8; i++) flake(a, rnd() * 300, 170 + rnd() * 40, 3); };
S.in_zov = a => { bg(a, 'night', { mountains: true, sunAt: [150, 50] });
  for (const [x, s, d] of [[66, 0.58, 1], [234, 0.58, -1]]) beast(a, { x, y: 196, s, kind: 'varg', dir: d });
  for (const x of [118, 182]) a.line([[x, 70], [x + (x < 150 ? 10 : -10), 60]], C.white, 2); };
S.in_polynya = a => { bg(a, 'snow', { hz: 90 });
  a.shape([[60, 150], [110, 116], [200, 112], [250, 146], [200, 190], [100, 192]], '#2A3A48', { w: 3.4 });
  for (let k = 0; k < 3; k++) a.circ(156, 152, 18 + k * 14, null, { w: 1.6, stroke: C.ice2, sy: 0.45 });
  for (const [x, y] of [[66, 140], [246, 140], [150, 112]]) a.line([[x, y], [x + 14, y - 16]], C.ink, 1.8, { sharp: true }); };
S.in_dozorny = a => { bg(a, 'snow', { mountains: true });
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.blue, trim: C.ice, hat: 'fur', hatCol: C.white, pose: 'bow', item: 'none', itemL: 'bow', cape: C.white, skin: '#E6E4DC' });
  a.glow(160, 112, 14, '#9FD0F0', 0.8); };

// ═════════ КУЗНИ ИСКРЫ ═════════
S.ku_iskorka = a => { bg(a, 'forge'); spirit(a, { x: 150, y: 190, s: 1.4, kind: 'wisp', cols: [C.red, C.fire, C.fire2], glowCol: C.fire });
  for (let i = 0; i < 8; i++) sparkle(a, 60 + rnd() * 180, 40 + rnd() * 100, 4 + rnd() * 4); };
S.ku_podmasterye = a => { bg(a, 'forge');
  bellows(a, 210, 170);
  figure(a, { x: 120, y: 206, s: 0.85, robe: C.och, trim: C.red, hat: 'hair', hair: C.red2, item: 'none', pose: 'front', sleeve: C.white }); };
S.ku_lisa = a => { bg(a, 'forge'); beast(a, { x: 150, y: 196, s: 1.15, kind: 'fox', dir: 1 }); for (let i = 0; i < 5; i++) flame(a, 50 + i * 12, 200, 16 + rnd() * 10); };
S.ku_molotoboec = a => { bg(a, 'forge'); anvil(a, 220, 206, 0.8);
  figure(a, { x: 120, y: 206, s: 0.98, robe: C.brown, trim: C.och, hat: 'hair', hair: C.dark, beard: C.dark, item: 'hammer', pose: 'raise', sleeve: C.skin, wide: 1.15 });
  for (let i = 0; i < 6; i++) sparkle(a, 214 + rnd() * 40, 150 + rnd() * 30, 3 + rnd() * 3); };
S.ku_mehi = a => { bg(a, 'forge'); bellows(a, 196, 170);
  figure(a, { x: 104, y: 206, s: 0.9, robe: C.red, trim: C.och, hat: 'cap', hatCol: C.brown, item: 'none', pose: 'front', face: 'sing' });
  a.glow(256, 170, 40, C.fire, 0.8); flame(a, 256, 186, 40); };
S.ku_golem = a => { bg(a, 'forge'); golem(a, { x: 150, y: 206, s: 1.0, col: C.grey2, col2: C.dark, core: C.fire, eye: C.fire2, crack: true }); };
S.ku_vyplesk = a => { bg(a, 'forge');
  a.shape([[60, 70], [130, 60], [136, 110], [70, 120]], C.grey2, { w: 3 }); a.line([[50, 90], [62, 80]], C.brown, 6);
  a.glow(170, 130, 80, C.fire, 0.6);
  a.shape([[130, 76], [170, 90], [200, 130], [210, 180], [190, 196], [176, 150], [150, 110]], C.fire, { w: 2.6 });
  for (let i = 0; i < 8; i++) a.circ(180 + rnd() * 70, 120 + rnd() * 80, 4 + rnd() * 5, i % 2 ? C.fire2 : C.red, { w: 1.6 }); };
S.ku_dozhd = a => { bg(a, 'forge', { hz: 160 });
  for (let i = 0; i < 9; i++) { const x = 20 + i * 32 + j(6), y = 30 + rnd() * 90; a.line([[x + 20, y - 34], [x, y]], C.fire, 3, { op: 0.8 }); a.circ(x, y, 6, C.red, { w: 1.8 }); a.dot(x - 1, y - 1, 2.4, C.fire2); }
  for (const x of [70, 220]) { a.shape([[x - 26, 200], [x + 26, 200], [x + 26, 176], [x - 26, 176]], C.brown, { sharp: true, w: 2.4 }); a.shape([[x - 32, 178], [x, 154], [x + 32, 178]], C.red2, { sharp: true, w: 2.4 }); } };
S.ku_pereplavka = a => { bg(a, 'forge'); a.glow(150, 140, 90, C.fire, 0.6);
  a.shape([[96, 130], [204, 130], [190, 200], [110, 200]], C.grey2, { w: 3.4 }); a.shape([[100, 132], [200, 132], [196, 146], [104, 146]], C.fire, { w: 2 });
  a.line([[120, 128], [140, 70]], C.grey, 5); a.shape([[136, 70], [150, 50], [160, 72]], C.grey, { w: 2, sharp: true }); a.shape([[160, 126], [176, 90], [190, 94], [178, 128]], C.och, { w: 2.4 }); a.circ(172, 100, 7, null, { w: 2 });
  for (let i = 0; i < 4; i++) a.line([[116 + i * 22, 148], [118 + i * 22, 160]], C.fire2, 3); };
S.ku_nakovalnya = a => { bg(a, 'forge'); anvil(a, 150, 206, 1.4);
  a.line([[196, 100], [166, 136]], C.brown, 6); a.shape([[180, 80], [222, 100], [214, 116], [172, 96]], C.grey2, { sharp: true, w: 2.6 });
  for (let i = 0; i < 6; i++) sparkle(a, 120 + rnd() * 60, 90 + rnd() * 30, 3 + rnd() * 3); };
S.ku_zharovnya = a => { bg(a, 'night', { sun: false }); a.glow(150, 110, 100, C.fire, 0.6);
  for (const [x1, x2] of [[110, 140], [190, 160], [150, 150]]) a.line([[x1, 206], [x2, 130]], C.dark, 5);
  a.shape([[96, 110], [204, 110], [190, 140], [110, 140]], C.grey2, { w: 3 }); for (let i = 0; i < 6; i++) a.circ(112 + i * 15, 108 - (i % 2) * 4, 8, i % 2 ? C.red : C.fire, { w: 1.8 });
  flame(a, 150, 104, 60); for (let i = 0; i < 6; i++) sparkle(a, 120 + rnd() * 60, 20 + rnd() * 30, 3); };
S.ku_master = a => { bg(a, 'forge');
  for (let i = 0; i < 4; i++) { const x = 216 + i * 14; a.line([[x, 200], [x + 6, 110]], C.ice, 5); a.line([[x, 200], [x + 6, 110]], C.ink, 1); a.line([[x - 6, 186], [x + 8, 186]], C.och, 4); }
  figure(a, { x: 120, y: 206, s: 0.95, robe: C.dark, trim: C.red, hat: 'hair', hair: C.grey, beard: C.grey, item: 'sword', pose: 'raise', sleeve: C.red }); };
S.ku_zlata = a => { bg(a, 'forge');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.red, trim: C.och, hat: 'kokoshnik', hatCol: C.och, hair: C.och2, hair2: true, long: true, pose: 'both', item: 'none', face: 'plain' });
  for (const sg of [-1, 1]) { a.glow(150 + sg * 30, 104, 22, C.fire, 0.8); flame(a, 150 + sg * 30, 104, 24); } };
S.ku_salamandra = a => { bg(a, 'forge'); for (let i = 0; i < 7; i++) flame(a, 20 + i * 44, 206, 18 + rnd() * 14); beast(a, { x: 170, y: 190, s: 1.15, kind: 'salamander', dir: 1 }); };
S.ku_dyhanie = a => { bg(a, 'forge'); bellows(a, 110, 150, 1.3); a.glow(230, 160, 60, C.fire, 0.8);
  a.shape([[196, 190], [262, 190], [256, 170], [202, 170]], C.grey2, { w: 2.6 }); flame(a, 230, 172, 70);
  for (let k = 0; k < 3; k++) a.line([[160, 140 + k * 10], [190, 146 + k * 8]], C.white, 2.4); };
S.ku_strazh = a => { bg(a, 'forge');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.grey2, trim: C.fire, hat: 'helm', item: 'spear', shield: C.red, hL: [-30, -84], face: 'grim', sleeve: C.dark });
  a.glow(150, 60, 30, C.fire, 0.7); flame(a, 150, 52, 26); };
S.ku_zharptica = a => { bg(a, 'night', { sun: false }); bird(a, { x: 150, y: 90, s: 1.05, kind: 'firebird' }); };

// ═════════ НАВЬ ═════════
S.nv_ogonek = a => { bg(a, 'swamp', { sun: false }); spirit(a, { x: 150, y: 176, s: 1.3, kind: 'wisp' }); for (const x of [60, 240]) a.glow(x, 150, 14, C.bog, 0.7); };
S.nv_voron = a => { bg(a, 'dusk'); bird(a, { x: 150, y: 110, s: 1.1, kind: 'raven' });
  a.shape([[110, 186], [190, 186], [196, 206], [104, 206]], C.white, { w: 2.2 }); for (let i = 0; i < 3; i++) a.line([[116, 192 + i * 5], [184, 192 + i * 5]], C.ink, 1.2); };
S.nv_kikimora = a => { bg(a, 'swamp', { sun: false });
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.bog2, trim: C.brown, hat: 'kerchief', hatCol: C.brown, skin: '#B7C29A', long: true, item: 'spindle', face: 'grim', hair: C.dark });
  a.shape([[150, 118], [162, 112], [150, 108]], '#B7C29A', { w: 1.8 }); for (let i = 0; i < 4; i++) a.line([[160 + i * 12, 60], [174 + i * 14, 40]], C.white, 1, { op: 0.6 }); };
S.nv_upyr = a => { bg(a, 'night');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.dark, trim: C.red2, hat: 'hair', hair: C.dark, skin: '#D8D8C8', cape: C.red2, face: 'fang', eyes: C.red, pose: 'both', item: 'none', cheeks: false }); };
S.nv_mogilshchik = a => { bg(a, 'dusk');
  a.shape([[180, 206], [214, 150], [276, 152], [300, 206]], '#5A4A3E', { w: 2.6 }); a.line([[236, 150], [236, 110]], C.grey2, 5); a.line([[222, 122], [250, 122]], C.grey2, 5);
  figure(a, { x: 110, y: 206, s: 0.92, robe: C.brown2, trim: C.grey, hat: 'hood', hatCol: C.dark, item: 'shepherd', face: 'grim', skin: '#D0C8B0' }); };
S.nv_ratnik = a => { bg(a, 'night', { sun: false });
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.bone, trim: C.grey2, hat: 'helm', skin: C.bone, item: 'sword', shield: C.grey2, hL: [-30, -84], face: 'none', sleeve: C.bone, boot: C.bone });
  a.dot(144, 90, 4, C.bog); a.dot(156, 90, 4, C.bog); a.glow(150, 90, 18, C.bog, 0.7);
  for (let i = 0; i < 4; i++) a.line([[134, 120 + i * 8], [166, 120 + i * 8]], C.ink, 2.4); };
S.nv_shepot = a => { bg(a, 'night', { sun: false });
  spirit(a, { x: 150, y: 220, s: 1.1, kind: 'shade', col: C.pur2 });
  for (let k = 0; k < 3; k++) a.line([[196 + k * 16, 90 - k * 6], [210 + k * 18, 80 - k * 6], [204 + k * 18, 104 - k * 4], [222 + k * 20, 96 - k * 6]], C.bog, 2.4); };
S.nv_zhatva = a => { bg(a, 'night', { sunAt: [80, 60] });
  a.line([[130, 200], [170, 96]], C.brown, 7); a.shape([[166, 100], [190, 66], [236, 66], [262, 96], [244, 88], [218, 80], [194, 86], [178, 106]], C.grey, { w: 3 });
  for (let i = 0; i < 8; i++) { const x = 20 + i * 36; a.line([[x, 210], [x + 4, 170]], C.och2, 2.4); a.shape([[x, 172], [x + 4, 152], [x + 8, 172]], C.och, { w: 1.6 }); } };
S.nv_kurgan = a => { bg(a, 'dusk');
  a.shape([[20, 206], [80, 140], [150, 120], [220, 140], [280, 206]], '#6F7A58', { w: 3 }); a.hatch([[150, 124], [220, 140], [280, 206], [150, 206]]);
  a.line([[150, 126], [146, 60]], C.grey, 6); a.line([[130, 80], [166, 82]], C.och, 6);
  for (const [x, y] of [[200, 60], [100, 76]]) { a.shape([[x - 16, y], [x, y - 6], [x + 16, y], [x, y + 6]], C.dark, { w: 2 }); } };
S.nv_lihomanka = a => { bg(a, 'swamp', { sun: false });
  spirit(a, { x: 150, y: 214, s: 1.15, kind: 'wraith', col: '#C8CDB4', eyes: C.red, glowCol: C.bog });
  for (let i = 0; i < 5; i++) a.line([[40 + i * 50, 200], [50 + i * 50, 170], [40 + i * 50, 150]], C.bog, 2.4, { op: 0.8 }); };
S.nv_vedma = a => { bg(a, 'swamp');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.pur, trim: C.bog, hat: 'hood', hatCol: C.pur2, hair: C.grey, skin: '#D6CFB8', long: true, item: 'staff', orb: C.bog, face: 'grim' });
  a.glow(178, 58, 22, C.bog, 0.8); };
S.nv_volkolak = a => { bg(a, 'night'); beast(a, { x: 150, y: 198, s: 1.1, kind: 'volkolak', dir: -1 }); };
S.nv_zov = a => { bg(a, 'night', { river: true, sun: false });
  for (const [x, s] of [[70, 0.6], [150, 0.75], [230, 0.6]]) spirit(a, { x, y: 196, s, kind: 'shade', col: C.pur2 }); };
S.nv_leshiy = a => { bg(a, 'swamp');
  a.shape([[110, 206], [120, 120], [100, 60], [130, 80], [150, 40], [170, 80], [200, 60], [180, 120], [190, 206]], C.brown, { w: 3 });
  a.hatch([[150, 60], [170, 80], [200, 60], [180, 120], [190, 206], [150, 206]]);
  for (const [x, y, d] of [[110, 66, -1], [196, 64, 1], [150, 44, 0]]) a.circ(x + d * 12, y - 10, 18, '#7E9655', { w: 2.2 });
  a.dot(138, 110, 5, C.fire2); a.dot(162, 110, 5, C.fire2); a.glow(150, 110, 28, C.fire2, 0.5); a.line([[136, 140], [150, 146], [164, 140]], C.ink, 3); };
S.nv_yad = a => { bg(a, 'swamp', { sun: false });
  serpent(a, { pts: [[60, 196], [120, 180], [180, 196], [220, 176], [190, 150], [140, 150], [130, 120]], col: C.dark, col2: C.och, w: 16, head: [140, 100, 1, 1] , eye: C.fire2 });
  a.shape([[190, 112], [198, 130], [190, 138], [182, 130]], C.bog, { w: 1.8 }); a.glow(190, 128, 16, C.bog, 0.7); };
S.nv_morok = a => { bg(a, 'dusk');
  for (const x of [96, 204]) { a.add('<g opacity="0.35">'); spirit(a, { x, y: 206, s: 0.8, kind: 'shade', col: C.pur }); a.add('</g>'); }
  spirit(a, { x: 150, y: 206, s: 0.95, kind: 'shade', col: C.pur, eyes: C.white }); };
S.nv_tma = a => { const sky = { night: 1 }; bg(a, 'night', { sun: false });
  a.add(`<rect width="300" height="220" fill="${C.pur2}" opacity="0.5"/>`);
  spirit(a, { x: 150, y: 230, s: 1.6, kind: 'wraith', col: '#1F1A26', eyes: C.bog });
  for (let i = 0; i < 6; i++) a.line([[20 + i * 50, 220], [30 + i * 50, 160], [10 + i * 50, 120]], '#1F1A26', 6); };
S.nv_ten = a => { bg(a, 'night', { sun: false }); spirit(a, { x: 150, y: 210, s: 1.0, kind: 'shade', col: C.pur2 }); };

// ═════════ НЕЙТРАЛЬНЫЕ ═════════
S.ne_strannik = a => { bg(a, 'field');
  a.line([[0, 196], [100, 170], [200, 160], [300, 150]], C.och2, 3); figure(a, { x: 150, y: 206, s: 0.95, robe: C.brown, trim: C.och, hat: 'hood', hatCol: C.grey2, beard: C.grey, item: 'staff', cape: C.grey }); };
S.ne_naemnik = a => { bg(a, 'field', { mountains: true });
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.blue2, trim: C.red, hat: 'helm', beard: C.dark, item: 'sword', shield: C.och, hL: [-30, -84] }); };
S.ne_korobeynik = a => { bg(a, 'field');
  a.shape([[188, 112], [236, 112], [236, 160], [188, 160]], C.och, { sharp: true, w: 2.6 }); for (const c of [C.red, C.grn, C.blue]) a.line([[194, 118 + [C.red, C.grn, C.blue].indexOf(c) * 10], [232, 120 + [C.red, C.grn, C.blue].indexOf(c) * 10]], c, 4);
  figure(a, { x: 140, y: 206, s: 0.95, robe: C.grn, trim: C.red, hat: 'cap', hatCol: C.red, beard: C.och2, item: 'none', pose: 'front', face: 'sing' }); };
S.ne_strelok = a => { bg(a, 'field');
  a.shape([[60, 206], [70, 80], [130, 80], [140, 206]], C.brown, { sharp: true, w: 2.6 }); a.shape([[54, 84], [100, 40], [146, 84]], C.red, { sharp: true, w: 2.6 });
  figure(a, { x: 200, y: 206, s: 0.92, robe: C.grn, trim: C.och, hat: 'cap', hatCol: C.brown, pose: 'bow', item: 'none', itemL: 'bow' }); };
S.ne_vepr = a => { bg(a, 'field', { trees: true }); beast(a, { x: 146, y: 198, s: 1.15, kind: 'boar', dir: 1 }); };
S.ne_tur = a => { bg(a, 'field'); beast(a, { x: 140, y: 200, s: 1.05, kind: 'tur', dir: 1 }); };
S.ne_yarema = a => { bg(a, 'night');
  a.glow(80, 180, 60, C.fire, 0.6); flame(a, 80, 200, 40);
  figure(a, { x: 180, y: 206, s: 0.95, robe: C.white, trim: C.red, hat: 'hair', hair: C.white, beard: C.white, beardLong: true, item: 'none', itemL: 'book', pose: 'front', hL: [-14, -78] }); };
S.ne_volhv = a => { bg(a, 'dawn');
  figure(a, { x: 150, y: 206, s: 0.95, robe: C.white, trim: C.grn, hat: 'hair', hair: C.white, beard: C.white, beardLong: true, long: true, item: 'staff', orb: C.grn, pose: 'raise' });
  a.glow(194, 56, 30, C.fire2, 0.7); };
S.ne_stranica = a => { bg(a, 'field', { sun: false });
  a.shape([[40, 110], [150, 124], [260, 110], [260, 196], [150, 206], [40, 196]], C.white, { sharp: true, w: 3 }); a.line([[150, 124], [150, 206]], C.ink, 2.4);
  for (let i = 0; i < 4; i++) a.line([[60, 134 + i * 14], [130, 140 + i * 14]], C.ink, 1.6, { op: 0.5 });
  a.line([[180, 150], [250, 50]], C.ink, 3); a.shape([[220, 92], [262, 30], [270, 46], [236, 100]], C.white, { w: 2.2 }); a.glow(176, 156, 14, C.fire2, 0.8); };
S.ne_otvar = a => { bg(a, 'field', { sun: false });
  a.shape([[100, 120], [200, 120], [214, 170], [190, 204], [110, 204], [86, 170]], C.brown, { w: 3.2 }); a.line([[94, 140], [206, 140]], C.och, 5);
  a.shape([[96, 114], [204, 114], [204, 124], [96, 124]], '#7FAE7A', { w: 2 });
  for (let k = 0; k < 3; k++) a.line([[120 + k * 30, 104], [128 + k * 30, 80], [118 + k * 30, 60], [126 + k * 30, 40]], C.white, 3, { op: 0.8 });
  for (const x of [60, 240]) { a.line([[x, 206], [x + 4, 170]], C.grn2, 2); a.circ(x + 4, 166, 6, C.white, { w: 1.4 }); a.dot(x + 4, 166, 2.2, C.och); } };
S.ne_vityaz = a => { bg(a, 'field');
  a.shape([[40, 206], [44, 140], [64, 140], [68, 206]], C.grey, { sharp: true, w: 2.4 });
  figure(a, { x: 170, y: 206, s: 0.98, robe: C.red, trim: C.och, hat: 'helm', beard: C.och2, item: 'spear', shield: C.och, shieldMark: 'cross', hL: [-30, -84], cape: C.blue2 }); };
S.ne_trehglavy = a => { bg(a, 'dusk', { sun: false });
  serpent(a, { pts: [[60, 210], [110, 180], [180, 186], [240, 210]], col: '#5E8C55', col2: C.och, w: 40,
    heads: [[66, 70, 1, 1], [130, 44, 1, 1.15], [210, 76, -1, 1]], eye: C.fire2, horns: true, hornCol: C.bone });
  for (const [x, y] of [[80, 84], [140, 60], [200, 90]]) a.tube([[150, 180], [x + (150 - x) * 0.3, 130], [x, y]], '#5E8C55', 20); };
S.ne_ugolek = a => { bg(a, 'night', { sun: false }); a.glow(150, 130, 80, C.fire, 0.8);
  a.shape([[110, 150], [140, 120], [180, 126], [196, 156], [170, 176], [126, 174]], C.red, { w: 3 }); a.shape([[130, 146], [150, 132], [176, 140], [168, 160], [140, 162]], C.fire, { w: 2 }); a.dot(156, 148, 6, C.fire2);
  for (let i = 0; i < 5; i++) sparkle(a, 120 + rnd() * 60, 50 + rnd() * 50, 3 + rnd() * 2); };

// ═════════ ЛЕТОПИСЦЫ (портреты) ═════════
S.hero_lyubava = a => { bg(a, 'dawn', { river: true, hz: 205 });
  figure(a, { x: 150, y: 330, s: 1.6, robe: C.white, trim: C.red, hat: 'kokoshnik', hatCol: C.red, hair: C.och2, hair2: true, face: 'sing', long: true, item: 'coals', hR: [26, -84] }); };
S.hero_koroleva = a => { bg(a, 'night', { mountains: true, sun: false, hz: 205 }); a.glow(150, 60, 110, '#9FD0F0', 0.4);
  figure(a, { x: 150, y: 330, s: 1.6, robe: C.ice2, trim: C.white, hat: 'icecrown', hair: C.white, hair2: true, skin: '#E8EEF0', long: true, cape: C.blue2, item: 'staff', orb: '#9FD0F0', face: 'plain', cheeks: false }); };
S.hero_gorn = a => { bg(a, 'forge', { hz: 205 });
  figure(a, { x: 150, y: 330, s: 1.6, robe: C.brown, trim: C.och, hat: 'hair', hair: C.grey, beard: C.grey, beardLong: true, item: 'hammer', pose: 'raise', sleeve: C.skin, wide: 1.2 }); };
S.hero_morena = a => { bg(a, 'night', { sun: false, hz: 205 });
  figure(a, { x: 150, y: 330, s: 1.6, robe: C.pur2, trim: C.bog, hat: 'hood', hatCol: C.pur, hair: C.dark, hair2: true, skin: '#DDD6C6', long: true, item: 'sickle', face: 'plain', cheeks: false, eyes: C.bog }); };

// вспомогательное
function anvil(a, x, y, s) {
  a.shape([[x - 30 * s, y], [x + 30 * s, y], [x + 18 * s, y - 20 * s], [x - 18 * s, y - 20 * s]], C.dark, { sharp: true, w: 2.6 });
  a.shape([[x - 12 * s, y - 20 * s], [x + 12 * s, y - 20 * s], [x + 10 * s, y - 34 * s], [x - 10 * s, y - 34 * s]], C.grey2, { sharp: true, w: 2.6 });
  a.shape([[x - 50 * s, y - 34 * s], [x + 40 * s, y - 34 * s], [x + 44 * s, y - 48 * s], [x - 30 * s, y - 50 * s]], C.grey2, { w: 2.8 });
  a.line([[x - 30 * s, y - 46 * s], [x + 40 * s, y - 45 * s]], C.grey, 2);
}
function bellows(a, x, y, s = 1) {
  a.shape([[x - 40 * s, y - 20 * s], [x + 20 * s, y - 30 * s], [x + 40 * s, y], [x + 20 * s, y + 30 * s], [x - 40 * s, y + 20 * s]], C.brown, { w: 2.8 });
  for (let i = 0; i < 3; i++) a.line([[x - 24 * s + i * 16 * s, y - 22 * s], [x - 24 * s + i * 16 * s, y + 22 * s]], C.ink, 1.6);
  a.shape([[x + 40 * s, y - 4 * s], [x + 64 * s, y - 2 * s], [x + 64 * s, y + 4 * s], [x + 40 * s, y + 6 * s]], C.grey2, { w: 2 });
  a.line([[x - 40 * s, y - 14 * s], [x - 62 * s, y - 30 * s]], C.brown, 5);
}

module.exports = S;
