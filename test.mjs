import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html = readFileSync(new URL('index.html',import.meta.url),'utf8');
const code = readFileSync(new URL('worker.mjs',import.meta.url),'utf8').replace("import html from './index.html';",'const html='+JSON.stringify(html)+';');
const {default:worker} = await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('one static accessible mark, animation respects reduced motion',()=>{
  assert.ok(Buffer.byteLength(html)<8500);
  assert.match(html,/<svg .*viewBox=/);
  assert.match(html,/prefers-reduced-motion:no-preference/);
  assert.match(html,/animation:pulse [\d.]+s ease-in-out infinite alternate/);
  assert.match(html,/--halo:clamp\(2\.5px,\.55vmin,5px\)/);
  const shadows=[...html.matchAll(/drop-shadow\(([^)]*)/g)];
  assert.equal(shadows.length,6);
  for(const [,geometry] of shadows) assert.match(geometry,/^0 0 var\(--(?:rim|halo)/);
  assert.doesNotMatch(html,/#ef5e88|#cb266a|#8f124f/);
  assert.doesNotMatch(html,/<(script|iframe|object|embed|form)|\b(?:src|href)=["']https?:|@import|\bon\w+=/i);
});
test('no storage, replay, redirects or reflection',async()=>{
  for (const [path,method,status] of [['/','GET',200],['/','HEAD',200],['/other','GET',404],['/?q=private','GET',404],['/','POST',405]]) {
    const r=worker.fetch(new Request('https://example.org'+path,{method}));
    assert.equal(r.status,status);
    for (const h of ['cache-control','cdn-cache-control','cloudflare-cdn-cache-control']) assert.match(r.headers.get(h),/no-store/);
    assert.equal(r.headers.get('referrer-policy'),'no-referrer');
    assert.ok(!r.headers.has('set-cookie')&&!r.headers.has('location'));
    assert.equal(await r.text(),method==='GET'&&status===200?html:'');
  }
});
