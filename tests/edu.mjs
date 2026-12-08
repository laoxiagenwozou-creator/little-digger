import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

let now=0, nextTimer=0;
const timers=new Map(), delays=new Map();
const ctx=vm.createContext({
  assert, console, window:{}, document:{hidden:false}, performance:{now:()=>now},
  advance:t=>{now+=t}, setTimeout:(fn,ms)=>{timers.set(++nextTimer,fn);delays.set(nextTimer,ms);return nextTimer},
  clearTimeout:id=>timers.delete(id), timers, delays
});
for(const name of ['model','audio','render','edu/catalog','edu/profile','edu/quiz','edu/engine']){
  vm.runInContext(fs.readFileSync('game/'+name+'.js','utf8'),ctx,{filename:name+'.js'});
}
vm.runInContext(`
assert.equal(EDU_MATERIALS.length,6);
assert.deepEqual(EDU_MATERIALS.map(m=>m.zh),MATERIALS);
for(const item of EDU_MATERIALS){
  assert(/^#[0-9a-f]{6}$/i.test(item.color));assert(item.en.trim());assert(item.shortEn.trim());
}
assert.equal(EDU_LEVELS.length,LEVELS.length);assert.equal(LEVELS.length,36);
for(const [i,item] of EDU_LEVELS.entries()){
  for(const key of ['env','home','envPhrase','homePhrase'])assert(item[key]?.trim(),i+' '+key);
  for(const key of ['envPhrase','homePhrase'])assert([2,3,4].includes(item[key].split(' ').length));
}
assert.deepEqual(EDU_NUMBERS,'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '));
console.log('Catalog: all 6 materials, 36 environments/buildings and numbers 0-20 covered.');

const store=new Map();let writes=0;
const storage=()=>({getItem:k=>store.get(k),setItem:(k,v)=>{assert.equal(k,'little-digger-edu-v1');store.set(k,v);writes++}});
let date=new Date(2026,11,8,23,59);
const profile=createEduProfile(storage,()=>date);
const cues=[],attempts=[],audio={active:true,speakText(req){attempts.push(req)},stopSpeech(){}};
const ui={order(){},highlight(){},inDialog:()=>false,show(cue,replay,place){cues.push({cue,replay,place})},clear(){cues.push(null)}};
const engine=createEduEngine(profile,audio,ui);
const enter=()=>engine.onLevelEnter(0,LEVELS[0]);
assert.equal(profile.mode,'off');enter();engine.onDig(0,1,3,13);engine.onUnload(2,0,2,15);engine.onAudioReady();
assert.equal(writes,0);assert.deepEqual(cues,[null]);assert.equal(attempts.length,0);

for(const mode of ['math-l1','mix-l2']){
  profile.setMode(mode);enter();
  for(let cap=3;cap<=6;cap++){
    for(let i=1;i<=cap;i++){
      engine.onDig(1,i,cap,12-i);const c=cues.at(-1).cue;
      assert.equal(c.bagCount,i);assert.equal(c.capacity,cap);assert.equal(c.full,i===cap);
      assert.equal(c.oneMore,i===cap-1);assert.equal(c.lang,mode==='math-l1'?'zh-CN':'en-US');
      if(i===cap)assert.match(c.speech,mode==='math-l1'?/满啦/:/Full! Go build!/);
      if(i===cap-1)assert.match(c.speech,mode==='math-l1'?/再来一铲/:/One more!/);
    }
  }
  for(const [a,b,total] of [[0,3,15],[3,2,7],[36,6,42]]){
    engine.onUnload(b,a,a+b,total);const c=cues.at(-1).cue;
    assert.equal(c.prevBuilt+c.addedCount,c.newBuilt);assert.equal(c.remaining,total-a-b);
    if(c.remaining===2)assert.match(c.speech,/2 more|还差2/);
  }
}
assert.equal(profile.today().mathEvents,42);
profile.setMode('en-l1');enter();const goal=cues.at(-1);assert.equal(goal.cue.word,EDU_LEVELS[0].home);
goal.place();assert.equal(attempts.at(-1).text,EDU_LEVELS[0].env+'. '+EDU_LEVELS[0].envPhrase);
assert.equal(attempts.at(-1).force,true);
engine.onDig(1,2,3,4);const onlyWord=cues.at(-1);assert.equal(onlyWord.cue.word,'red clay');
assert.equal(profile.today().newWords.length,0);attempts.at(-1).onStart();
onlyWord.replay();attempts.at(-1).onStart();
assert.deepEqual(profile.today().newWords,['red clay']);assert.equal(JSON.parse(profile.exportData()).stats.wordsHeard['red clay'],2);
date=new Date(2026,11,9);onlyWord.replay();attempts.at(-1).onStart();assert.equal(profile.today().newWords.length,0);
engine.onUnload(2,0,2,15);assert.equal(cues.at(-1).cue.word,EDU_LEVELS[0].env);
profile.setMode('mix-l2');engine.onDig(1,3,3,4);attempts.at(-1).onStart();
assert.deepEqual(profile.today().newWords,['three','full']);
console.log('Engine: off is inert; count, full loads, addition, remainder, replay and local-day word counts passed.');

const raw=profile.exportData(),other=createEduProfile(storage);
assert.equal(other.exportData(),raw);assert.equal(other.importData(raw).ok,true);assert.equal(other.exportData(),raw);
function bad(edit){const v=JSON.parse(raw);edit(v);return JSON.stringify(v)}
for(const input of ['','{','null','[]','x'.repeat(1024*1024+1),bad(v=>v.mode='typo'),
 bad(v=>v.version=6),bad(v=>v.extra=1),bad(v=>v.stats.dugCount=-1),bad(v=>v.stats.mathEvents=1.2),
 bad(v=>v.stats.unloadedCount=1e10),bad(v=>v.quizRounds={'egg-99':1}),bad(v=>v.quizRounds={'win-0':-1}),bad(v=>v.stats.wordsHeard=[]),bad(v=>v.stats.wordsHeard.constructor=3),
 bad(v=>v.stats.wordsHeard=JSON.parse('{"__proto__":4}')),bad(v=>v.dailyLog[0].date='2026-02-30'),
 bad(v=>v.dailyLog.push(v.dailyLog[0])),bad(v=>v.dailyLog[0].newWords=['unknown'])]){
  const before=writes;const result=other.importData(input);assert.equal(result.ok,false);assert(result.error);
  assert.equal(writes,before);assert.equal(other.exportData(),raw);
}
const memory=createEduProfile(()=>{throw Error('storage denied')});
assert.equal(memory.setMode('mix-l2'),false);memory.record(['mathEvents']);assert.equal(memory.today().mathEvents,1);
const beforeImport=memory.exportData();
assert.equal(memory.importData(raw).ok,false);assert.equal(memory.exportData(),beforeImport);
const legacy=JSON.parse(raw);delete legacy.quizRounds;
for(const row of [legacy.stats,...legacy.dailyLog]){delete row.ordersDone;delete row.quizzesSolved}
legacy.dailyLog.reverse();assert(other.importData(JSON.stringify(legacy)).ok);
const migrated=JSON.parse(other.exportData());
assert.deepEqual(migrated.dailyLog.map(d=>d.date),['2026-12-08','2026-12-09']);
for(const row of [migrated.stats,...migrated.dailyLog]){assert.equal(row.ordersDone,0);assert.equal(row.quizzesSolved,0)}
assert.equal(migrated.stats.mathEvents,legacy.stats.mathEvents);
assert(other.completeQuiz('egg',16,0));const restored=createEduProfile(storage);
assert(restored.quizSolved('egg',16,0));assert(!restored.completeQuiz('egg',16,0));
assert(restored.completeQuiz('win',16,0));assert(restored.completeQuiz('egg',16,1));
assert.equal(JSON.parse(restored.exportData()).stats.quizzesSolved,3);
console.log('Profile: M1 migration, sorted days, strict import, rollback and one quiz reward per round across reloads passed.');

const gain=[];
window.AudioContext=class {
 state='running';currentTime=1;destination={};
 createGain(){return {connect(){},gain:{cancelScheduledValues(){},setValueAtTime(){},
   setTargetAtTime(value){gain.push(value===.085)}}}}
};
const mix=new GameAudio();mix.unlock();assert(mix.active);
assert.equal(mix.speakText({text:'hi'}),false);
const queue=[],synth={getVoices:()=>[{name:'Samantha',lang:'en-US',localService:true}],speak:u=>queue.push(u),cancel(){}};
window.speechSynthesis=synth;window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
mix.soundOn=false;assert.equal(mix.speakText({text:'hi',force:true}),false);assert.equal(queue.length,0);
mix.soundOn=true;let starts=0;assert(mix.speakText({text:'one',onStart:()=>starts++}));
const first=queue.at(-1),staleEnd=first.onend,staleStart=first.onstart;
assert.equal(first.voice.name,'Samantha');first.onstart();assert.equal(starts,1);
assert.equal(gain.at(-1),true);assert.equal(mix.speakText({text:'two'}),false);first.onend();assert.equal(gain.at(-1),false);
assert.equal(mix.speakText({text:'cooldown'}),false);advance(5200);assert(mix.speakText({text:'ready'}));
const priorAuto=mix.lastAuto;advance(2600);assert(mix.speakText({text:'repeat',force:true}));assert.equal(mix.lastAuto,priorAuto);staleEnd();staleStart();assert.equal(starts,1);assert.equal(gain.at(-1),true);
assert.equal(delays.get(mix.speech.timer),8000);timers.get(mix.speech.timer)();assert.equal(gain.at(-1),false);assert.equal(mix.speech,null);
assert(mix.speakText({text:'again',force:true}));mix.silenceVoice();assert.equal(mix.speech,null);assert.equal(timers.size,0);
advance(2600);assert(mix.speakText({text:'automatic after replay'}));queue.at(-1).onend();
mix.voicePending=true;assert.equal(mix.speakText({text:'wait'}),false);mix.voicePending=false;
assert(mix.speakText({text:'error',force:true}));queue.at(-1).onerror();assert.equal(gain.at(-1),false);
synth.speak=()=>{throw Error('synthesis failed')};
assert.equal(mix.speakText({text:'throw',force:true}),false);assert.equal(mix.speech,null);assert.equal(gain.at(-1),false);
document.hidden=true;assert.equal(mix.speakText({text:'hidden',force:true}),false);
console.log('Audio: mute, unavailable synthesis, shared cooldown, stale tokens, cancellation, errors and timeout recovery passed.');
`,ctx);

