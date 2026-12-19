const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

test('desktop embeds the shared sound module and lazily serves only local ambience clips', () => {
  const main = read('src/main.rs');
  assert.match(main, /include_str!\("\.\.\/\.\.\/web\/public\/sound\.js"\)/);
  for (const kind of ['rain', 'fire', 'forest']) {
    assert.match(main, new RegExp(`include_bytes!\\("\\.\\.\\/\\.\\.\\/web\\/public\\/${kind}\\.ogg"\\)`));
  }
  assert.match(main, /"audio:rain"\s*\|\s*"audio:fire"\s*\|\s*"audio:forest"/);
  assert.doesNotMatch(main, /@RAIN@|@FIRE@|@FOREST_AUDIO@/);
});

test('audio panel exposes the agreed track order and bilingual names', () => {
  const html = read('ui/index.html');
  const values = [...html.matchAll(/<option value="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(values, ['off', 'piano', 'dawn', 'letter', 'rain', 'fire', 'forest']);
  const locale = read('ui/locale.js');
  for (const [english, spanish] of [
    ['Off', 'Apagado'],
    ['Moonlight', 'Luz de luna'],
    ['First light', 'Primer sol'],
    ['Autumn letter', 'Carta de otoño'],
    ['Light rain', 'Lluvia fina'],
    ['Embers', 'Brasas'],
    ['Forest at dusk', 'Bosque al anochecer'],
  ]) {
    assert.match(html, new RegExp(`>${english}<`));
    assert.ok(locale.includes(`"${english}": "${spanish}"`));
  }
});

test('desktop wires master volume, track selection and native chime independently', () => {
  const app = read('ui/app.js');
  assert.match(app, /createSound\(\{[\s\S]*getVolume:[\s\S]*isMuted:[\s\S]*getTrack:[\s\S]*loadClip:[\s\S]*onError:/);
  assert.match(app, /\$\('volume'\)\.oninput[\s\S]*sound\.enable\(\)/);
  assert.match(app, /\$\('track'\)\.onchange[\s\S]*sound\.play\(\)/);
  assert.match(app, /function playChime\(\)[\s\S]*\$\('chime'\)/);
  assert.match(app, /if\(m\.alarm\)playChime\(\)/);
});

test('desktop is visibly branded Quiet Lantern 0.4.0 while keeping Ember', () => {
  const html = read('ui/index.html');
  const main = read('src/main.rs');
  assert.match(html, /<title>Quiet Lantern<\/title>/);
  assert.match(html, /Quiet Lantern/);
  assert.match(html, /Ember, a little flame in a lantern/);
  assert.match(main, /Quiet Lantern 0\.4\.0/);
});

test('the music label follows language selection and track keys do not reset the clock', () => {
  assert.ok(read('ui/locale.js').includes('label span'));
  assert.ok(read('ui/app.js').includes("e.target.tagName==='SELECT'"));
});
