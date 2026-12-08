const FRIEND_COLORS={
 redpanda:['#f7e4bd','#785139'],kingfisher:['#d9edff','#315d88'],
 squirrel:['#fce4c8','#814b28'],hedgehog:['#ffe0e6','#914361'],
 penguin:['#c9eef0','#21657b']
};
function stickerMark(id){
 if(id>=WONDERS_START)return FRIENDS[id-FRIENDS_START].mark;
 if(id===24)return '<svg viewBox="0 0 64 64" width="1.1em" height="1.1em" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round"><path d="M36 12l3-7 3 7 6 1-2 5 6 2-3 6 3 5-4 2q5 13-6 20-8 6-15 1-6-5-2-11 4-4 8 0 2 3-1 5 6 2 7-5 0-5-6-10l-4-8-7 3-6-4 2-5 7 1q0-10 11-8z" fill="#ffbd62" stroke="#a05c43" stroke-width="2.3"/><path d="m43 29 7-1-3 8-4-1m-11-14 7 4m-5 1 6 4m-4 1 5 4" stroke="#e58155" fill="none" stroke-width="2"/><circle cx="33" cy="17" r="2.2" fill="#394c52"/></g></svg>';
 return ['🎈','🐸','🍦','🐞','🪷','💌','🥾','🪁','','🐋'][id-FRIENDS_START];
}
function updateEggSpot(){
 const spot=$('eggSpot'),item=FRIENDS[state.active-FRIENDS_START];
 spot.hidden=!item||!run.built||state.stickers.includes(state.active);
 if(spot.hidden||!field.w)return;
 const p=field.P(...level.egg);
 spot.style.left=p.x+'px';spot.style.top=p.y+'px';spot.textContent=item.prop;
 spot.setAttribute('aria-label','找彩蛋 · '+item.egg);
}
function stickerBook(wonders=state.active>=WONDERS_START){
 const offset=wonders?WONDERS_START-FRIENDS_START:0;
 const cards=FRIENDS.slice(offset,wonders?FRIENDS.length:WONDERS_START-FRIENDS_START).map((item,i)=>{const j=offset+i;
  const owned=state.stickers.includes(FRIENDS_START+j),color=FRIEND_COLORS[item.who];
  return `<button class="sticker-card" data-sticker="${j}" aria-disabled="${!owned}" style="--tint:${color[0]};--ink:${color[1]}"><span class="sticker-seal">${owned?stickerMark(j+FRIENDS_START):'✧'}</span><strong>${owned?item.sticker:item.theme}</strong><small>第 ${j+17} 关 · ${owned?'再玩一次':'等你来找'}</small></button>`
 }).join('');
 modalBody('彩蛋贴纸册 · '+state.stickers.length+' / '+FRIENDS.length,'<div class="chapters"><button id="backBadges">我的徽章</button><button aria-pressed="true">彩蛋贴纸册</button></div><div class="chapters book-pages"><button id="parkPage" aria-pressed="'+!wonders+'">伙伴乐园</button><button id="wonderPage" aria-pressed="'+wonders+'">奇境工程</button></div><div class="sticker-grid">'+cards+'</div><p id="bookHint" class="modalNote">到工地卸下第一车土，再点闪光的小东西。</p>');
 $('backBadges').onclick=showBadges;$('parkPage').onclick=()=>stickerBook(false);$('wonderPage').onclick=()=>stickerBook(true);
 for(const el of $('dc').querySelectorAll('[data-sticker]'))el.onclick=()=>{
  const id=FRIENDS_START+Number(el.dataset.sticker);
  if(state.stickers.includes(id))openEgg(id,'book');else $('bookHint').textContent='去第 '+(id+1)+' 关「'+LEVELS[id].home+'」找找看。'
 };
}
function openEgg(id,origin='field'){
 const item=FRIENDS[id-FRIENDS_START],game=item.game,[tint,ink]=FRIEND_COLORS[item.who];
 let hits=0,mailInHand=false,choices=[],used=[];
 modalBody(item.egg,`<div class="egg-game" style="--tint:${tint};--ink:${ink}"><div class="egg-guide"><div class="friend-portrait">${pupFigure(item.who)}</div><div><small>${item.theme===PUPS[item.who].name?item.theme:item.theme+' · '+PUPS[item.who].name}</small><strong>${item.ask}</strong></div><button class="encore" id="eggListen" aria-label="再听一次">${icon('voice')}</button></div><div id="eggBoard" style="background-image:linear-gradient(#fffbec30,#fff8df27),url('${ART['map'+id]}')"></div><div class="egg-progress" id="eggSteps" aria-live="polite"></div></div>`);
 const board=$('eggBoard'),progress=$('eggSteps');
 function object(mark,x,y,label,fn,cls=''){
  const el=document.createElement(fn?'button':'span');el.className='play-object '+cls;el.style.left=x+'%';el.style.top=y+'%';el.textContent=mark;
  if(fn){el.type='button';el.setAttribute('aria-label',label);el.onclick=fn}
  else el.setAttribute('aria-hidden','true');
  board.append(el);return el;
 }
 const say=()=>voice('egg-'+id);$('eggListen').onclick=say;say();
 function finish(){
  if(!state.stickers.includes(id)){state.stickers.push(id);save()}
  updateEggSpot();voice('egg-sticker');
  board.innerHTML='<div class="sticker-prize"><span class="sticker-seal">'+stickerMark(id)+'</span><b>'+item.sticker+'</b></div>';
  progress.innerHTML=(id>=WONDERS_START?'<span class="mini-stamp" aria-label="获得贴纸">'+item.mark+'</span>':'')+'<strong>'+item.result+'</strong><button id="eggDone" class="primary">'+(origin==='book'?'回到贴纸册':origin==='win'?'回到完工庆祝':'继续开工')+'</button>';
  $('eggDone').onclick=()=>{mixer.silenceVoice();if(origin==='book')stickerBook(id>=WONDERS_START);else if(origin==='win')showWin();else modal.close()};
 }
 function hit(n=0){
  tone(([392,494,659])[hits],.21);hits++;choices.push(n);
  if(hits===3){finish();if(id>=WONDERS_START)drawWonder(board,item,hits,choices,hit)}else draw();
 }
 function draw(){
  board.replaceChildren();progress.innerHTML='<span class="egg-dots">'+[0,1,2].map(i=>i<hits?'●':'○').join('　')+'</span><span>'+hits+' / 3</span>';
  if(id>=WONDERS_START){drawWonder(board,item,hits,choices,hit);return}
  const pal=document.createElement('span');pal.className='egg-pal';pal.innerHTML=pupFigure(item.who);pal.setAttribute('aria-hidden','true');
  if(game==='mud'&&used.length){const last=used.at(-1);pal.classList.add('jumping');pal.style.left=([23,50,77][last]-5)+'%';pal.style.bottom=(100-[58,39,62][last])+'%'}
  board.append(pal);
  const trio=[23,50,77],act=(mark,x,y,label,fn,cls='')=>object(mark,x,y,label,fn,'target '+cls);
  if(game==='balloon'){
   const p=[[32,66],[63,46],[46,29]][hits];act('🎈',...p,'颠气球',()=>hit(),'bob balloon');
  }else if(game==='creek'){
   const stones=[19,47,75];stones.forEach((x,i)=>{
    object('🪨',x,66-i*10);if(i===hits)act('🐾',x,59-i*10,'跳到亮石头',()=>hit(),'glow');});
   object('🐸',hits?stones[hits-1]:7,hits?43-(hits-1)*10:68);
  }else if(game==='scoops'){
   object('🍦',27,70);choices.forEach((n,i)=>object(['🟠','🟣','🟢'][n],27,54-i*13,undefined,null,'scoop'));
   ['🍊','🍇','🍈'].forEach((m,i)=>act(m,56+i*15,59,'选'+['橙子','葡萄','蜜瓜'][i]+'口味',()=>hit(i)));
  }else if(game==='leaves'||game==='mud'||game==='bubbles'){
   const sets={leaves:['🍃',['🐞','🐞','🐞'],'翻叶子'],mud:['🟤',['💦','💦','💦'],'跳泥坑'],bubbles:['🫧',['🐠','🐟','🐡'],'戳泡泡']};
   const [cover,revealed,label]=sets[game];trio.forEach((x,i)=>{
    const y=[58,39,62][i];if(used.includes(i))object(revealed[i],x,y);else act(cover,x,y,label+(i+1),()=>{used.push(i);hit(i)},game==='mud'?'puddle':game==='bubbles'?'bob':'');
   });if(game==='mud'&&used.length)object('🥾',trio[used.at(-1)],[58,39,62][used.at(-1)]-16);
  }else if(game==='music'){
   const order=[0,2,1];trio.forEach((x,i)=>{
    object('🪷',x,62);const current=i===order[hits];
    const el=act(['♪','♫','♬'][i],x,45,'弹荷叶'+(i+1),()=>{if(current)hit();else tone([262,330,392][i],.22)},current?'glow':'quiet-note');
    el.style.color=['#be5178','#287b7a','#a37518'][i];
   });
  }else if(game==='mail'){
   const stamps=['🌻','🍓','🫐'];trio.forEach((x,i)=>{
    const el=act(stamps[i],x,35,'投入'+stamps[i]+'信箱',()=>{if(mailInHand&&i===hits){mailInHand=false;hit(i)}else tone(262,.13)},mailInHand&&i===hits?'glow':'mailbox');
    el.dataset.box='信箱';
   });
   act('✉️'+stamps[hits],50,76,'拿起'+stamps[hits]+'信封',()=>{mailInHand=true;tone(440,.15);draw()},mailInHand?'letter held-letter':'letter glow');
  }else if(game==='kite'){
   object('🪁',30+hits*15,64-hits*17,undefined,null,'kite');object('☁️',77,24);
   act('🌬️',[65,77,54][hits],[72,60,44][hits],'借一阵风',()=>hit(),'bob');
  }else if(game==='sonar'){
   if(!hits){act('📡',50,59,'启动声呐',()=>hit(),'glow');return}
   const x=hits===1?30:72,y=hits===1?57:31;object('',x,y,undefined,null,'sonar-wave');
   act(hits===1?'〰️':'🐋',x,y,'寻找声呐回声',()=>hit(),'echo');
  }
 }
 draw();
}
