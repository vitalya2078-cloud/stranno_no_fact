// Рендер арта: node game/tools/art/render.js [id…]  → game/web/art/<id>.svg (+ превью PNG в /tmp/eltar-art)
'use strict';
const fs = require('fs'), path = require('path');
const { Art } = require('./kit');
const SCENES = require('./scenes');
const OUT = path.join(__dirname, '..', '..', 'web', 'art');
fs.mkdirSync(OUT, { recursive: true });
const want = process.argv.slice(2);
const ids = want.length ? want : Object.keys(SCENES);
let big = [];
for (const id of ids) {
  const fn = SCENES[id]; if (!fn) { console.error('нет сцены', id); continue; }
  const a = new Art(id, id.startsWith('hero_') ? '0 0 300 300' : null); fn(a);
  const svg = a.svg();
  fs.writeFileSync(path.join(OUT, id + '.svg'), svg);
  if (svg.length > 15500) big.push(id + ':' + Math.round(svg.length / 1024) + 'K');
}
console.log('готово', ids.length, big.length ? 'крупные: ' + big.join(' ') : '');