vm.runInContext(`
const p=createEduProfile(storage);p.setMode('off');
const orders=[],rings=[],views=[],prompts=[];
const fakeAudio={active:true,soundOn:true,canSpeakText:true,speakText(c){prompts.push(c);return true},stopSpeech(){}};
const lesson=createEduEngine(p,fakeAudio,{order:o=>orders.push(o),highlight:m=>rings.push(m),
  show:c=>views.push(c),clear:()=>views.push(null),inDialog:()=>false},()=>.8);
lesson.onLevelEnter(1,LEVELS[1],[]);
p.setMode('en-l1');lesson.onUnload(1,0,1,3);
assert.equal(views.at(-1).label,EDU_LEVELS[1].env);
lesson.onLevelEnter(999,null);assert.equal(views.at(-1),null);
p.setMode('mix-l2');lesson.onLevelEnter(0,LEVELS[0]);
for(const n of [11,20,21,50]){
  lesson.onDig(1,n,n+3,2);assert(!prompts.at(-1).text.includes('undefined'));
  assert(prompts.at(-1).text.startsWith(EDU_NUMBERS[n]??String(n)));
}
const l={...LEVELS[0],piles:[[0,0,0,6],[1,1,1,5],[2,2,1,2]]};
const left=[6,5,2];
lesson.onLevelEnter(0,l,left);assert.equal(orders.at(-1).label,'red clay');assert.equal(orders.at(-1).needed,3);
function dig(i){left[i]--;lesson.onDig(l.piles[i][2],1,3,left.reduce((a,b)=>a+b,0))}
dig(0);assert.equal(rings.at(-1),null);dig(0);assert.equal(rings.at(-1),1);assert.match(prompts.at(-1).text,/Let's find red clay/);
dig(1);assert.equal(rings.at(-1),null);assert.equal(orders.at(-1).done,1);
dig(0);assert.equal(rings.at(-1),null);dig(0);assert.equal(rings.at(-1),1);
dig(2);dig(1);assert.equal(p.today().ordersDone,1);assert.equal(rings.at(-1),null);
assert.equal(orders.at(-1).label,'forest soil');assert.match(prompts.at(-1).text,/Hooray/);
dig(1);dig(1);assert.equal(rings.at(-1),0);
lesson.onLevelEnter(1,l,[2,0,0]);assert.equal(rings.at(-1),null);assert.equal(orders.at(-1),null);
p.setMode('en-l1');lesson.onLevelEnter(0,l,[4,2,0]);assert.equal(orders.at(-1).needed,1);
const short=[1,2,0];lesson.onLevelEnter(0,l,short);short[0]=0;lesson.onDig(0,1,3,2);
assert.equal(orders.at(-1),null);
p.setMode('off');const spoke=prompts.length;lesson.onLevelEnter(0,l,left);
assert.equal(views.at(-1),null);assert.equal(rings.at(-1),null);assert.equal(prompts.length,spoke);
console.log('Orders: live stock, automatic reissue, single-material fallback, two misses, reset on match/level/off passed.');

const field=Object.create(WorkField.prototype), ellipses=[];
Object.assign(field,{l,r:{left:[4,2,0]},highlight:1,unit:48,reducedMotion:{matches:false},
  P:()=>({x:1,y:1}),ellipse:(...args)=>ellipses.push(args),image(){},tag(){}});
for(let i=0;i<3;i++)field.pile(i,100);
assert.equal(ellipses.filter(args=>String(args[5]).startsWith('rgba(248')).length,1);
field.r.left[2]=1;ellipses.length=0;for(let i=0;i<3;i++)field.pile(i,100);
assert.equal(ellipses.filter(args=>String(args[5]).startsWith('rgba(248')).length,2);
document.hidden=false;document.querySelector=()=>null;
globalThis.requestAnimationFrame=()=>1;
Object.assign(field,{w:300,draw(){}});field.frame(0);const pulse=field.pulseTimer;assert.equal(delays.get(pulse),60);
field.highlightMaterial(null);assert(!timers.has(pulse));field.frame(120);assert.equal(field.pulseTimer,0);assert.equal(field.raf,0);
console.log('Canvas: all matching live piles highlighted; idle animation stops after clearing.');

let seed=4;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
assert.equal(createEduQuiz('off',0,l,()=>{}),null);
for(const [mode,kinds] of [['math-l1',['count','add']],['en-l1',['material','building']],['mix-l2',['add','subtract','quantity']]]){
  const seen=new Set();
  for(let i=0;i<180;i++){
    let wins=0;const id=i%LEVELS.length;
    const test=createEduQuiz(mode,id,LEVELS[id],()=>{wins++;assert.equal(test.answer(key),'locked')},random);
    const q=test.question,key=q.choices.indexOf(test.reference);seen.add(q.kind);assert.equal(q.choices.length,3);
    assert.equal(new Set(q.choices.map(o=>o.label)).size,3);assert(q.speech && key>=0);
    if(q.pictures.length){
      const answer=q.pictures.reduce((n,pic)=>n+pic.count-(pic.removed||0),0);
      assert.equal(test.reference.number,answer);assert(answer>=0&&answer<=(mode==='math-l1'?5:10));
    }else if(q.kind==='building')assert.equal(test.reference.image,'home'+id);
    else assert(LEVELS[id].piles.some(p=>'soil'+p[2]===test.reference.image));
    const wrong=(key+1)%3;assert.equal(test.answer(wrong),'retry');assert.equal(test.answer(wrong),'retry');
    assert.equal(wins,0);assert.equal(test.answer(key),'solved');assert.equal(test.answer(key),'locked');assert.equal(wins,1);
  }
  assert.deepEqual([...seen].sort(),kinds.sort());
}
console.log('Quiz: 540 themed questions across three modes, pictured answers, unlimited retries and synchronous reward lock passed.');
`,ctx);

