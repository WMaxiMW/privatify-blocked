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
  assert.match(html,/animation:pulse 6s ease-in-out infinite\}/);
  assert.match(html,/--halo:clamp\(2\.5px,\.55vmin,5px\)/);
  const shadows=[...html.matchAll(/drop-shadow\(([^)]*)/g)];
  assert.equal(shadows.length,12);
  for(const [,geometry] of shadows) assert.match(geometry,/^0 0 var\(--(?:rim|halo|bloom|aura)/);
  assert.match(html,/0%,50%,100%\{filter:.*var\(--aura\) #ff000030\)/);
  assert.match(html,/25%\{filter:.*var\(--aura\) #ff0000\)/);
  assert.equal((html.match(/var\(--bloom\) #ff0000/g)||[]).length,3);
  assert.equal((html.match(/fill="white"/g)||[]).length,2);
  for(const color of ['FF6938','FF421C','F82A0B']) {
    assert.equal(html.split('stop-color="#'+color+'"').length - 1,5);
  }
  assert.doesNotMatch(html,/#78B8E7|#3779C6|#2A55AC/i);
  assert.doesNotMatch(html,/#ef5e88|#cb266a|#8f124f/);
  assert.doesNotMatch(html,/<(script|iframe|object|embed|form)|\b(?:src|href)=["']https?:|@import|\bon\w+=/i);
});
test('all browser assets are embedded in index.html',()=>{
  assert.match(html,/<link rel="icon" href="data:,">/);
  assert.doesNotMatch(html,/\b(?:srcset|poster)\s*=|@import|@font-face/i);
  const decoded=html.replace(/data:image\/svg\+xml,[^"]+/g,svg=>decodeURIComponent(svg));
  for (const [,ref] of decoded.matchAll(/(?:\b(?:src|href)\s*=\s*|\burl\(\s*)["']?([^"')\s>]+)/gi)) {
    assert.match(ref,/^(?:#|data:)/);
    if (ref.startsWith('#')) assert.ok(decoded.includes('id="'+ref.slice(1)+'"')||decoded.includes("id='"+ref.slice(1)+"'"));
  }
});
test('the larger mark has no outline and the dot field clears its edge by one diameter',()=>{
  const mark=html.match(/<svg class="mark"[\s\S]*?<\/svg>/)?.[0];
  const mesh=html.match(/<svg class="mesh"[\s\S]*?<\/svg>/)?.[0];
  assert.ok(mark && mesh);
  assert.doesNotMatch(mark+html.match(/<style>[\s\S]*?<\/style>/)[0],/\bstroke\s*[:=]/);
  assert.match(html,/--diameter:33vmin;--diameter:min\(33vw,33dvh\)/);
  assert.match(html,/\.mark\{[^}]*width:var\(--diameter\)/);
  assert.match(html,/\.mesh\{[^}]*width:var\(--diameter\);height:var\(--diameter\)/);
  assert.match(mesh,/viewBox="-50 -50 100 100"/);
  assert.match(mesh,/stroke-linecap="round" stroke-dasharray="0 1" opacity="\.03"/);
  const rings=[...mesh.matchAll(/<circle r="([\d.]+)" pathLength="(\d+)"(?: style="--dot:([\d.]+)(?:;--step:([\d.]+))?")?/g)]
    .map(([,r,n,w,step])=>({radius:Number(r),count:Number(n),pitch:2*Math.PI*r/n,size:Number(w||5.8),step:Number(step||2)}));
  const first=rings[0];
  const scale=Number(mesh.match(/<g transform="scale\(([\d.]+)\)"/)[1]);
  const diameter=100;
  assert.equal((first.radius-first.size/2)*scale-diameter/2,diameter);
  assert.match(html,/@media\(max-width:599px\),\(max-height:599px\) and \(max-width:999px\)/);
  const mobileScale=Number(html.match(/\.mesh\{--scale:([\d.]+)\}/)[1]);
  const mobileRadius=Number(html.match(/\.mesh>g>circle:first-child\{r:([\d.]+)px\}/)[1]);
  assert.equal(mobileScale,2.2);
  assert.match(html,/\.mesh circle:nth-of-type\(even\)\{display:none\}/);
  assert.match(html,/stroke-dasharray:0 var\(--step,2\)/);
  assert.equal((mobileRadius-first.size*mobileScale/2)*scale-diameter/2,diameter);
  assert.ok(rings.at(-1).radius>800);
  for (const [i,ring] of rings.entries()) {
    assert.ok(ring.pitch>ring.size);
    if (i%2===0) {
      // Round caps on each visible ring must meet the seam at a whole dot interval.
      const count=ring.count/ring.step;
      assert.ok(Math.abs(count-Math.round(count))<.001);
      const clearance=ring.pitch*ring.step-ring.size*mobileScale;
      assert.ok(clearance>ring.pitch-ring.size*1.3);
      if (i>=2) assert.ok(ring.radius-rings[i-2].radius>ring.size*mobileScale);
    }
    if (i>0) {
      assert.ok(ring.radius>rings[i-1].radius && ring.size>=rings[i-1].size);
      if (ring.size<5.8) assert.ok(ring.pitch<rings[i-1].pitch);
    }
  }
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
