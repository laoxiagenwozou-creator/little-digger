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
assert.equal(orders.at(-1).label,'forest soil');assert.match(prompts.at(-1).text,/Awesome! Order done!/);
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

const index=JSON.parse(fs.readFileSync('game/edu/voice-keys.json','utf8'));
ctx.voiceIndex=index;
vm.runInContext(`
const texts=new Set(Object.keys(voiceIndex));
EDU_NUMBERS.forEach((n,i)=>assert.equal(voiceIndex['edu-num-'+i],n[0].toUpperCase()+n.slice(1)));
EDU_MATERIALS.forEach((m,i)=>assert.equal(voiceIndex['edu-mat-'+i],m.en));
EDU_LEVELS.forEach((l,i)=>assert.equal(voiceIndex['edu-home-'+i],l.home));
assert.equal(texts.size,76);
function words(s){return s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/ +/g,' ').trim()}
function matchesClips(c){
  const keys=[c.audioKey].flat();keys.forEach(k=>assert(texts.has(k),k));
  assert.equal(words(keys.map(k=>voiceIndex[k]).join(' ')),words(c.text??c.speech));
}
p.setMode('en-l1');lesson.onLevelEnter(0,l,left);matchesClips(prompts.at(-1));
p.setMode('mix-l2');lesson.onLevelEnter(0,l,[4,2,1]);matchesClips(prompts.at(-1));
lesson.onDig(0,1,3,5);matchesClips(prompts.at(-1));
lesson.onLevelEnter(0,l,[]);for(let n=1;n<=3;n++){lesson.onDig(2,n,3,5);matchesClips(prompts.at(-1))}
lesson.onUnload(2,3,5,9);assert.equal(prompts.at(-1).audioKey,undefined);
for(const mode of ['en-l1','mix-l2']){
  for(let i=0;i<100;i++){const q=createEduQuiz(mode,0,l,()=>{},random).question;if(q.lang==='en-US')matchesClips(q)}
}
for(const key of ['egg-','win-00','egg-2?','win-0x','egg--1','win-100','win-36']){
  assert.equal(other.importData(bad(v=>v.quizRounds={[key]:0})).ok,false,key);
}
assert(other.importData(bad(v=>v.quizRounds={'egg-0':0,'win-35':1})).ok);
// Make almost all distractors synonyms; shuffling indices alone would offer duplicate answers.
const names=EDU_LEVELS.map(l=>l.home);
try{
  EDU_LEVELS.forEach((l,i)=>{l.home=['one','two','three'][Math.min(i,2)]});
  const q=createEduQuiz('en-l1',0,l,()=>{},()=>.99).question;
  assert.equal(q.kind,'building');assert.equal(new Set(q.choices.map(c=>c.label)).size,3);
}finally{EDU_LEVELS.forEach((l,i)=>{l.home=names[i]})}
`,ctx);
console.log('Catalog and cues: 76 indexed clips match their words, duplicate labels and malformed quiz keys covered.');

ctx.atob=atob;
await vm.runInContext(`(async()=>{
  const mixer=new GameAudio();mixer.unlock();
  SOUND_DATA['edu-num-2']='Ag==';SOUND_DATA['edu-mat-1']='Aw==';SOUND_DATA['edu-bad']='AA==';
  const ctx=mixer.ctx, sources=[];let decodes=0,starts=0;
  ctx.decodeAudioData=async bytes=>{decodes++;if(!new Uint8Array(bytes)[0])throw Error('bad mp3');return {duration:.5}};
  ctx.createBufferSource=()=>{
    const s={connect(){},disconnect(){},stop(){this.stopped=true},start(at){this.at=at}};
    sources.push(s);return s;
  };
  const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve()};
  const spoken=queue.length;
  const req={text:'two red clay',audioKey:['edu-num-2','edu-mat-1'],onStart(){starts++}};
  const synth=window.speechSynthesis;window.speechSynthesis=null;
  assert(mixer.speakText(req));await flush();assert.equal(starts,1);
  assert.deepEqual(sources.map(s=>s.at),[1,1.5]);assert.equal(gain.at(-1),true);
  sources.at(-1).onended();assert.equal(gain.at(-1),false);assert.equal(mixer.speech,null);
  assert(!mixer.speakText(req));const stamp=mixer.lastAuto;advance(2000);
  assert(mixer.speakText({...req,force:true}));await flush();assert.equal(decodes,2);assert.equal(mixer.lastAuto,stamp);
  mixer.stopSpeech();assert(sources.at(-1).stopped);assert.equal(queue.length,spoken);
  window.speechSynthesis=synth;
  assert(mixer.speakText({text:'complete fallback',audioKey:['edu-num-2','edu-missing'],force:true}));
  assert.equal(queue.at(-1).text,'complete fallback');queue.at(-1).onend();
  const count=sources.length;
  assert(mixer.speakText({text:'decode fallback',audioKey:['edu-num-2','edu-bad'],force:true}));
  await flush();assert.equal(sources.length,count);assert.equal(queue.at(-1).text,'decode fallback');
  queue.at(-1).onend();assert.equal(gain.at(-1),false);
  let reject;mixer.buffer=()=>new Promise((_,r)=>{reject=r});
  assert(mixer.speakText({text:'stale',audioKey:'edu-num-2',force:true}));
  mixer.stopSpeech();reject(Error('late'));await flush();assert.equal(queue.at(-1).text,'decode fallback');
  mixer.soundOn=false;assert(!mixer.speakText({...req,force:true}));
})()`,ctx);
console.log('Offline audio: cache, sequence timing, cooldown, cancellation, missing keys, failed decode and stale promises passed.');

