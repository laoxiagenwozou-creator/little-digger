import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const store=new Map(),ctx={assert,console,window:{},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.runInNewContext(fs.readFileSync('game/model.js','utf8')+`
const old=blank();old.version=5;old.runs.length=26;old.wins.length=26;old.active=22;old.stickers=[16,22,25];old.wins[16]=2;old.music=false;old.sound=false;
const r=old.runs[22],l=geometry(22,r.round);
for(let i=0;i<40&&!r.bag.length;i++){const g=guidance(l,r);if(options(l,r))workAt(old,22);else navigate(l,r,g.path[0]??g.face)}assert(r.bag.length);
window.__gameSave=JSON.stringify(old);
const upgraded=restore();assert.equal(upgraded.version,6);assert.equal(upgraded.active,22);assert.deepEqual(upgraded.runs.slice(0,26),old.runs);assert.deepEqual(upgraded.wins.slice(0,26),old.wins);assert.deepEqual(upgraded.stickers,old.stickers);assert.deepEqual(upgraded.stats,old.stats);assert.equal(upgraded.sound,false);assert.equal(upgraded.music,false);assert.equal(upgraded.runs.length,36);
for(let id=26;id<36;id++)for(let round=0;round<4;round++){const l=geometry(id,round),r=newRun(id,round);assert(!blocked(l,r,l.egg));
 if(l.shortcut===undefined)continue;
 const bridge=[l.water,l.shortcut],left=plus(bridge,3),right=plus(bridge,1);
 assert(blocked(l,r,bridge));assert(!blocked(l,r,left));assert(!blocked(l,r,right));
 let n=0;const s=blank();s.runs[id]=r;
 while(!r.built&&n++<200){const g=guidance(l,r);if(options(l,r))workAt(s,id);else navigate(l,r,g.path[0]??g.face)}
 assert(r.built>0);assert(!blocked(l,r,bridge));r.pos=left;assert(navigate(l,r,1));assert(validRun(r,id));persist(s);window.__gameSave=null;assert.deepEqual(restore().runs[id],r);assert(navigate(l,r,1));assert.deepEqual(r.pos,right);assert(validRun(r,id));
}
console.log('2.3 progress, in-flight cargo, audio choices, stickers and win counts survived migration. Both new crossings close at the start and open to through-traffic after unloading in all four orientations.');
`,ctx);