execFileSync('python3',['-B','-c',String.raw`
import runpy
pack = runpy.run_path('game/pack.py')
inline = pack['inline']
js = 'const a = "</ScRiPt>"; // /*STYLE*/'
assert inline('/*STYLE*/<script>/*GAME*/</script>', {'STYLE':'css'}, {'GAME':js}) == 'css<script>' + js.replace('</','<\\/') + '</script>'
for broken in ['/*STYLE*/', '/*GAME*//*STYLE*//*GAME*/']:
    try:
        inline(broken, {'STYLE':'css'}, {'GAME':js})
    except ValueError:
        continue
    raise AssertionError('bad template accepted')
`]);
console.log('Pack: missing/duplicate placeholders rejected; embedded closing tags escaped and payload placeholders preserved.');

vm.runInContext(fs.readFileSync('game/edu/ui.js','utf8'),ctx);
vm.runInContext(`
const entry={classList:{add(){},remove(){}},setPointerCapture(){}};
const dialog={addEventListener(){}};
document.getElementById=id=>id==='eduEntry'?entry:dialog;
document.querySelector=()=>null;document.addEventListener=window.addEventListener=()=>{};
let opened=0;
mountEdu({audio:fakeAudio,getLevel:()=>[],openDialog:()=>opened++,closeDialog(){},notify(){},highlight(){}});
entry.onpointerdown({isPrimary:true,button:0,pointerId:7,preventDefault(){}});
const longPress=[...timers.keys()].at(-1);assert.equal(delays.get(longPress),1200);
entry.onpointerleave();assert(!timers.has(longPress));assert.equal(opened,0);
`,ctx);
const entryCSS=fs.readFileSync('game/edu/edu.css','utf8').match(/#eduEntry\{([^}]+)/)[1];
assert.match(entryCSS,/-webkit-user-select:\s*none/);assert.match(entryCSS,/[; ]user-select:\s*none/);
console.log('Parent entry: 1.2-second hold, pointer-leave cancellation and text-selection guards passed.');

vm.runInContext("const SOUND_DATA={hello:'unused'}",ctx);
await vm.runInContext(`(async()=>{
  document.hidden=false;
  window.speechSynthesis.speak=u=>queue.push(u);
  const mixer=new GameAudio();mixer.unlock();
  let decoded,sources=0;
  mixer.ctx.createBufferSource=()=>{sources++;return {connect(){},start(){},disconnect(){}}};
  mixer.buffer=()=>new Promise(resolve=>{decoded=resolve});
  const recording=mixer.speak('hello');
  assert(mixer.voicePending);assert.equal(mixer.speakText({text:'auto'}),false);
  assert(mixer.speakText({text:'manual',force:true}));const token=mixer.voiceToken;
  decoded({duration:.3});await recording;
  assert.equal(sources,0);assert.equal(mixer.voiceToken,token);assert(mixer.speech);assert.equal(mixer.voiceSource,null);
  queue.at(-1).onend();assert.equal(gain.at(-1),false);
})()`,ctx);
console.log('Audio race: a late recording decode cannot take over a newer spoken instruction.');
