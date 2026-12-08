// Each scene has three touch actions. Draw the completed scene once more when the sticker is awarded.
function drawWonder(board,item,step,choices,advance){
 const done=step===3,buttons=[];
 const path=(d,fill,line='none',width=3,extra='')=>`<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const rect=(x,y,w,h,fill,r=5,line='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${line}" stroke-width="3"/>`;
 const oval=(x,y,rx,ry,fill,line='none')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${line}" stroke-width="3"/>`;
 const glyph=(s,x,y,size)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Apple Color Emoji, sans-serif" font-size="${size}">${s}</text>`;
 function tap(s,x,y,label,value=0,active=true){
  const key=buttons.length;buttons.push({value,active});
  return `<g class="wonder-target" data-choice="${key}" data-ready="${active}" tabindex="0" role="button" aria-label="${label}" transform="translate(${x} ${y})"><rect class="target-ring" x="-34" y="-32" width="68" height="64" rx="23"/>${glyph(s,0,0,37)}</g>`;
 }
 function current(controls){if(done)return '';const [symbol,x,y,label]=controls[step];return tap(symbol,x,y,label)}
 const water=(x,y,w,h)=>rect(x,y,w,h,'#55bdca',7)+path(`M${x+8} ${y+7}q12 5 25 0t27 0`,'none','#c3f4e9',3);
 const post=(x,y,h)=>rect(x,y,10,h,'#ae7952',4,'#77543e');
 const x3=[158,300,442];
 let art='';
 switch(item.game){
 case 'hatch':{
  art=oval(307,192,108,24,'#96603d')+oval(307,183,88,17,'#d0a25c');
  if(step>=1)art+=glyph('🌿',253,179,47)+glyph('🌿',359,179,47);
  if(step>=2)art+=glyph('💧',256,105,33)+glyph('💧',375,123,23);
  if(!done){art+=path('M255 157c-3-25 19-87 51-91s59 59 54 90c-3 41-99 43-105 1z','#f8e6af','#8a7253',4)+oval(283,130,8,12,'#d3ae76')+oval(330,118,7,8,'#d3ae76')+oval(314,156,6,8,'#d3ae76');if(step===2)art+=path('m278 149 14 7 9-13 12 8 13-16','none','#816c54',4)}
  else art+=glyph('🦕',309,115,91)+path('M252 153l22 8 10-13 14 14 16-12 13 13 28-13q-4 47-52 46-39-1-51-43z','#fff0bb','#9d845f')+glyph('☀️',438,57,48);
  art+=current([['🍃',159,87,'给蛋铺软叶'],['🌧️',417,62,'洒一点雨水'],['☀️',417,62,'请太阳暖暖恐龙蛋']]);break;
 }
 case 'planks':{
  art=path('M189 0q32 85 3 132t-31 113h292q-31-72-20-120T415 0z','#68bfbe','#a4d6ba');
  art+=path('M103 105q185 64 388-4M103 158q196 55 388-6','none','#80644b',7);
  for(const x of [104,481])art+=post(x,90,89);
  const spots=[195,298,401];spots.forEach((x,i)=>{
   if(choices.includes(i))art+=rect(x-47,118,92,38,'#c49b60',6,'#765b3c')+path(`M${x-39} 131h77m-74 12h68`,'none','#e8c685',3);
   else art+=tap('🎋',x,135,'铺第'+(i+1)+'块竹板',i);
  });
  art+=glyph('🐼',done?512:89,84,57);break;
 }
 case 'windmill':{
  art+=path('m166 197 16-107h45l22 107z','#f5bc75','#976b44')+path('m252 168h206l14 19H245z','#cda275','#865f44');
  if(step)art+=rect(248,169,step*71,9,'#5fcbd0',4);
  let sails='';for(let i=0;i<4;i++)sails+=path('m0-5 5-51 18-9 2 35L5 0z','#fff2ce','#906c4f',3,`transform="rotate(${i*90})"`);
  art+=`<g transform="translate(205 94) rotate(${step*61+12})">${sails}</g>`+oval(205,94,10,10,'#bf7c45');
  art+=glyph(done?'🌴':'🌱',485,151,done?83:42);
  if(!done)art+=tap('🌬️',302,77,'让风车转动');break;
 }
 case 'springs':{
  art+=oval(311,161,140,45,'#817d76','#565754')+oval(311,154,125,34,step===0?'#a29c8f':step===1?'#e9ad85':'#74c9c8','#b8aa97');
  for(let i=0;i<step&&i<2;i++)art+=path(`M${279+45*i} 139q-15-13 0-24t0-21`,'none','#fff6db',5);
  if(done)art+=glyph('🦆',320,134,65);
  art+=current([['♨️',208,78,'放入温泉水'],['💧',411,86,'加一点凉水'],['🦆',320,127,'请小鸭子下水']]);break;
 }
 case 'cable':{
  const pos=[[146,141],[146,141],[306,98],[456,54]][step];const [x,y]=pos;
  art+=path('M82 167 502 48','none','#475a67',5);
  for(const [px,py] of [[146,149],[306,104],[456,63]])art+=rect(px-6,py,12,199-py,'#7a8f95',4,'#4c616a')+rect(px-24,py+14,48,9,'#b3986e',3);
  art+=path(`M${x} ${y}v17`,'none','#687c80',4)+rect(x-32,y+15,64,41,'#478fa5',10,'#405d6e')+rect(x-24,y+20,48,20,'#bfe5e8');
  art+=glyph('🐰',step?x:88,step?y+29:176,step?24:40);
  art+=current([['🐇',93,117,'接上小兔'],['🚏',306,66,'开到中途站'],['🏔️',477,105,'开到山顶站']]);break;
 }
 case 'nectar':{
  const flowers=['🌻','🌷','🌼'],order=[1,2,0];
  const at=step?x3[order[step-1]]:89;
  art+=glyph('🦋',at,76,done?68:52);
  if(!done)art+=oval(306,53,43,30,'#fffae6','#ae9873')+glyph(flowers[order[step]],306,54,37);
  flowers.forEach((s,i)=>{art+=path(`M${x3[i]} 157q-8 29 3 42`,'none','#6c975d',6);
   art+=done?glyph(s,x3[i],144,49):tap(s,x3[i],146,'选'+['向日葵','郁金香','小雏菊'][i],i,i===order[step]);
  });break;
 }
 case 'canal':{
  const low=163,high=108,mid=step<2?low:high;
  art+=water(0,low,194,86)+water(197,mid,200,249-mid)+water(402,high,198,141);
  art+=rect(188,step===0?171:103,13,110,'#967451',3,'#755740')+rect(394,done?176:93,13,131,'#967451',3,'#755740');
  const x=[96,282,280,485][step];art+=glyph('⛵',x,step<2?135:81,68);
  art+=current([['➡️',184,78,'让小船进闸'],['💧',295,70,'往船闸里注水'],['🔓',404,155,'打开出口闸门']]);break;
 }
 case 'airship':{
  const y=done?53:91;
  art+=rect(136,190,318,12,'#b38052',4,'#785e43')+post(151,202,27)+post(426,202,27);
  if(step>=1)art+=rect(278,y+57,46,28,'#cd9557',6,'#805c3c');
  art+=oval(301,y,step>=2?55:31,step>=2?56:36,'#e98576','#ad6553')+oval(301,y,step>=2?22:12,step>=2?54:34,'#ffdb9f');
  if(step>=1)art+=path(`M273 ${y+31}l11 25m45-25-11 25`,'none','#927553',3);
  if(!done)art+=path('M317 168q37 24 81 25','none','#8c704c',3);else art+=glyph('☁️',433,91,65);
  art+=current([['🧺',193,137,'挂上吊篮'],['💨',407,100,'给气球充气'],['🪢',415,166,'解开系绳']]);break;
 }
 case 'aurora':{
  const colors=['#89f1c7','#faa7d7','#acbcff'];
  art+=rect(0,0,600,245,'#223458');
  for(const [x,y] of [[43,53],[87,87],[173,35],[258,24],[362,57],[441,28],[543,68]])art+=glyph('✦',x,y,13);
  choices.forEach((idx,n)=>{const y=50+23*n;art+=path(`M-10 ${y+51}Q131 ${y-51} 261 ${y+12}T610 ${y-22}v22q-185 62-350 13T-10 ${y+77}z`,colors[idx],'none',0,'opacity=".76"')});
  art+=path('M0 207 94 149l68 33 69-55 80 54 68-20 65 23 72-41 84 46v56H0z','#b4d3de')+path('m72 164 22-15 20 11-7 4-12-5-9 8z','#f2fbef');
  if(!done)colors.forEach((c,i)=>{art+=tap(['🟢','🩷','🔵'][i],x3[i],188,'画一条'+['绿','粉','蓝'][i]+'色极光',i)});break;
 }
 case 'rover':{
  const x=done?331:270;
  art+=path('M60 198q80-13 146 0t151-5 174 0','none','#988c9c',3);
  if(done)art+=path('M104 175h148m-131 12h117','none','#8d8292',3,'stroke-dasharray="5 9"');
  art+=rect(x-58,126,119,33,'#f0d18b',10,'#79737b')+rect(x-25,99,55,30,'#e5e4d6',7,'#79737b');
  if(step>=1)for(const dx of [-38,0,38])art+=oval(x+dx,163,13,13,'#545665')+oval(x+dx,163,6,6,'#a7a4ac');
  if(step>=2)art+=path(`m${x-68} 118 12-34 72-2-13 35z`,'#4f82aa','#e3d6af')+path(`m${x-46} 86-10 28m28-28-10 28m28-29-10 27m-40-11h62`,'none','#cbe1e1',2);
  if(done)art+=path(`M${x+28} 106l12-40`,'none','#716b79',5)+glyph('📡',x+40,63,36)+glyph('✦',x+75,45,23);
  art+=current([['🛞',159,158,'装上车轮'],['☀️',234,60,'展开太阳能板'],['📡',403,92,'接通天线']]);break;
 }
 }
 board.innerHTML=`<svg class="wonder-scene" viewBox="0 0 600 245" preserveAspectRatio="xMidYMid meet" aria-label="${item.egg}">${art}</svg>`;
 for(const el of board.querySelectorAll('[data-choice]')){
  function choose(){const b=buttons[Number(el.dataset.choice)];if(b.active)advance(b.value);else{tone(294,.12);board.querySelector('[data-ready="true"]')?.classList.add('nudge')}}
  el.onclick=choose;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}};
 }
}
