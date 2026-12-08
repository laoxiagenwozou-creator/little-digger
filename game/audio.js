// User gestures unlock the mixer; the game ships with all recorded prompts and music.
class GameAudio {
 constructor(soundOn=true){this.soundOn=soundOn;this.hasEduAudio=typeof SOUND_DATA!=='undefined' && Object.keys(SOUND_DATA).some(k=>k.startsWith('edu-'));this.speech=null;this.voicePending=false;this.ctx=null;this.buffers=new Map();this.musicSource=null;this.voiceSource=null;this.voiceToken=0;this.musicToken=0;this.offset=0;this.musicEnabled=false;this.active=false;this.lastAuto=-Infinity}
 unlock(){try{if(!this.ctx){this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.musicGain=this.ctx.createGain();this.musicGain.gain.value=.37;this.musicGain.connect(this.ctx.destination)}if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});this.active=true;this.syncMusic()}catch{}}
 buffer(key){
  if(!this.buffers.has(key)){
   const text=atob(SOUND_DATA[key]),bytes=new Uint8Array(text.length);
   for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
   const request=this.ctx.decodeAudioData(bytes.buffer).catch(e=>{this.buffers.delete(key);throw e});this.buffers.set(key,request)
  }
  return this.buffers.get(key);
 }
 duck(on){if(!this.ctx)return;const t=this.ctx.currentTime,g=this.musicGain.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(on?.085:.37,t,on?.035:.18)}
 setMusic(enabled){this.musicEnabled=enabled;this.syncMusic()}
 syncMusic(){
  if(!this.ctx||!this.active||!this.musicEnabled||document.hidden){this.stopMusic();return}
  if(this.musicSource||this.musicPending)return;
  const token=++this.musicToken;this.musicPending=true;this.buffer('music').then(buf=>{
   if(token!==this.musicToken)return;this.musicPending=false;if(!this.active||document.hidden||!this.musicEnabled)return;
   const s=this.ctx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(this.musicGain);this.musicSource=s;this.started=this.ctx.currentTime;this.offset%=buf.duration;s.start(0,this.offset);this.duck(!!this.voiceSource||!!this.speech)
  }).catch(()=>{if(token===this.musicToken)this.musicPending=false})
 }
 stopMusic(){this.musicToken++;this.musicPending=false;if(this.musicSource){this.offset=(this.offset+this.ctx.currentTime-this.started)%this.musicSource.buffer.duration;this.musicSource.stop();this.musicSource.disconnect();this.musicSource=null}}
 silenceVoice(){this.stopSpeech();this.voiceToken++;this.voicePending=false;if(this.voiceSource){this.voiceSource.onended=null;this.voiceSource.stop();this.voiceSource.disconnect();this.voiceSource=null}this.duck(false)}
 async speak(key,automatic=false){
  if(!this.ctx||!this.active||document.hidden||!SOUND_DATA[key])return;
  if(automatic&&(this.speech||this.voiceSource||performance.now()-this.lastAuto<5200))return;
  this.silenceVoice();const token=this.voiceToken;this.voicePending=true;
  try{const buf=await this.buffer(key);if(token!==this.voiceToken||document.hidden)return;
   const source=this.ctx.createBufferSource();source.buffer=buf;source.connect(this.ctx.destination);this.voiceSource=source;this.duck(true);this.lastAuto=performance.now();
   source.onended=()=>{if(this.voiceSource===source){this.voiceSource=null;this.duck(false)}source.disconnect()};source.start()
  }catch{}finally{if(token===this.voiceToken)this.voicePending=false}
 }
 get canSpeakText(){return this.hasEduAudio || Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance)}
 stopSpeech(){
  const speech=this.speech;
  if(!speech)return;
  this.speech=null;this.voiceToken++;clearTimeout(speech.timer);
  speech.cancel?.();this.duck(false);
 }
 speakText({text,lang='en-US',rate=.88,pitch=1.08,force=false,audioKey=null,onStart}){
  if(!this.soundOn||!this.active||document.hidden||!text)return false;
  if(!force&&(this.voicePending||this.voiceSource||this.speech||performance.now()-this.lastAuto<5200))return false;
  const keys=Array.isArray(audioKey)?audioKey:audioKey?[audioKey]:[];
  const recorded=keys.length && keys.every(key=>Object.hasOwn(SOUND_DATA,key));
  const synth=window.speechSynthesis,Utterance=window.SpeechSynthesisUtterance;
  if(!recorded && !(synth && Utterance))return false;
  this.silenceVoice();
  const token=this.voiceToken,speech=this.speech={};
  const current=()=>this.voiceToken===token && this.speech===speech;
  const finish=()=>{
   if(!current())return;
   clearTimeout(speech.timer);this.speech=null;this.duck(false);
  };
  const watchdog=ms=>{
   clearTimeout(speech.timer);
   speech.timer=setTimeout(()=>{if(current())this.stopSpeech()},ms);
  };
  const accepted=()=>{if(!force)this.lastAuto=performance.now()};
  const synthesize=()=>{
   if(!synth||!Utterance||!this.soundOn||!this.active||document.hidden){finish();return false}
   try{
    const u=new Utterance(text);
    u.lang=lang;u.rate=rate;u.pitch=pitch;
    const local=synth.getVoices().filter(v=>v.localService!==false);
    const tag=lang.toLowerCase(),base=tag.split('-')[0];
    const matches=local.filter(v=>v.lang.replace(/_/g,'-').toLowerCase()===tag);
    const voice=matches.find(v=>/premium|enhanced|natural|tingting|samantha/i.test(v.name))||
      matches[0]||local.find(v=>v.lang.split(/[-_]/)[0].toLowerCase()===base);
    if(voice)u.voice=voice;
    u.onend=u.onerror=finish;
    u.onstart=()=>{if(current()){u.onstart=null;onStart?.()}};
    speech.cancel=()=>{
     u.onstart=u.onend=u.onerror=null;
     try{synth.cancel()}catch{}
    };
    this.duck(true);watchdog(8000);synth.speak(u);accepted();return true;
   }catch{this.stopSpeech();return false}
  };
  if(!recorded)return synthesize();

  // Decode the whole phrase before scheduling any part: a missing or bad clip falls back as a unit.
  const sources=[];
  speech.cancel=()=>{
   for(const src of sources){src.onended=null;try{src.stop()}catch{}src.disconnect()}
  };
  watchdog(8000);
  Promise.all(keys.map(async key=>this.buffer(key))).then(buffers=>{
   if(!current())return;
   if(!this.soundOn||!this.active||document.hidden){this.stopSpeech();return}
   let at=this.ctx.currentTime;
   for(const buffer of buffers){
    const src=this.ctx.createBufferSource();sources.push(src);
    src.buffer=buffer;src.connect(this.ctx.destination);
    const last=sources.length===buffers.length;
    src.onended=()=>{src.disconnect();if(last)finish()};
    src.start(at);at+=buffer.duration;
   }
   this.duck(true);watchdog(Math.max(8000,(at-this.ctx.currentTime+1)*1000));accepted();onStart?.();
  }).catch(()=>{
   if(!current())return;
   speech.cancel();speech.cancel=null;synthesize();
  });
  return true;
 }
 pause(){this.active=false;this.silenceVoice();this.stopMusic();if(this.ctx)this.ctx.suspend().catch(()=>{})}
}
