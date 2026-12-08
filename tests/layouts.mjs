import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx={assert,console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('game/model.js','utf8')+`
const s=blank();let tested=0;
for(let round=0;round<4;round++)for(let id=0;id<LEVELS.length;id++){
 const r=newRun(id,round),l=geometry(id,round);s.runs[id]=r;const totalBefore=s.wins[id];let trips=0;
 for(let step=0;step<700 && r.built<total(l);step++){
  assert(validRun(r,id),'invalid saved state');const g=guidance(l,r);
  assert(g,'inaccessible target in '+id);const pre=r.built;
  if(options(l,r)){const e=workAt(s,id);if(e.kind==='site'){trips++;assert(r.built>pre)}assert(r.bag.length<=l.capacity)}
  else {const d=g.path[0]??g.face;const old=r.pos;navigate(l,r,d);if(!equal(old,r.pos))s.stats.steps++}
 }
 assert.equal(r.built,total(l));assert(r.left.every(n=>n===0));assert.equal(s.wins[id],totalBefore+1);assert(validRun(r,id));assert(trips>=2);tested++;
}
assert(BADGES.every(b=>b[3](s)>=b[4]));console.log('Solved '+tested+' playable layouts; all '+BADGES.length+' achievements obtainable. All transfers conserve material.');
`,ctx)
