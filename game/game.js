const $=id=>document.getElementById(id);
const SHAPES={
 hat:'<path fill="#ffce43" d="M4 21q0-11 9-13l1-3h5l1 3q8 2 9 13l2 2v2Q17 31 2 25v-3z"/><path d="m13 8 1 8m6-8-1 8M4 22q11 4 24-1"/>',
 box:'<path fill="#e5b375" d="m3 10 13-5 13 5v14l-13 5-13-5z"/><path d="m3 10 13 5 13-5m-13 5v14m-7-21 13 5"/>',
 map:'<path fill="#c5dfbb" d="m3 7 8-3 10 4 8-3v20l-8 3-10-4-8 3z"/><path d="M11 5v19m10-16v19"/>',
 medal:'<path fill="#d47d51" d="m8 4 6 13h5l6-13-7 1-2 5-2-5z"/><circle cx="16" cy="21" r="8" fill="#f2c352"/><path d="m16 17 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#fff0ac" stroke-width="1"/>',
 shovel:'<path fill="#b8884c" d="m10 21 12-15 3 2-12 16z"/><path fill="#efb142" d="m19 6 5-5 7 6-4 5q-3 3-6-1t-2-5z"/><path d="m23 6 2-2 3 3-2 2z" fill="#ffedaa" stroke-width="1"/><path d="m3 21 6-6 8 7-7 8H2z" fill="#91a7a4"/>',
 house:'<path fill="#e9bd83" d="m6 15 10-9 10 9v13H6z"/><path fill="#c9764c" d="M2 15 15 3l15 12-3 4-12-11-10 11z"/><path fill="#699e93" d="M13 28V18h7v10"/>',
 leaf:'<path fill="#90b577" d="M27 4Q6 3 6 16q0 12 12 8Q26 21 27 4z"/><path d="M4 29 22 10"/>',
 wheel:'<circle cx="16" cy="16" r="12" fill="#c1d4cb"/><circle cx="16" cy="16" r="5" fill="#f5c85c"/><path d="m6 9 7 5m13-5-7 5m-3 7v7"/>',
 gem:'<path fill="#8fcfc9" d="m3 12 7-8h12l7 8-13 17z"/><path d="M3 12h26m-19-8 6 25 6-25"/>',
 volume:'<path d="M3 12h6l7-6v20l-7-6H3z" fill="#466957"/><path d="M21 11q5 5 0 10m4-14q8 9 0 18"/>',
 mute:'<path d="M3 12h6l7-6v20l-7-6H3z" fill="#667b71"/><path d="m21 12 8 8m0-8-8 8"/>',
 voice:'<path d="m3 14 6-4v12l-6-4zm12-5q5 7 0 14m5-19q9 12 0 24"/>',
 music:'<path d="M12 23V8l15-4v16M12 12l15-4"/><ellipse cx="8" cy="24" rx="5" ry="3.5" fill="#76a88c"/><ellipse cx="23" cy="21" rx="5" ry="3.5" fill="#76a88c"/>',
 close:'<path d="m8 8 16 16m0-16L8 24"/>',
 arrow:'<path d="M16 3 3 16h8v12h10V16h8z" fill="#456457" stroke-width="1.4"/>'
};
function icon(id){return '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+SHAPES[id]+'</svg>'}
document.querySelectorAll('[data-ico]').forEach(el=>{el.innerHTML=icon(el.dataset.ico)});
$('beaverPortrait').src=ART.beaver;
const state=restore(),field=new WorkField($('world')),mixer=new GameAudio(state.sound);
let level,run,path,selected=null,busyUntil=0,toastTimer=0,winTimer=0,hold=null,holdTimer=0,digTimer=0,digPointer=null;
let known=BADGES.map(b=>b[3](state)>=b[4]),lastScene=-1;
const modal=$('dlg');
const edu=mountEdu({audio:mixer,getLevel:()=>[state.active,level,run.left,run.bag.length],highlight:m=>field.highlightMaterial(m),openDialog:modalBody,closeDialog:()=>modal.close(),notify:toast});
function tone(freq,duration=.13,delay=0){
 if(!state.sound||!mixer.ctx)return;try{const context=mixer.ctx;
 const osc=context.createOscillator(),g=context.createGain(),t=context.currentTime+delay;osc.type='triangle';osc.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.014);g.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(g);g.connect(context.destination);osc.start(t);osc.stop(t+duration+.02)}catch{}
}
function voice(key,automatic=false){if(state.sound)mixer.speak(key,automatic)}
function warmAudio(){mixer.musicEnabled=state.music;mixer.unlock();edu.onAudioReady()}
document.addEventListener('pointerdown',warmAudio,{capture:true});
document.addEventListener('keydown',warmAudio,{capture:true});
function hintVoice(){
 if(finished())return state.active<TOWN_START?'win':'thanks-'+state.active+'-0';
 const ready=options(level,run);if(ready&&(!selected||!path||equal(ready.pos,path.target.pos)))return ready.kind==='site'?buildPrompt():'readyDig';
 if(!path)return 'welcome';
 const d=field.screenDir(path.path[0]??path.face);return (path.path.length?'to':'turn')+(path.target.kind==='site'?'Site':'Pile')+d;
}
function toast(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,1750)}
function save(){persist(state)}
function badgeCheck(){const a=BADGES.map(b=>b[3](state)>=b[4]);const news=BADGES.filter((_,i)=>a[i]&&!known[i]);known=a;if(news.length){toast('获得徽章 · '+news.map(b=>b[0]).join('、'));tone(784,.12,.15)}}
function buildPrompt(){return state.active>=TOWN_START?'town-ready':'readyBuild'}
function finished(){return run.built===total(level)}
function allowed(id){return integer(id,LEVELS.length-1)&&(id===0||id===TOWN_START||id>=WONDERS_START||THEME_STARTS.includes(id)||state.wins[id-1]>0||state.wins[id]>0)}
function update(){
 run=state.runs[state.active];level=geometry(state.active,run.round);path=finished()?null:guidance(level,run,selected);
 if(lastScene!==state.active){$('field').style.backgroundImage='url("'+ART['map'+state.active]+'")';$('homeIcon').src=ART['home'+state.active];lastScene=state.active}
 $('region').textContent='第 '+(state.active+1)+' 关 · '+level.env;$('houseName').textContent=level.home;
 $('delivered').textContent=run.built+' / '+total(level);$('track').style.width=100*run.built/total(level)+'%';
 $('cargo').innerHTML=Array.from({length:level.capacity},(_,i)=>i<run.bag.length?'<span class="slot full"><img alt="'+MATERIALS[run.bag[i]]+'" src="'+ART['soil'+run.bag[i]]+'"></span>':'<span class="slot" aria-label="空位"></span>').join('');
 $('countMedal').textContent=BADGES.filter(b=>b[3](state)>=b[4]).length;$('sound').innerHTML='<i>'+icon(state.sound?'volume':'mute')+'</i>';$('sound').setAttribute('aria-label',state.sound?'关闭语音和音效':'打开语音和音效');$('sound').setAttribute('aria-pressed',String(state.sound));$('music').setAttribute('aria-pressed',String(state.music));$('music').setAttribute('aria-label',state.music?'关闭配乐':'打开配乐');
 const ready=options(level,run),atGoal=ready&&(!selected||!path||equal(ready.pos,path.target.pos)),isSite=ready?ready.kind==='site':path?.target.kind==='site';
 const next=path?field.screenDir(path.path[0]??path.face):null;
 const name=path?.target.kind==='site'?'地基':path?.target.kind==='pile'?MATERIALS[level.piles[path.target.i][2]]:'土堆';
 $('action').className=(ready?'ready ':'')+(isSite||finished()?'build':'');
 $('toolIcon').innerHTML=icon(finished()?'medal':isSite?'house':'shovel');
 $('actText').textContent=finished()?'已完工':isSite?(state.active>=TOWN_START?'卸土建造':'盖房子'):'挖一铲';
 $('actSub').textContent=finished()?'看完工建筑':ready?(isSite?'卸下 '+run.bag.length+' 铲土':'按住可以连挖'):'先对准'+name;
 $('hint').textContent=finished()?level.home+'盖好啦！':atGoal?(isSite?'到啦！把这车土卸下来吧。':'对准啦！点挖一铲。'):(run.bag.length===level.capacity?'满载啦，':'')+'向'+ARROWS[next]+(path?.path.length?'开，去'+name+'。':'转，对准'+name+'。');
 for(const el of $('pad').children)el.classList.toggle('next',!atGoal&&next===+el.dataset.dir&&!finished());
 field.set(state.active,level,run,path);updateEggSpot();
}
function drive(screenDir){
 if(modal.open||performance.now()<busyUntil||finished())return false;
 const before=options(level,run);const old=[...run.pos],d=field.logicDir(screenDir);const moved=navigate(level,run,d);
 if(moved){state.stats.steps++;field.step(old,run.pos)}else{
  const aimed=options(level,run);if(aimed)selected=null;
  if(!aimed&&inside(plus(old,d))&&plus(old,d)[0]===level.water&&!bridgeRows(level,run).includes(plus(old,d)[1])){toast('从木桥过河');voice('bridge',true)}
 }
 badgeCheck();update();save();const now=options(level,run);if(now&&!before&&!edu.coachesWork)voice(now.kind==='site'?buildPrompt():'readyDig',true);return moved;
}
function act(){
 if(modal.open||performance.now()<busyUntil)return;if(finished()){showWin();return}
 const a=options(level,run);
 if(!a){const msg=$('hint').textContent;toast(msg);voice(hintVoice());return}
 stopHold();selected=null;const e=workAt(state,state.active);busyUntil=performance.now()+615;
 if(e.kind==='pile'){tone(190,.11);tone(470,.12,.18);if(!run.left[e.i])toast('这个土堆挖完啦！')}
 else{tone(392,.12);tone(523,.16,.11);tone(659,.16,.21);toast('送到 '+e.amount+' 铲土')}
 field.work(e);badgeCheck();update();save();
 if(e.kind==='pile')edu.onDig(e.material,run.bag.length,level.capacity,run.left.reduce((a,b)=>a+b,0));
 else edu.onUnload(e.amount,run.built-e.amount,run.built,total(level));
 if(finished()){
  if(!mixer.speech){if(state.active<TOWN_START)voice('win');else mixer.silenceVoice()}
  const id=state.active;
  function celebrate(){
   if(state.active!==id||!finished()||modal.open)return;
   if(mixer.speech){winTimer=setTimeout(celebrate,180);return}
   showWin();
  }
  winTimer=setTimeout(celebrate,770);
 }else if(e.kind==='site'){
  if(level.shortcut!==undefined&&run.built===e.amount){if(!mixer.speech)voice('shortcut-open');toast('新桥通车啦！绿色桥面可以走近路')}
  else if(state.active>=FRIENDS_START&&run.built===e.amount&&!state.stickers.includes(state.active)){if(!mixer.speech)voice('egg-found');toast('发现彩蛋 · 点点发光的'+FRIENDS[state.active-FRIENDS_START].prop)}
  else voice('unload',true);
 }else if(run.bag.length===level.capacity)voice('full',true);else if(!run.left[e.i])voice('empty',true);
}
function stopHold(){clearTimeout(holdTimer);hold=null;for(const el of $('pad').children)el.classList.remove('held')}
function startHold(el,pointer){
 stopHold();if(modal.open||performance.now()<busyUntil||finished())return;
 hold={el,pointer};el.classList.add('held');const d=+el.dataset.dir;
 function repeat(){if(!hold||hold.el!==el)return;if(!drive(d)){stopHold();return}holdTimer=setTimeout(repeat,230)}
 drive(d);holdTimer=setTimeout(repeat,420)
}
for(const el of $('pad').children){
 el.innerHTML='<span class="dir" style="transform:rotate('+(+el.dataset.dir*90)+'deg)">'+icon('arrow')+'</span>';
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);startHold(el,e.pointerId)};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(hold?.pointer===e.pointerId)stopHold()};
 el.onclick=e=>{if(e.detail===0)drive(+el.dataset.dir)}
}
let touch=null;
$('world').onpointerdown=e=>{if(modal.open)return;touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};$('world').setPointerCapture(e.pointerId)};
$('world').onpointermove=e=>{if(!touch||touch.id!==e.pointerId)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
 if(Math.max(Math.abs(dx),Math.abs(dy))<Math.max(26,field.unit*.45))return;
 drive(Math.abs(dx)>Math.abs(dy)?(dx<0?3:1):(dy<0?0:2));touch.x=e.clientX;touch.y=e.clientY;touch.moved=true};
