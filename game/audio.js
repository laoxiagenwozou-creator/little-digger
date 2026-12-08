// User gestures unlock the mixer; the game ships with all recorded prompts and music.
class GameAudio {
 constructor(){this.ctx=null;this.buffers=new Map();this.musicSource=null;this.voiceSource=null;this.voiceToken=0;this.musicToken=0;this.offset=0;this.musicEnabled=false;this.active=false;this.lastAuto=-Infinity}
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
   const s=this.ctx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(this.musicGain);this.musicSource=s;this.started=this.ctx.currentTime;this.offset%=buf.duration;s.start(0,this.offset);this.duck(!!this.voiceSource)
  }).catch(()=>{if(token===this.musicToken)this.musicPending=false})
 }
 stopMusic(){this.musicToken++;this.musicPending=false;if(this.musicSource){this.offset=(this.offset+this.ctx.currentTime-this.started)%this.musicSource.buffer.duration;this.musicSource.stop();this.musicSource.disconnect();this.musicSource=null}}
 silenceVoice(){this.voiceToken++;if(this.voiceSource){this.voiceSource.onended=null;this.voiceSource.stop();this.voiceSource.disconnect();this.voiceSource=null}this.duck(false)}
 async speak(key,automatic=false){
  if(!this.ctx||!this.active||document.hidden||!SOUND_DATA[key])return;
  if(automatic&&(this.voiceSource||performance.now()-this.lastAuto<5200))return;
  this.silenceVoice();const token=this.voiceToken;
  try{const buf=await this.buffer(key);if(token!==this.voiceToken||document.hidden)return;
   const source=this.ctx.createBufferSource();source.buffer=buf;source.connect(this.ctx.destination);this.voiceSource=source;this.duck(true);this.lastAuto=performance.now();
   source.onended=()=>{if(this.voiceSource===source){this.voiceSource=null;this.duck(false)}source.disconnect()};source.start()
  }catch{}
 }
 pause(){this.active=false;this.silenceVoice();this.stopMusic();if(this.ctx)this.ctx.suspend().catch(()=>{})}
}
