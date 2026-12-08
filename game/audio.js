// User gestures unlock the mixer; the game ships with all recorded prompts and music.
class GameAudio {
 constructor(soundOn=true){this.soundOn=soundOn;this.speech=null;this.voicePending=false;this.ctx=null;this.buffers=new Map();this.musicSource=null;this.voiceSource=null;this.voiceToken=0;this.musicToken=0;this.offset=0;this.musicEnabled=false;this.active=false;this.lastAuto=-Infinity}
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
 get canSpeakText(){return Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance)}
 stopSpeech(){
  const speech=this.speech;
  if(!speech)return;
  this.speech=null;
  this.voiceToken++;
  clearTimeout(speech.timer);
  speech.utterance.onstart=speech.utterance.onend=speech.utterance.onerror=null;
  try{speech.synth.cancel()}catch{}
  this.duck(false);
 }
 speakText({text,lang='en-US',rate=.88,pitch=1.08,force=false,onStart}){
  if(!this.soundOn||!this.active||document.hidden||!text)return false;
  try{
   const synth=window.speechSynthesis,Utterance=window.SpeechSynthesisUtterance;
   if(!synth||!Utterance)return false;
   if(!force&&(this.voicePending||this.voiceSource||this.speech||performance.now()-this.lastAuto<5200))return false;
   const u=new Utterance(text);
   u.lang=lang;u.rate=rate;u.pitch=pitch;
   // Prefer an installed voice. Some WebKit versions populate this list only after first use.
   const local=synth.getVoices().filter(v=>v.localService!==false);
   const tag=lang.toLowerCase(),base=tag.split('-')[0];
   const matches=local.filter(v=>v.lang.replace(/_/g,'-').toLowerCase()===tag);
   const voice=matches.find(v=>/premium|enhanced|natural|tingting|samantha/i.test(v.name))||
     matches[0]||local.find(v=>v.lang.split(/[-_]/)[0].toLowerCase()===base);
   if(voice)u.voice=voice;
   this.silenceVoice();
   const token=this.voiceToken;
   const finish=()=>{
    if(token!==this.voiceToken||!this.speech)return;
    clearTimeout(this.speech.timer);this.speech=null;this.duck(false);
   };
   u.onend=u.onerror=finish;
   u.onstart=()=>{if(token===this.voiceToken&&this.speech){u.onstart=null;onStart?.()}};
   this.speech={synth,utterance:u,timer:setTimeout(()=>{if(token===this.voiceToken)this.stopSpeech()},8000)};
   this.duck(true);
   synth.speak(u);
   if(!force)this.lastAuto=performance.now();
   return true;
  }catch{this.stopSpeech();return false}
 }
 pause(){this.active=false;this.silenceVoice();this.stopMusic();if(this.ctx)this.ctx.suspend().catch(()=>{})}
}
