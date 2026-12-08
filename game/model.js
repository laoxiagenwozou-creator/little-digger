'use strict';
const COLS=7,ROWS=5;
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
const ARROWS=['上','右','下','左'];
const MATERIALS=['森林土','红黏土','金砂','雪块','花泥','卵石'];
const SOIL_COLORS=['#9a663c','#bd6647','#deb45c','#92c4de','#738644','#83939b'];
// Piles contain their column, row, material and finite supply, in that order.
const TOWN_START=6, FRIENDS_START=16, WONDERS_START=26;
const THEME_STARTS=[16,19,22,24];
const LEVELS=[
 {env:'松果森林',home:'护林员木屋',start:[1,2],site:[5,3],piles:[[3,2,0,4],[5,0,1,5],[1,4,0,6]],capacity:3,blocks:[]},
 {env:'水獭河湾',home:'河湾水车房',start:[0,2],site:[5,1],piles:[[2,1,1,5],[1,4,0,7],[5,4,5,6]],capacity:4,water:3,bridges:[2],blocks:[]},
 {env:'金色沙丘',home:'绿洲圆顶屋',start:[1,3],site:[5,1],piles:[[0,1,2,4],[3,3,1,6],[5,4,2,5],[4,0,5,5]],capacity:4,blocks:[[2,1],[2,2],[4,3]]},
 {env:'雪松山谷',home:'极光冰屋',start:[1,1],site:[5,3],piles:[[0,3,3,6],[2,0,5,7],[4,2,3,6],[6,0,3,5]],capacity:5,blocks:[[2,2],[3,2],[4,4],[5,0]]},
 {env:'蘑菇草甸',home:'红帽蘑菇屋',start:[3,4],site:[3,1],piles:[[0,1,4,7],[1,3,0,6],[5,4,4,8],[5,0,1,7]],capacity:5,blocks:[[2,1],[4,1],[2,3],[4,3]]},
 {env:'星光海岸',home:'星光灯塔',start:[0,3],site:[6,1],piles:[[1,1,2,8],[3,4,5,9],[5,2,1,7],[6,4,5,8]],capacity:6,water:4,bridges:[1,3],blocks:[[2,2]]},
 {env:'红砖街区',home:'红砖消防站',start:[0,2],site:[5,2],piles:[[2,2,1,8],[1,0,0,6],[3,4,5,10],[6,0,1,8]],capacity:6,blocks:[[3,1],[3,3]]},
 {env:'梧桐大道',home:'蓝盾警察局',start:[1,3],site:[4,1],piles:[[0,1,5,9],[2,4,1,8],[4,3,2,8],[6,1,5,9]],capacity:6,blocks:[[2,1],[3,2],[5,3]]},
 {env:'枫叶站台',home:'蒸汽火车站',start:[1,1],site:[5,3],piles:[[0,3,5,10],[2,0,1,7],[4,2,5,9],[6,4,0,8]],capacity:6,water:3,bridges:[1,4],blocks:[[5,1]]},
 {env:'春花街角',home:'花园医院',start:[0,2],site:[4,2],piles:[[1,0,4,8],[1,4,1,10],[4,0,5,9],[6,3,0,9]],capacity:6,blocks:[[2,1],[2,3],[5,3]]},
 {env:'珊瑚海湾',home:'珊瑚水族馆',start:[1,4],site:[5,2],piles:[[0,2,2,10],[1,0,5,9],[4,3,1,8],[6,0,5,9]],capacity:6,water:2,bridges:[1,3],blocks:[[4,1]]},
 {env:'化石峡谷',home:'恐龙博物馆',start:[0,1],site:[4,3],piles:[[1,3,1,9],[3,0,2,10],[5,1,5,10],[6,4,1,9]],capacity:6,blocks:[[2,0],[2,2],[3,2],[5,3]]},
 {env:'银杏公园',home:'树冠图书馆',start:[5,4],site:[2,2],piles:[[0,3,4,10],[1,0,0,9],[4,0,1,9],[6,2,4,10]],capacity:6,blocks:[[1,2],[3,3],[5,1]]},
 {env:'喷泉广场',home:'四面大钟楼',start:[0,3],site:[3,2],piles:[[1,1,1,10],[1,4,5,10],[5,0,2,10],[6,3,5,10]],capacity:6,blocks:[[2,1],[4,1],[2,3],[4,3]]},
 {env:'月牙山顶',home:'山顶天文台',start:[1,3],site:[5,1],piles:[[0,1,5,9],[2,4,1,10],[4,1,5,11],[6,3,2,10]],capacity:6,water:3,bridges:[0,3],blocks:[[2,1],[4,4]]},
 {env:'松叶小镇高地',home:'森林救援中心',start:[1,2],site:[5,2],piles:[[0,0,1,9],[2,3,0,8],[4,0,2,8],[6,4,5,9],[1,4,4,8]],capacity:6,water:3,bridges:[1,3],blocks:[[4,3],[5,0]]},
 {env:'榛榛的后院',home:'后院木偶剧场',start:[0,2],site:[5,2],egg:[3,0],piles:[[2,2,0,8],[1,0,1,7],[3,4,4,8],[6,3,5,9]],capacity:6,blocks:[[3,1],[4,3]]},
 {env:'桉树小溪',home:'小溪野营站',start:[5,3],site:[1,1],egg:[0,3],piles:[[4,3,5,8],[6,0,2,8],[1,4,0,9],[2,0,5,9]],capacity:6,water:3,bridges:[1,3],blocks:[[5,1]]},
 {env:'缤纷街市',home:'冰淇淋小铺',start:[3,4],site:[3,1],egg:[6,4],piles:[[1,3,1,8],[0,0,4,9],[5,1,2,8],[5,4,5,9]],capacity:6,blocks:[[2,2],[4,2],[3,0]]},
 {env:'松叶大森林',home:'大树幼儿园',start:[0,2],site:[4,1],egg:[1,4],piles:[[1,2,4,8],[0,0,0,9],[4,4,0,9],[6,2,1,8]],capacity:6,blocks:[[2,1],[3,3],[5,2]]},
 {env:'粉荷池塘',home:'荷叶音乐台',start:[1,3],site:[5,1],egg:[6,3],piles:[[0,1,4,9],[2,4,0,8],[4,2,5,9],[6,0,4,10]],capacity:6,water:3,bridges:[0,3],blocks:[[1,1],[5,3]]},
 {env:'松果山林',home:'松果邮局',start:[6,2],site:[1,3],egg:[4,0],piles:[[5,2,0,10],[6,4,1,9],[2,0,5,8],[0,2,0,9]],capacity:6,blocks:[[3,1],[3,2],[4,3]]},
 {env:'雨后牧场',home:'雨靴游乐场',start:[1,1],site:[5,3],egg:[3,0],piles:[[2,1,1,9],[0,4,0,9],[5,0,4,9],[4,4,1,9]],capacity:6,blocks:[[2,3],[3,2],[5,2]]},
 {env:'微风山丘',home:'风筝工坊',start:[3,0],site:[2,3],egg:[5,0],piles:[[1,0,0,9],[0,3,4,9],[5,1,2,10],[6,4,5,10]],capacity:6,blocks:[[2,1],[4,3],[3,4]]},
 {env:'浅海珊瑚礁',home:'珊瑚救护站',start:[0,3],site:[5,2],egg:[6,0],piles:[[1,3,2,10],[1,0,5,10],[4,0,2,9],[5,4,5,11]],capacity:6,blocks:[[2,2],[3,2],[4,3]]},
 {env:'发光深海',home:'海螺研究站',start:[6,3],site:[2,1],egg:[1,4],piles:[[5,3,5,9],[6,0,2,8],[3,0,5,8],[0,3,2,9],[3,4,1,8]],capacity:6,blocks:[[1,2],[4,1],[3,3]]},
 {env:'侏罗纪谷地',home:'恐龙蛋保育营',start:[1,3],site:[4,1],egg:[0,4],piles:[[2,3,1,8],[1,0,5,9],[6,2,0,9],[4,4,4,8]],capacity:6,blocks:[[2,1],[3,2],[5,3]]},
 {env:'翡翠竹溪',home:'竹林索桥',start:[0,3],site:[1,2],egg:[6,4],piles:[[1,3,0,9],[0,0,5,8],[4,1,4,9],[6,1,0,10]],capacity:6,water:3,bridges:[0],shortcut:2,blocks:[[1,1],[5,3]]},
 {env:'金砂绿洲',home:'沙洲提水风车',start:[6,1],site:[1,2],egg:[4,0],piles:[[5,1,2,10],[4,4,2,8],[0,3,1,9],[2,0,5,8]],capacity:6,blocks:[[3,0],[3,1],[3,3],[1,4]]},
 {env:'火山石谷',home:'火山温泉浴场',start:[1,2],site:[5,1],egg:[6,3],piles:[[2,2,5,9],[0,4,1,10],[4,0,5,8],[5,4,1,9]],capacity:6,blocks:[[1,0],[3,1],[4,3]]},
 {env:'雪峰山脊',home:'雪峰缆车站',start:[5,4],site:[1,1],egg:[6,0],piles:[[4,4,3,9],[6,2,5,9],[3,0,3,10],[0,3,3,9]],capacity:6,blocks:[[2,1],[2,2],[0,0],[5,1]]},
 {env:'雨林花谷',home:'雨林蝴蝶温室',start:[0,1],site:[5,3],egg:[2,4],piles:[[1,1,4,9],[2,0,0,9],[0,4,1,10],[6,1,4,10]],capacity:6,water:3,bridges:[2,4],blocks:[[4,2],[5,0]]},
 {env:'潮汐运河',home:'港湾升船闸',start:[6,2],site:[5,3],egg:[0,4],piles:[[5,2,5,9],[6,0,2,8],[2,1,1,10],[0,1,5,11]],capacity:6,water:3,bridges:[4],shortcut:2,blocks:[[1,3],[5,0]]},
 {env:'棉花糖云岛',home:'云端气球港',start:[3,1],site:[3,4],egg:[4,0],piles:[[2,1,4,10],[0,2,1,9],[6,0,2,10],[5,4,5,10]],capacity:6,blocks:[[1,1],[4,3],[6,3]]},
 {env:'极地星夜',home:'极光气象站',start:[0,2],site:[4,0],egg:[6,2],piles:[[1,2,3,10],[0,4,5,9],[4,2,3,10],[6,4,5,11]],capacity:6,water:2,bridges:[1,4],blocks:[[3,3],[5,3]]},
 {env:'月海平原',home:'月面探测基地',start:[6,3],site:[3,2],egg:[5,0],piles:[[5,3,5,8],[6,1,2,9],[0,0,5,8],[1,3,1,9],[3,4,5,8]],capacity:6,blocks:[[2,0],[2,2],[4,1],[4,4]]}
];
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const plus=(p,d)=>[p[0]+DIRS[d][0],p[1]+DIRS[d][1]];
const inside=p=>p[0]>=0&&p[0]<COLS&&p[1]>=0&&p[1]<ROWS;
const total=l=>l.piles.reduce((sum,p)=>sum+p[3],0);
function geometry(index,round){
 const base=LEVELS[index],flip=round%2===1,shift=round%4>=2;
 const point=([x,y,...rest])=>[flip?COLS-1-x:x,shift?ROWS-1-y:y,...rest];
 return {...base,start:point(base.start),site:point(base.site),egg:base.egg&&point(base.egg),piles:base.piles.map(point),blocks:base.blocks.map(point),water:base.water===undefined?undefined:point([base.water,0])[0],shortcut:base.shortcut===undefined?undefined:point([0,base.shortcut])[1],bridges:base.bridges?.map(y=>point([0,y])[1])||[]};
}
function newRun(id,round=0){
 const l=geometry(id,round);
 return {round,pos:[...l.start],dir:round%2===1?3:1,left:l.piles.map(p=>p[3]),bag:[],built:0};
}
function blank(){
 return {version:6,stickers:[],active:0,sound:true,music:true,runs:LEVELS.map((_,id)=>newRun(id)),wins:LEVELS.map(()=>0),stats:{steps:0,scoops:0,empty:0,full:0,types:[],legacy:0}};
}
const integer=(n,high)=>Number.isSafeInteger(n)&&n>=0&&n<=high;
function validRun(r,id){
 if(!r||!integer(r.round,1e8)||!Array.isArray(r.pos)||!r.pos.every(Number.isInteger)||r.pos.length!==2||!inside(r.pos)||!integer(r.dir,3))return false;
 const l=geometry(id,r.round);
 if(!Array.isArray(r.left)||r.left.length!==l.piles.length||!r.left.every((n,i)=>integer(n,l.piles[i][3]))||!Array.isArray(r.bag)||r.bag.length>l.capacity||!r.bag.every(n=>integer(n,5))||!integer(r.built,total(l)))return false;
 return r.built+r.bag.length+r.left.reduce((a,b)=>a+b,0)===total(l)&&!blocked(l,r,r.pos);
}
function migrateSupplies(s){
 if(s?.version!==2)return s;
 const oldSupplies=[[2,2,1],[2,2,3],[2,2,2,2],[3,2,2,2],[2,2,3,2],[3,3,2,2]];
 if(!Array.isArray(s.runs)||s.runs.length!==6)return null;
 for(let i=0;i<6;i++){const r=s.runs[i],old=oldSupplies[i];if(!Array.isArray(r?.left)||r.left.length!==old.length||!r.left.every((n,j)=>integer(n,old[j]))||!integer(r.built,old.reduce((a,b)=>a+b,0)))return null;
  for(let j=0;j<old.length;j++){const extra=LEVELS[i].piles[j][3]-old[j];if(r.left[j]===0)r.built+=extra;else r.left[j]+=extra}
 }
 s.version=3;s.music=s.sound!==false;return s;
}
function migrate(snapshot){
 const s=migrateSupplies(snapshot);
 if(!s||![3,4,5].includes(s.version))return s;
 const expected=({3:TOWN_START,4:FRIENDS_START,5:WONDERS_START})[s.version];
 if(!Array.isArray(s.runs)||s.runs.length!==expected||!Array.isArray(s.wins)||s.wins.length!==expected)return null;
 for(let id=expected;id<LEVELS.length;id++){s.runs.push(newRun(id));s.wins.push(0)}
 if(s.version<5)s.stickers=[];
 s.version=6;return s;
}
function restore(){
 const key='woodland-expedition-v2';let sources=[];
 try{sources=[window.__gameSave,localStorage.getItem(key)]}catch{sources=[window.__gameSave]}
 for(const serialized of sources){
  try{const s=migrate(JSON.parse(serialized));if(!s||s.version!==6||!Array.isArray(s.stickers)||!s.stickers.every(id=>integer(id,LEVELS.length-1)&&id>=FRIENDS_START)||new Set(s.stickers).size!==s.stickers.length||!Array.isArray(s.runs)||s.runs.length!==LEVELS.length||!s.runs.every(validRun)||!Array.isArray(s.wins)||s.wins.length!==LEVELS.length||!s.wins.every(n=>integer(n,1e8))||!integer(s.active,LEVELS.length-1)||!s.stats||!['steps','scoops','empty','full','legacy'].every(k=>integer(s.stats[k],1e10))||!Array.isArray(s.stats.types)||!s.stats.types.every(n=>integer(n,5)))continue;return s}catch{}
 }
 const s=blank();
 try{
  const old=JSON.parse(localStorage.getItem('woodland-digger-v1'));if(!old)return s;
  s.sound=old.sound!==false;s.music=s.sound;s.stats.legacy=integer(old.houses,1e6)?old.houses:0;
  const r=s.runs[0],l=LEVELS[0];const oldStage=integer(old.stage,3)?old.stage:0;
  if(oldStage===3)s.stats.legacy++;
  const credit=oldStage===3?0:oldStage;const carry=Math.min(integer(old.soil,999)?old.soil:0,l.capacity);
  for(let i=0;i<credit+carry;i++){const p=r.left.findIndex(n=>n>0);r.left[p]--;if(i<credit)r.built++;else r.bag.push(l.piles[p][2])}
 }catch{}return s;
}
function persist(s){
 const raw=JSON.stringify(s);
 try{localStorage.setItem('woodland-expedition-v2',raw)}catch{}
 try{window.webkit?.messageHandlers?.saveGame?.postMessage(raw)}catch{}
}
function bridgeRows(l,r){
 return r.built>0&&l.shortcut!==undefined?[...l.bridges,l.shortcut]:l.bridges;
}
function blocked(l,r,p){
 if(!inside(p)||equal(l.site,p)||l.blocks.some(b=>equal(b,p))||(p[0]===l.water&&!bridgeRows(l,r).includes(p[1])))return true;
 return l.piles.some((b,i)=>r.left[i]>0&&equal(b,p));
}
function aim(l,r){
 const front=plus(r.pos,r.dir);
 if(equal(front,l.site))return {kind:'site',pos:l.site};
 const i=l.piles.findIndex((p,i)=>r.left[i]>0&&equal(front,p));return i<0?null:{kind:'pile',i,pos:l.piles[i]};
}
function navigate(l,r,dir){
 r.dir=dir;const next=plus(r.pos,dir);if(blocked(l,r,next))return false;r.pos=next;return true;
}
function options(l,r){
 const a=aim(l,r);if(!a)return null;
 if(a.kind==='pile'&&r.bag.length<l.capacity)return a;
 if(a.kind==='site'&&r.bag.length)return a;
 return null;
}
function workAt(s,id){
 const r=s.runs[id],l=geometry(id,r.round),a=options(l,r);
 if(!a)return null;
 if(a.kind==='pile'){
  const material=l.piles[a.i][2];r.left[a.i]--;r.bag.push(material);s.stats.scoops++;
  if(!s.stats.types.includes(material))s.stats.types.push(material);
  if(!r.left[a.i])s.stats.empty++;if(r.bag.length===l.capacity)s.stats.full++;
  return {...a,material,amount:1};
 }
 const amount=r.bag.length,material=r.bag[0];r.built+=amount;r.bag=[];
 if(r.built===total(l))s.wins[id]++;
 return {...a,material,amount};
}
// Breadth-first search ends on a drivable square beside a target. Turning toward it is a separate input.
function route(l,r,targets){
 const queue=[{p:r.pos,path:[]}],seen=new Set([r.pos.join(',')]);
 for(let k=0;k<queue.length;k++){const {p,path}=queue[k];
  for(const t of targets){for(let d=0;d<4;d++){if(equal(plus(p,d),t.pos))return {target:t,path,face:d}}}
  for(const d of [r.dir,(r.dir+1)%4,(r.dir+3)%4,(r.dir+2)%4]){
   const next=plus(p,d),key=next.join(',');if(seen.has(key)||blocked(l,r,next))continue;
   seen.add(key);queue.push({p:next,path:[...path,d]});
  }
 }return null;
}
function guidance(l,r,chosen=null){
 const site={kind:'site',pos:l.site};const piles=l.piles.map((pos,i)=>({kind:'pile',pos,i})).filter(p=>r.left[p.i]>0);
 const ready=options(l,r);
 if(chosen?.kind==='site'&&r.bag.length)return route(l,r,[site]);
 if(chosen?.kind==='pile'&&r.left[chosen.i]>0&&r.bag.length<l.capacity)return route(l,r,[piles.find(p=>p.i===chosen.i)]);
 if(ready)return {target:ready,path:[],face:r.dir};
 if(r.bag.length===l.capacity||(!piles.length&&r.bag.length))return route(l,r,[site]);
 return route(l,r,piles);
}
const BADGES=[
 ['第一铲土','shovel','挖起一铲土',s=>s.stats.scoops,1],
 ['小小司机','wheel','开车走过 20 格',s=>s.stats.steps,20],
 ['清场能手','leaf','挖空一个土堆',s=>s.stats.empty,1],
 ['满载出发','box','第一次装满运土箱',s=>s.stats.full,1],
 ['小小建筑师','house','盖好第一座房子',s=>s.wins.reduce((a,b)=>a+b,0)+s.stats.legacy,1],
 ['材料收藏家','gem','挖过六种材料',s=>s.stats.types.length,6],
 ['野外探险家','map','完成三个不同工地',s=>s.wins.filter(Boolean).length,3],
 ['小镇设计师','medal','完成六个自然工地',s=>s.wins.slice(0,TOWN_START).filter(Boolean).length,TOWN_START],
 ['救援好帮手','hat','建好消防站和警察局',s=>s.wins.slice(TOWN_START,TOWN_START+2).filter(Boolean).length,2],
 ['松叶小镇建设者','medal','建好十座小镇建筑',s=>s.wins.slice(TOWN_START,FRIENDS_START).filter(Boolean).length,10],
 ['奇境工程师','wheel','建好十座奇境工程',s=>s.wins.slice(WONDERS_START).filter(Boolean).length,10]
];
