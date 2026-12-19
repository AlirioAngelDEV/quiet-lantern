const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const origin = 'https://quiet-lantern-zeta.vercel.app/';
const dist = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'quiet-lantern-seo-'));
test.after(()=>fs.rmSync(dist,{recursive:true,force:true}));
require('../../build')(dist);
const read = file => fs.readFileSync(path.join(dist,file),'utf8');
const html = read('index.html');
const meta = key => html.match(new RegExp('<meta (?:property|name)="'+key+'" content="([^"]+)"'))?.[1];

test('social crawlers get the same public artwork without JavaScript or room details',()=>{
  assert.equal(meta('og:url'),origin);
  assert.equal(meta('twitter:card'),'summary_large_image');
  for(const key of ['title','description','image','image:alt']){
    assert.ok(meta('og:'+key),key);
    assert.equal(meta('twitter:'+key),meta('og:'+key));
  }
  assert.match(meta('og:title'),/Pomodoro/);
  assert.equal(meta('og:image'),origin+'ember-focus.jpg');
  const photo=fs.readFileSync(path.join(dist,'ember-focus.jpg'));
  assert.equal(photo.readUInt16BE(0),0xffd8);
  assert.ok(photo.length < 300000);
  assert.equal(meta('og:image:width'),'1200');
  assert.equal(meta('og:image:height'),'630');
  assert.doesNotMatch(html.split('</head>')[0],/#room=|\?room=/);
});

test('search engines can read the home page and discover only the canonical URL',()=>{
  assert.match(html,/<title>[^<]*Pomodoro[^<]*Quiet Lantern<\/title>/);
  assert.ok(html.includes('<link rel="canonical" href="'+origin+'">'));
  assert.match(html,/<h1>.*>Metas distintas\.<.*Un mismo reloj\.<\/em><\/h1>/);
  assert.match(html,/<p [^>]+>[^<]*Pomodoro[^<]*<\/p>/);
  const app=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(app.url,origin);
  assert.equal(app.name,'Quiet Lantern');
  assert.equal(app.image,meta('og:image'));
  assert.ok(read('robots.txt').includes('Sitemap: '+origin+'sitemap.xml'));
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),[origin]);
});

test('hosting still delivers the app scripts, analytics and ambient audio',()=>{
  assert.ok(html.includes('<body data-hosted>'));
  assert.ok(html.includes('src="/analytics.js"'));
  for(const file of ['app.js','style.css','forest.ogg','ember.webp']){
    assert.deepEqual(fs.readFileSync(path.join(dist,file)),fs.readFileSync(path.join(root,'web/public',file)));
  }
});