$('world').onpointerup=e=>{
 if(!touch||touch.id!==e.pointerId)return;
 if(!touch.moved&&!finished()){const b=$('world').getBoundingClientRect(),cell=field.cellAt(e.clientX-b.left,e.clientY-b.top);
  if(equal(cell,level.site)){if(run.bag.length)selected={kind:'site'};else toast('先挖土，再送到橙旗地基')}
  else {const i=level.piles.findIndex((p,i)=>equal(p,cell)&&run.left[i]);if(i>=0){if(run.bag.length<level.capacity)selected={kind:'pile',i};else toast('运土箱满啦，先去盖房子')}}
  update();
 }touch=null;
};$('world').onpointercancel=()=>touch=null;
function stopDig(){clearTimeout(digTimer);digPointer=null}
$('action').onpointerdown=e=>{
 e.preventDefault();if(digPointer!==null||modal.open)return;
 const aimBefore=options(level,run);$('action').setPointerCapture(e.pointerId);digPointer=e.pointerId;act();
 if(aimBefore?.kind!=='pile')return;
 function again(){const next=options(level,run);if(digPointer!==e.pointerId||modal.open||next?.kind!=='pile'||next.i!==aimBefore.i){stopDig();return}act();digTimer=setTimeout(again,715)}
 digTimer=setTimeout(again,790)
};
$('action').onpointerup=$('action').onpointercancel=$('action').onlostpointercapture=e=>{if(e.pointerId===digPointer)stopDig()};
$('action').onclick=e=>{if(e.detail===0)act()};
$('guide').onclick=()=>{if(!state.sound){toast($('hint').textContent);return}voice(hintVoice())};
$('sound').onclick=()=>{if(state.sound)mixer.silenceVoice();state.sound=!state.sound;mixer.soundOn=state.sound;if(state.sound)tone(554,.13);save();update()};
$('music').onclick=()=>{state.music=!state.music;mixer.setMusic(state.music);update();save();toast(state.music?'配乐已开启':'配乐已关闭')};
const keys={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3};
window.addEventListener('keydown',e=>{if(modal.open)return;
 if(e.key in keys){e.preventDefault();if(!e.repeat)startHold(document.querySelector('[data-dir="'+keys[e.key]+'"]'),'key'+e.key)}
 else if(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)act()}
});
window.addEventListener('keyup',e=>{if(hold?.pointer==='key'+e.key)stopHold()});
window.addEventListener('blur',endInput);
function endInput(){stopHold();stopDig();touch=null}
document.addEventListener('visibilitychange',()=>{endInput();if(document.hidden){save();mixer.pause()}else{field.wake();if(mixer.ctx)warmAudio()}});
window.addEventListener('pagehide',()=>{endInput();mixer.pause();save()});
function modalBody(title,html){edu.closeQuiz();cancelThanks();endInput();clearTimeout(winTimer);$('dt').textContent=title;$('dc').innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function selectLevel(id,replay=false){
 if(!allowed(id))return;
 cancelThanks();
 if(replay&&state.runs[id].built===total(LEVELS[id]))state.runs[id]=newRun(id,state.runs[id].round+1);
 selected=null;busyUntil=0;state.active=id;modal.close();update();save();edu.onLevelEnter(id,level,run.left,run.bag.length);if(finished())showWin();else {toast(level.env+' · '+level.home);voice('new',true)}
}
function showMaps(chapter=state.active>=WONDERS_START?'wonders':state.active>=FRIENDS_START?'park':state.active>=TOWN_START?'town':'nature',group){
 const park=chapter==='park',town=chapter==='town',wonders=chapter==='wonders';
 if(group===undefined)group=park&&state.active>=FRIENDS_START?THEME_STARTS.filter(i=>i<=state.active).at(-1):FRIENDS_START;
 const start=wonders?WONDERS_START:park?group:town?TOWN_START:0,end=wonders?LEVELS.length:park?(THEME_STARTS.find(i=>i>group)??WONDERS_START):town?FRIENDS_START:TOWN_START;
 const list=LEVELS.slice(start,end).map((l,j)=>{const i=start+j,unlocked=allowed(i),current=state.active===i,done=state.runs[i].built===total(l);
  const status=unlocked?(done?'已完工':state.wins[i]?'再次施工':current?'施工中':state.runs[i].built?'继续施工':'可以开工'):'完成上一关解锁';
  return '<button class="postcard '+(unlocked?'':'locked ')+(current?'current':'')+'" data-level="'+i+'" aria-disabled="'+!unlocked+'"><div class="pic" style="background-image:url('+ART['map'+i]+')"><img src="'+ART['home'+i]+'" alt=""></div><div class="label"><strong>'+(i+1)+' · '+(town||park||wonders?l.home:l.env)+'</strong><small>'+(town||park||wonders?l.env:l.home)+' · '+status+'</small></div></button>'
 }).join('');
 const tabs='<div class="chapters" aria-label="工地篇章">'+[['nature','自然探险'],['town','小镇建设'],['park','伙伴乐园'],['wonders','奇境工程']].map(([key,name])=>'<button id="'+key+'Map" aria-pressed="'+(chapter===key)+'">'+name+'</button>').join('')+'</div>';
 const themes=park?'<div id="parkSelect">'+THEME_STARTS.map((i,n)=>{const item=FRIENDS[i-FRIENDS_START],[tint,ink]=FRIEND_COLORS[item.who],end=(THEME_STARTS[n+1]??WONDERS_START);return '<button class="friend-pass" data-theme="'+i+'" aria-pressed="'+(group===i)+'" style="--tint:'+tint+';--ink:'+ink+'">'+pupFigure(item.who)+'<span><b>'+item.theme+'</b><small>第 '+(i+1)+'–'+end+' 关</small></span></button>'}).join('')+'</div>':'';
 modalBody('工地地图',tabs+themes+'<div class="cards">'+list+'</div><p class="modalNote" id="mapNote">'+(wonders?'十个工地都可以直接开工，选一座你想盖的建筑吧！':park?'选一位伙伴开工，卸下第一车土就能找彩蛋。':'完工的工地可以重新开工，土堆和地基会换位置。')+'</p>');
 for(const name of ['nature','town','park','wonders'])$(name+'Map').onclick=()=>showMaps(name);
 for(const el of $('dc').querySelectorAll('[data-theme]'))el.onclick=()=>showMaps('park',Number(el.dataset.theme));
 $('dc').querySelectorAll('[data-level]').forEach(el=>el.onclick=()=>{const i=+el.dataset.level;if(!allowed(i)){$('mapNote').textContent='先完成'+LEVELS[i-1].home+'，就能来这里开工。';return}selectLevel(i)});
}
function showBadges(){const list=BADGES.map(([title,ico,desc,val,goal])=>{const n=Math.min(val(state),goal);return '<div class="award '+(n===goal?'got':'')+'"><span class="coin">'+icon(ico)+'</span><b>'+title+'</b><small>'+desc+'</small><small>'+n+' / '+goal+'</small></div>'}).join('');
 modalBody('我的徽章 · '+known.filter(Boolean).length+' / '+BADGES.length,'<div class="chapters"><button aria-pressed="true">我的徽章</button><button id="stickerTab">彩蛋贴纸册 · '+state.stickers.length+'/'+FRIENDS.length+'</button></div><div class="awards">'+list+'</div>');$('stickerTab').onclick=()=>stickerBook()}
function openEgg(id,origin='field'){
 const play=()=>playEgg(id,origin);
 if(!edu.challenge('egg',id,state.runs[id].round,LEVELS[id],play))play();
}
function showWin(){
 const i=state.active,hasNext=i+1<LEVELS.length,next=hasNext?'下一站 · '+LEVELS[i+1].home:'回到奇境工程';
 if(i>=TOWN_START)townWin(i,next);
 else modalBody('工地完工！','<div class="win"><img src="'+ART['home'+i]+'" alt="'+level.home+'"><h3>'+level.home+'盖好啦！</h3><p>你和栗栗运来了 '+total(level)+' 铲材料。</p><div class="buttons"><button class="secondary" id="replay">再盖一座</button><button class="primary" id="next">'+next+'</button></div></div>');
 if(i>=FRIENDS_START&&!state.stickers.includes(i)){const el=document.createElement('button');el.className='missed-egg';el.textContent='找找本关的彩蛋 '+FRIENDS[i-FRIENDS_START].prop;el.onclick=()=>openEgg(i,'win');$('dc').append(el)}
 edu.winButton($('dc'),i,run.round,level,showWin);
 $('replay').onclick=()=>selectLevel(i,true);$('next').onclick=()=>hasNext?selectLevel(i+1):showMaps('wonders');
}
$('eggSpot').onclick=()=>openEgg(state.active);$('maps').onclick=()=>showMaps();$('medals').onclick=showBadges;$('close').onclick=()=>modal.close();
function resumeFieldAfterDialog(){
 if(modal.open)return;
 cancelThanks();if($('eggBoard'))mixer.silenceVoice();
 update();field.wake();
}
modal.addEventListener('close',resumeFieldAfterDialog);
new ResizeObserver(()=>{field.resize();update()}).observe($('field'));
update();field.resize();save();edu.onLevelEnter(state.active,level,run.left,run.bag.length);
