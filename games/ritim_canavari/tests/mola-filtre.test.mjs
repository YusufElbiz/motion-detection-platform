import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {PlayTimer} from '../.test-build/game/mola.js';
import {OneEuro,PoseFilter} from '../.test-build/game/oneEuro.js';
test('mola 5. dakikada, oturum sınırı 12. dakikada gelir',()=>{
 const t=new PlayTimer();for(let i=0;i<299;i++)t.add(1);assert.equal(t.due,null);
 t.add(1);assert.equal(t.due,'mola');t.rested('mola');assert.equal(t.due,null);
 for(let i=0;i<300;i++)t.add(1);assert.equal(t.due,'mola');t.rested('mola');
 for(let i=0;i<120;i++)t.add(1);assert.equal(t.due,'sinir');t.rested('sinir');assert.equal(t.due,null);assert.equal(t.played,0);
});
test('kapalı ayarlar uyarı vermez, sekme uykusu süre sayılmaz',()=>{
 const t=new PlayTimer();t.add(3600);assert.equal(t.played,1);
 t.breakMinutes=0;t.limitMinutes=0;for(let i=0;i<5000;i++)t.add(1);assert.equal(t.due,null);
});
// Gürültü tekrarlanabilir olsun diye sabit tohumlu üreteç kullanılır.
function noise(){let s=7;const r=()=>{s=s*16807%2147483647;return s/2147483647;};return()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r())*.004;}
const fixed=()=>{let v;return x=>v=v===undefined?x:v*.47+x*.53;};
const euro=()=>{const f=new OneEuro();return(x,t)=>f.update(x,t);};
function measure(make,fps){
 const n=noise(),still=make();let last,sum=0,c=0;
 for(let i=0;i<fps*60;i++){const y=still(.5+n(),i*1000/fps);if(i>fps){sum+=(y-last)**2;c++;}last=y;}
 // Saniyede 1 birim giden elin gerisinde kalınan süre (ms).
 const move=make();let y=0,x=0;for(let i=0;i<fps*2;i++){const t=i/fps;x=t<1?0:t-1;y=move(x,t*1000);}
 return {jitter:Math.sqrt(sum/c),lag:(x-y)*1000};
}
for(const fps of [30,20,10])test(`1€ filtresi ${fps} FPS'te eski sabit yumuşatmadan daha az titrer ve daha az geride kalır`,()=>{
 const old=measure(fixed,fps),now=measure(euro,fps);
 assert.ok(now.jitter<old.jitter,`${now.jitter} < ${old.jitter}`);assert.ok(now.lag<old.lag,`${now.lag} < ${old.lag}`);
});
test('kişi kaybolunca ya da uzun arada eski konum karışmaz; görünürlük korunur',()=>{
 const f=new PoseFilter(),p=x=>[{x,y:x,visibility:.9}];
 f.update(p(.1),0);assert.equal(f.update(null,33),null);assert.deepEqual(f.update(p(.8),66),[{x:.8,y:.8,visibility:.9}]);
 assert.equal(f.update(p(.2),900)[0].x,.2);
});
test('iki oyunun ortak dosyaları aynı kalır',()=>{
 for(const [a,b] of [['src/game/mola.ts','../human_tetris/src/game/mola.ts'],['src/vision/oneEuro.ts','../human_tetris/src/vision/oneEuro.ts']])
  if(fs.existsSync(b))assert.equal(fs.readFileSync(a,'utf8'),fs.readFileSync(b,'utf8'));
});
