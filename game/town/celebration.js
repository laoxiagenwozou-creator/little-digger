let ceremony=null;
function cancelThanks(){
 if(!ceremony)return;
 clearTimeout(ceremony.timer);ceremony=null;mixer.silenceVoice();
}
function cueThanks(index){
 const c=ceremony;if(!c||!modal.open||document.hidden)return;
 const [who,text]=c.story.lines[index],key='thanks-'+c.level+'-'+index;
 c.line=index;
 $('speaker').textContent=PUPS[who].name;$('thankText').textContent=text;
 $('greeting').style.setProperty('--speaker-color',PUPS[who].dark);
 $('cast').querySelectorAll('.pup').forEach(el=>el.classList.toggle('speaking',el.dataset.pup===who));
 voice(key);
 if(index+1<c.story.lines.length)c.timer=setTimeout(()=>{if(ceremony===c)cueThanks(index+1)},DURATIONS[key]*1000+380);
}
function startThanks(id){
 cancelThanks();const story=STORIES[id-TOWN_START],c={level:id,story,line:0,timer:0};ceremony=c;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('cast').innerHTML=story.team.map((who,i)=>{
  const x=story.team.length===1?69:story.team.length===2?[30,71][i]:[12,31,51,71,89][i];
  const delay=reduced?0:i*.16;
  return `<div class="pup" role="img" aria-label="${PUPS[who].name}跑来挥爪" data-pup="${who}" style="--end-x:${x}%;--end-y:${i%2?91:94}%;--delay:${delay}s;--from-x:${story.team.length===1?39:50}%"><div class="pup-shadow"></div><div class="pup-run">${pupFigure(who)}</div><span class="pup-name">${PUPS[who].name}</span></div>`
 }).join('');
 for(const el of $('cast').children){
  if(reduced)el.classList.add('arrived');
  el.addEventListener('animationend',e=>{if(e.animationName==='run-from-door')el.classList.add('arrived')})
 }
 const first=story.lines[0];$('speaker').textContent=PUPS[first[0]].name;$('thankText').textContent=first[1];
 c.timer=setTimeout(()=>{if(ceremony===c)cueThanks(0)},reduced?40:1150);
}
function townWin(id,next){
 const story=STORIES[id-TOWN_START],large=story.team.length>2;
 modalBody(level.home+'完工啦！',`<section class="finish-stage ${large?'whole-team':''} ${story.team.length===1?'solo':''}" style="background-image:url('${ART['map'+id]}')"><img class="finished-building" alt="${level.home}" src="${ART['home'+id]}"><div id="cast"></div></section>
 <div id="greeting" aria-live="polite"><strong id="speaker"></strong><b id="thankText"></b><button id="encore" class="encore" aria-label="再看一次感谢动画">${icon('voice')}</button></div>
 <div class="buttons"><button class="secondary" id="replay">重玩本关</button><button class="primary" id="next">${next}</button></div>`);
 $('encore').onclick=()=>startThanks(id);startThanks(id);
}
document.addEventListener('visibilitychange',()=>{
 if(!ceremony)return;if(document.hidden)clearTimeout(ceremony.timer);else cueThanks(ceremony.line)
});