const gameSource=fs.readFileSync('game/game.js','utf8');
const closeAt=gameSource.indexOf('function resumeFieldAfterDialog');
const resumeCode=gameSource.slice(closeAt,gameSource.indexOf('new ResizeObserver',closeAt));
assert(closeAt>=0);
vm.runInContext(`
const modal={open:true,addEventListener(name,fn){assert.equal(name,'close');this.closed=fn}};
document.querySelector=()=>modal.open?modal:null;
function cancelThanks(){} function update(){} function $(){return null}
field.highlightMaterial(1);field.frame(240);assert(!field.pulseTimer);
`+resumeCode+`
modal.open=false;modal.closed();assert(field.raf);
field.frame(360);assert.equal(delays.get(field.pulseTimer),60);
field.highlightMaterial(null);
`,ctx);
console.log('Dialog: closing the game dialog restarts the paused canvas pulse.');

execFileSync('python3',['-B','-c',String.raw`
import json, runpy, tempfile
from pathlib import Path
rec = runpy.run_path('game/record_edu_voices.py')
assert rec['catalog']() == json.loads(Path('game/edu/voice-keys.json').read_text())
with tempfile.TemporaryDirectory() as t:
    dest=Path(t)/'game'
    import shutil
    shutil.copytree('game',dest,ignore=shutil.ignore_patterns('preview','edu-*.mp3'))
    pack=runpy.run_path(str(dest/'pack.py'))['pack']
    (dest.parent/'ipad/Game').mkdir(parents=True)
    (dest/'audio/edu-num-0.mp3').write_bytes(b'one clip')
    pack()
    def sounds():
        html=(dest/'preview/index.html').read_text()
        return json.JSONDecoder().raw_decode(html.split('const SOUND_DATA=',1)[1])[0]
    assert 'edu-num-0' in sounds() and 'edu-num-1' not in sounds()
    (dest/'edu/voice-keys.json').unlink()
    pack()
    assert 'edu-num-0' not in sounds()
`]);
console.log('Pack: partial voice sets and absent manifests both build successfully.');

vm.runInContext(`
{
  // Reproduce a host tearing down the quiz markup before the asynchronous close event.
  const box=()=>({children:[],style:{},classList:{add(){},contains(){return false}},
    append(...items){this.children.push(...items)},setAttribute(){},replaceChildren(){}});
  const parts=new Map(),root={isConnected:true,querySelector(key){
    if(!parts.has(key))parts.set(key,box());return parts.get(key)
  }};
  const dlg={open:false,addEventListener(event,fn){this[event+'Listener']=fn},querySelector(){return root}};
  const testAudio={speakText(req){this.last=req;return true},stops:0,stopSpeech(){this.stops++}};
  const snapshot=JSON.parse(raw);snapshot.mode='en-l1';
  window.localStorage={getItem:()=>JSON.stringify(snapshot),setItem(){}};
  document.getElementById=id=>id==='dlg'?dlg:entry;
  document.createElement=box;globalThis.ART={};
  const controller=mountEdu({audio:testAudio,getLevel:()=>[],openDialog(){dlg.open=true},closeDialog(){},notify(){},highlight(){}});
  assert(controller.challenge('egg',16,0,LEVELS[16],()=>{}));assert(testAudio.last.audioKey);
  assert.equal(root.querySelector('.edu-answers').children.length,3);
  root.isConnected=false;dlg.querySelector=()=>{throw Error('quiz DOM already removed')};dlg.open=false;
  dlg.closeListener();dlg.closeListener();assert.equal(testAudio.stops,1);
}
`,ctx);
console.log('Quiz: the close event stops the active voice exactly once after markup removal.');
