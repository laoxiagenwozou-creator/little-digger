import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

let now=0, nextTimer=0;
const timers=new Map();
const ctx=vm.createContext({
  assert, console, window:{}, document:{hidden:false}, performance:{now:()=>now},
  advance:t=>{now+=t}, setTimeout:fn=>{timers.set(++nextTimer,fn);return nextTimer},
  clearTimeout:id=>timers.delete(id), timers
});
for(const name of ['model','audio','edu/catalog','edu/profile','edu/engine']){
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
assert.deepEqual(EDU_NUMBERS.slice(1),'one two three four five six seven eight nine ten'.split(' '));
console.log('Catalog: all 6 materials, 36 environments/buildings and 10 number words covered.');

const store=new Map();let writes=0;
const storage=()=>({getItem:k=>store.get(k),setItem:(k,v)=>{assert.equal(k,'little-digger-edu-v1');store.set(k,v);writes++}});
let date=new Date(2026,11,8,23,59);
const profile=createEduProfile(storage,()=>date);
const cues=[],attempts=[],audio={active:true,speakText(req){attempts.push(req)},stopSpeech(){}};
const ui={show(cue,replay,place){cues.push({cue,replay,place})},clear(){cues.push(null)}};
const engine=createEduEngine(profile,audio,ui);
const enter=()=>engine.onLevelEnter(0,LEVELS[0]);
assert.equal(profile.mode,'off');enter();engine.onDig(0,1,3,13);engine.onUnload(2,0,2,15);engine.onAudioReady();
assert.equal(writes,0);assert.equal(cues.length,0);assert.equal(attempts.length,0);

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
 bad(v=>v.stats.unloadedCount=1e10),bad(v=>v.stats.wordsHeard=[]),bad(v=>v.stats.wordsHeard.constructor=3),
 bad(v=>v.stats.wordsHeard=JSON.parse('{"__proto__":4}')),bad(v=>v.dailyLog[0].date='2026-02-30'),
 bad(v=>v.dailyLog.push(v.dailyLog[0])),bad(v=>v.dailyLog[0].newWords=['unknown'])]){
  const before=writes;const result=other.importData(input);assert.equal(result.ok,false);assert(result.error);
  assert.equal(writes,before);assert.equal(other.exportData(),raw);
}
const memory=createEduProfile(()=>{throw Error('storage denied')});
assert.equal(memory.setMode('mix-l2'),false);memory.record(['mathEvents']);assert.equal(memory.today().mathEvents,1);
assert.deepEqual(memory.importData(raw),{ok:true,saved:false});
console.log('Profile: round-trip, persistence, invalid imports and restricted storage passed.');

const mix=new GameAudio();mix.active=true;mix.ctx={};const gain=[];mix.duck=x=>gain.push(x);
assert.equal(mix.speakText({text:'hi'}),false);
const queue=[],synth={getVoices:()=>[{name:'Samantha',lang:'en-US',localService:true}],speak:u=>queue.push(u),cancel(){}};
window.speechSynthesis=synth;window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
mix.soundOn=false;assert.equal(mix.speakText({text:'hi',force:true}),false);assert.equal(queue.length,0);
mix.soundOn=true;let starts=0;assert(mix.speakText({text:'one',onStart:()=>starts++}));
const first=queue.at(-1),staleEnd=first.onend,staleStart=first.onstart;
assert.equal(first.voice.name,'Samantha');first.onstart();assert.equal(starts,1);
assert.equal(gain.at(-1),true);assert.equal(mix.speakText({text:'two'}),false);first.onend();assert.equal(gain.at(-1),false);
assert.equal(mix.speakText({text:'cooldown'}),false);advance(5200);assert(mix.speakText({text:'ready'}));
assert(mix.speakText({text:'repeat',force:true}));staleEnd();staleStart();assert.equal(starts,1);assert.equal(gain.at(-1),true);
[...timers.values()].at(-1)();assert.equal(gain.at(-1),false);assert.equal(mix.speech,null);
assert(mix.speakText({text:'again',force:true}));mix.silenceVoice();assert.equal(mix.speech,null);assert.equal(timers.size,0);
mix.voicePending=true;assert.equal(mix.speakText({text:'wait'}),false);mix.voicePending=false;
assert(mix.speakText({text:'error',force:true}));queue.at(-1).onerror();assert.equal(gain.at(-1),false);
document.hidden=true;assert.equal(mix.speakText({text:'hidden',force:true}),false);
console.log('Audio: mute, unavailable synthesis, shared cooldown, stale tokens, cancellation, errors and timeout recovery passed.');
`,ctx);
