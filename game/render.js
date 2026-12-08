class WorkField {
 constructor(canvas) {
  this.canvas=canvas;this.c=canvas.getContext('2d');this.images={};this.effect=null;this.movement=null;this.tracks=[];this.raf=0;this.highlight=null;this.pulseTimer=0;
  this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  for(const [id,src] of Object.entries(ART)){if(id.startsWith('map'))continue;const img=new Image();this.images[id]=img;img.onload=()=>{this.makeDrivers();this.wake()};img.src=src}
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);
 }
 makeDrivers(){
  const face=this.images.beaver;if(!face?.naturalWidth)return;
  for(let i=0;i<6;i++){
   const key='truck'+i,img=this.images[key];if(!img?.naturalWidth||img.hasDriver)continue;
   const w=img.naturalWidth,h=img.naturalHeight,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d');c.drawImage(img,0,0);
   const side=i%3===0,rear=i%3===1;
   const x=w*(side?.352:.502),base=h*(side?(i<3?.581:.532):rear?(i<3?.619:.612):(i<3?.399:.369));
   const fw=w*(side?.177:rear?.29:.36),fh=fw*face.naturalHeight/face.naturalWidth;
   c.save();c.translate(x,base);c.fillStyle='#e3a22c';c.beginPath();c.ellipse(0,-fh*.04,fw*.32,fh*.14,0,0,Math.PI*2);c.fill();
   if(rear){c.fillStyle='#b78149';c.beginPath();c.ellipse(0,-fh*.37,fw*.39,fh*.31,0,0,Math.PI*2);c.fill();for(const dx of [-.40,.40]){c.beginPath();c.ellipse(fw*dx,-fh*.46,fw*.13,fh*.18,dx,0,Math.PI*2);c.fill()}c.fillStyle='#ffce39';c.beginPath();c.ellipse(0,-fh*.60,fw*.46,fh*.36,0,Math.PI,Math.PI*2);c.fill();c.fillRect(-fw*.5,-fh*.63,fw,fh*.12)}
   else{c.drawImage(face,-fw/2,-fh,fw,fh)}
   c.restore();img.hasDriver=true;const loaded=new Image();loaded.hasDriver=true;loaded.onload=()=>{this.images[key]=loaded;this.wake()};loaded.src=canvas.toDataURL();
  }
 }
 resize(){
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return;
  this.w=w;this.h=h;this.portrait=w<h*.99;const dpr=Math.min(devicePixelRatio||1,2);
  this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);this.c.setTransform(dpr,0,0,dpr,0,0);
  this.x0=Math.max(9,w*.036);this.y0=document.getElementById('hud').offsetHeight+(h<290?9:23);
  this.dx=(w-2*this.x0)/(this.portrait?ROWS:COLS);this.dy=(h-this.y0-Math.max(10,h*.027))/(this.portrait?COLS:ROWS);
  this.unit=Math.min(this.dx,this.dy*1.33);
  this.wake();
 }
 P(x,y){return {x:this.x0+((this.portrait?ROWS-1-y:x)+.5)*this.dx,y:this.y0+((this.portrait?x:y)+.5)*this.dy}}
 screenDir(d){return this.portrait?(d+1)%4:d}
 logicDir(d){return this.portrait?(d+3)%4:d}
 set(id,l,r,g){if(this.id!==id||this.round!==r.round){this.tracks=[];this.effect=null;this.movement=null}
 this.id=id;this.round=r.round;this.l=l;this.r=r;this.g=g;this.wake()}
 highlightMaterial(material){
  if(this.highlight===material)return;
  this.highlight=material;this.wake();
 }
 step(from,to){this.tracks.push({p:[...from],d:this.r.dir});if(this.tracks.length>9)this.tracks.shift();this.movement={from,to:[...to],at:performance.now()};this.wake()}
 work(event){this.effect={...event,at:performance.now()};this.wake()}
 wake(){clearTimeout(this.pulseTimer);this.pulseTimer=0;if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))}
 frame(t){this.raf=0;if(document.hidden||!this.l||!this.w)return;
 this.draw(t);
 if(document.querySelector('dialog[open]'))return;
 if(this.effect||this.movement)this.wake();
 else if(this.highlight!==null&&!this.reducedMotion.matches)this.pulseTimer=setTimeout(()=>this.wake(),60)}
 ellipse(x,y,rx,ry,fill,stroke,width=1,dash=[]){if(rx<=0||ry<=0)return;const c=this.c;c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash);c.stroke()}c.restore()}
 poly(points,fill,stroke,width=2){const c=this.c;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineLinejoin='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 line(points,color,width=2,dash=[]){const c=this.c;c.save();c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);c.stroke();c.restore()}
 image(key,x,y,maxW,maxH,flip=false,opacity=1,reveal=1){
  const img=this.images[key],c=this.c;if(!img?.naturalWidth||maxH<=0||maxW<=0)return;
  const scale=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);c.globalAlpha=opacity;if(reveal<1){c.beginPath();c.rect(-w/2,-h*reveal,w,h*reveal+1);c.clip()}c.drawImage(img,-w/2,-h,w,h);c.restore();
 }
 tag(x,y,text,bg='#fff8de',fg='#504931',edge='#9b8864'){
  const c=this.c;const size=Math.max(11,Math.min(16,this.unit*.155)),height=size*1.55;c.font='800 '+size+'px system-ui, sans-serif';const width=c.measureText(text).width+size*1.2;
  c.beginPath();c.roundRect(x-width/2,y-height/2,width,height,height/2);c.fillStyle=bg;c.fill();c.strokeStyle=edge;c.lineWidth=1.3;c.stroke();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+.5);
 }
 grid(){const c=this.c;const nx=this.portrait?ROWS:COLS,ny=this.portrait?COLS:ROWS;
  c.save();c.strokeStyle=this.id===3?'#497a891e':'#87623b24';c.lineWidth=1;c.setLineDash([3,6]);c.beginPath();
  for(let x=0;x<=nx;x++){const px=this.x0+x*this.dx;c.moveTo(px,this.y0+5);c.lineTo(px,this.y0+ny*this.dy-5)}
  for(let y=0;y<=ny;y++){const py=this.y0+y*this.dy;c.moveTo(this.x0+5,py);c.lineTo(this.x0+nx*this.dx-5,py)}c.stroke();c.restore();
 }
 water(){
  if(this.l.water===undefined)return;const c=this.c,s=this.unit,x=this.l.water;
  const start=this.P(x,-3),end=this.P(x,ROWS+3),cross=this.portrait?this.dy:this.dx;
  c.save();c.translate(start.x,start.y);if(this.portrait)c.rotate(Math.PI/2);
  const length=Math.hypot(end.x-start.x,end.y-start.y);
  const edges=[];for(let i=0;i<=24;i++){edges.push([Math.sin(i*.83)*s*.06-cross*.4,length*i/24])}
  const points=[...edges,...edges.slice().reverse().map(([a,b])=>[a+cross*.81,b])];
  this.poly(points,'#72b9bc','#b5cc98',5);
  for(let i=2;i<34;i++){const yy=length*i/35,xx=Math.sin(i*19)*cross*.22;this.line([[xx-s*.065,yy],[xx,yy+1.5],[xx+s*.09,yy-1]],'#d3ede0a8',2)}c.restore();
  for(const row of bridgeRows(this.l,this.r)){const p=this.P(x,row);c.save();c.translate(p.x,p.y);if(this.portrait)c.rotate(Math.PI/2);
   const width=cross*1.06,height=(this.portrait?this.dx:this.dy)*.72;
   c.fillStyle='#795b3f';c.fillRect(-width/2,-height/2,width,height);
   for(let j=0;j<8;j++){c.fillStyle=row===this.l.shortcut?(j%2?'#9bb779':'#c4d799'):(j%2?'#d8a96c':'#e4b880');c.fillRect(-width/2+j*width/8+1,-height/2,width/8-2,height)}
   for(const sign of [-1,1]){const yy=sign*height/2;this.line([[-width*.48,yy-3],[width*.48,yy-3]],'#8a653e',4);for(const xx of [-width*.48,0,width*.48])this.ellipse(xx,yy-4,3.6,4.5,'#bd8a51','#725338',1.4)}
   c.restore();
  }
 }
 obstacle(pos){
  const c=this.c,s=this.unit,p=this.P(...pos);c.save();c.translate(p.x,p.y);c.scale(s/100,s/100);
  this.ellipse(0,7,29,8,'#66593b36');
  if(this.id===2||this.id===4){
   if(this.id===2){this.line([[0,6],[0,-32]],'#406e51',16);this.line([[-2,-7],[-15,-9],[-15,-21]],'#518968',8);this.line([[3,-16],[13,-19],[13,-27]],'#518968',7);this.line([[-2,0],[-2,-28]],'#8db183',2)}
   else{for(const [x,y,r] of [[-15,-3,15],[3,-13,18],[19,-2,13]])this.ellipse(x,y,r,r*.8,'#739359','#557947',2);for(const [x,y] of [[-12,-10],[8,-20],[16,-2]])this.ellipse(x,y,3,3,'#f1a9a5')}
  }else {this.poly([[-29,5],[-23,-10],[-5,-17],[9,-2],[5,7]],'#90a6aa','#657c80');this.poly([[0,6],[9,-20],[24,-15],[31,3],[18,9]],'#a4b6b4','#778d8d');if(this.id===3)this.poly([[-24,-10],[-5,-18],[6,-4],[-7,-7],[-13,-5]],'#eaf6f4')}
  c.restore();
 }
 drawRoute(){
  if(!this.g||this.r.built===total(this.l))return;const goal=this.g;let pos=this.r.pos;
  const path=[this.P(...pos)];
  for(const d of goal.path){pos=plus(pos,d);path.push(this.P(...pos))}
  path.push(this.P(...goal.target.pos));if(path.length>1){
   const pts=path.map(p=>[p.x,p.y]);this.line(pts,'#71542540',5,[1,11]);this.line(pts,'#fff7d9c7',3.5,[1,11])
  }
 }
 pile(i,time){
  const src=this.l.piles[i],p=this.P(...src),s=this.unit,n=this.r.left[i],type=src[2];
  if(!n){this.ellipse(p.x,p.y+3,s*.32,s*.12,'#95715165','#b191684d',2);this.ellipse(p.x-s*.04,p.y+2,s*.22,s*.06,'#795a3c45');return}
  if(type===this.highlight){
   const pulse=this.reducedMotion.matches ? .5 : (1+Math.sin(time/540))/2;
   this.ellipse(p.x,p.y+s*.045,s*(.48+.05*pulse),s*(.21+.025*pulse),'#ffd35a28',
    'rgba(248,189,62,'+(.48+.3*pulse)+')',Math.max(2,s*.047));
  }
  const match=this.g?.target.kind==='pile'&&this.g.target.i===i;
  this.ellipse(p.x,p.y+s*.055,s*.46,s*.155,'#6e523c40',match?'#fff3c1':null,2.5,match?[6,5]:[]);
  const scale=.66+.34*n/src[3];this.image('soil'+type,p.x,p.y+s*.10,s*1.05*scale,s*.66*scale);
  this.tag(p.x,p.y+s*.205,MATERIALS[type]+' ×'+n,match?'#fff3c6':'#fff8e5');
 }
 house(){
  const p=this.P(...this.l.site),s=this.unit,ratio=this.r.built/total(this.l),c=this.c;
  c.save();c.translate(p.x,p.y);const points=[[-.67,.035],[-.23,-.24],[.66,-.1],[.68,.11],[.22,.28],[-.65,.20]].map(([x,y])=>[x*s,y*s]);
  this.poly(points,'#e6b77fdc','#8c7857',2);
  this.line([...points,points[0]],'#fff1bc',3,[7,5]);c.restore();
  this.image('home'+this.id,p.x,p.y+s*.12,s*1.48,s*1.34,false,ratio===1?1:.35);
  if(ratio>0&&ratio<1)this.image('home'+this.id,p.x,p.y+s*.12,s*1.48,s*1.34,false,1,ratio);
  const flagX=p.x-s*.54,flagY=p.y+s*.09;
  this.line([[flagX,flagY],[flagX,flagY-s*.64]],'#725838',3.4);
  this.poly([[flagX,flagY-s*.65],[flagX+s*.32,flagY-s*.60],[flagX+s*.23,flagY-s*.47],[flagX,flagY-s*.48]],ratio===1?'#4b9c72':'#e78145','#a06c3c',1.2);
  this.tag(p.x,p.y+s*.295,ratio===1?'完工':ratio===0?'建房地基':'建造中','#e3efcf','#406447','#829b74');
 }
 truck(now){
  const c=this.c,s=this.unit,m=this.movement,f=this.effect;
  let x=this.r.pos[0],y=this.r.pos[1],bounce=0;
  if(m){const t=Math.min(1,(now-m.at)/160),k=t*t*(3-2*t);x=m.from[0]+(m.to[0]-m.from[0])*k;y=m.from[1]+(m.to[1]-m.from[1])*k;bounce=Math.sin(t*Math.PI)*s*.032;if(t===1)this.movement=null}
  const d=this.screenDir(this.r.dir),v=DIRS[d],p=this.P(x,y),fx=f?(now-f.at)/600:2;
  const working=fx>=0&&fx<1,extended=working&&fx>.15&&fx<.76;const lean=working?Math.sin(fx*Math.PI):0;
  const side=d%2===1;const maxW=side?s*1.37:s*.80,maxH=side?s*1.02:s*1.13;
  this.ellipse(p.x,p.y+s*.12,s*.45,s*.135,'#6b563e50');
  c.save();c.translate(p.x+v[0]*lean*s*.12,p.y+v[1]*lean*s*.09-bounce);c.rotate(side?v[0]*lean*.07:0);
  this.image('truck'+((d===0?1:d===2?2:0)+(extended?3:0)),side?v[0]*s*.13:0,s*.19,maxW,maxH,d===3);c.restore();
  if(!this.r.bag.length||working)return;
  const size=Math.max(12,s*.17);this.tag(p.x-s*.31,p.y+s*.14,'×'+this.r.bag.length,'#f8d772','#554329','#9d772e');
 }
 particles(now){
  const f=this.effect;if(!f)return;const t=Math.min(1,(now-f.at)/680);if(t>=1){this.effect=null;return}
  const vehicle=this.P(...this.r.pos),target=this.P(...f.pos),gone=f.kind==='pile',a=gone?target:vehicle,b=gone?vehicle:target,s=this.unit;
  for(let i=0;i<4;i++){const k=Math.max(0,Math.min(1,(t-i*.05)*1.5)),x=a.x+(b.x-a.x)*k+Math.sin(i*7)*s*.09,y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*s*(.45+i*.03)-s*.10;this.ellipse(x,y,s*.045,s*.038,SOIL_COLORS[f.material],'#6e665349',1)}
 }
 draw(now){const c=this.c,r=this.r;c.clearRect(0,0,this.w,this.h);this.grid();this.water();
  for(let i=0;i<this.tracks.length;i++){const t=this.tracks[i],a=this.P(...t.p);c.save();c.translate(a.x,a.y);c.rotate(this.screenDir(t.d)*Math.PI/2);c.globalAlpha=(i+1)/(this.tracks.length+1)*.19;c.fillStyle='#68513c';for(const off of [-1,1])for(let j=-1;j<=1;j++)c.fillRect(off*this.unit*.14-4,j*5,8,2.3);c.restore()}
  this.drawRoute();
  const objects=this.l.piles.map((p,i)=>({y:this.P(...p).y,draw:()=>this.pile(i,now)}));
  for(const p of this.l.blocks)objects.push({y:this.P(...p).y,draw:()=>this.obstacle(p)});
  objects.push({y:this.P(...this.l.site).y,draw:()=>this.house()},{y:this.P(...r.pos).y+.1,draw:()=>this.truck(now)});
  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());this.particles(now)
 }
 cellAt(x,y){const col=Math.floor((x-this.x0)/this.dx),row=Math.floor((y-this.y0)/this.dy);return this.portrait?[row,ROWS-1-col]:[col,row]}
}
