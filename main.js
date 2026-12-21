'use strict';
const $=id=>document.getElementById(id);
const paths={
  undo:'M9 5 3 11l6 6 M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6 M21 11H10q-7 0-7 8',
  grid:'M3 3h18v18H3z M9 3v18 M15 3v18 M3 9h18 M3 15h18',
  tree:'M12 2 5 11h3l-5 7h18l-5-7h3z M12 18v4',save:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  reset:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17v.3',
  play:'M5 3v18l15-9z',plus:'M5 12h14M12 5v14',minus:'M5 12h14'
};
for(const b of document.querySelectorAll('[data-icon]')){
  b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[b.dataset.icon]+'"/></svg>');
  if(b.title)b.setAttribute('aria-label',b.title);
}
const badge=$('badge').getContext('2d');
badge.scale(1.32,1.32);envelope(badge,10,9);
const screenMap=$('map'),ctx=screenMap.getContext('2d',{alpha:false});
const storeKey='windpost.terrain.1';
let cells=initialMap(),world,ground,objects,visible=true,grid=false,material=0,radius=0,playing=false,dirty=true;
let focusX=PW/2,focusY=PH/2,scale=2,normal=2,ox=0,oy=0,drag=null,hover=null;
let undo=[],redo=[],timer;
const keys=new Set(),hero={x:36*T+8,y:23*T+8,dir:1,step:0};
let lesson=false,collision=false,hitLayer=null;
function fixed(){return material===ROAD||material===BRIDGE}
function tips(){
  const hint=$('tip');
  hint.hidden=!lesson||playing;
  if(hint.hidden)return;
  const {start,end,row,west,east}=POST;
  let path=true,deck=true;
  for(let x=start;x<=end;x++){
    if(x<=west||x>=east)path=path&&at(cells,x,row)===ROAD;
    else deck=deck&&at(cells,x,row)===BRIDGE;
  }
  hint.textContent=!world.postal?'教学场景有改动，点「跟着做」可重来':
    !path?'①  选 2 邮路，沿白色虚线拖一笔，碰到云会自动跳过':
    !deck?'②  选 4 木桥，只填两岛中间的 6 格':
    '③  点试玩，按住 D，送到红信箱！';
}
$('practice').onclick=()=>{
  if(drag||playing)return;
  replaceMap(practiceMap());lesson=true;home();collision=false;material=ROAD;grid=false;inspect=false;visible=true;dirty=true;
  $('note').style.opacity=0;states();
};

try{
  const saved=localStorage.getItem(storeKey);
  if(saved&&saved.length===W*H&&/^[0-3]+$/.test(saved))cells=Uint8Array.from(saved,Number);
}catch{}
function note(s){
  clearTimeout(timer);$('note').textContent=s;$('note').style.opacity=1;
  timer=setTimeout(()=>$('note').style.opacity=0,2400);
}
function refresh(){
  world=prepareMap(cells,visible);ground=world.field;objects=world.items;hitLayer=null;tips();dirty=false;
}
function states(){
  $('undo').disabled=!undo.length||playing;$('redo').disabled=!redo.length||playing;
  $('hit').setAttribute('aria-pressed',collision);
  $('inspect').disabled=playing;$('inspect').setAttribute('aria-pressed',inspect&&!playing);
  $('trees').setAttribute('aria-pressed',visible);$('grid').setAttribute('aria-pressed',grid);
  $('home').textContent=Math.round(scale/normal*100)+'%';
  for(const b of $('materials').children)b.setAttribute('aria-pressed',Number(b.dataset.m)===material);
  $('sizes').querySelector('small').textContent=fixed()?'定宽 16 px':'笔刷直径';
  for(const b of document.querySelectorAll('[data-r]')){
    b.disabled=fixed()&&b.dataset.r!=='0';
    b.setAttribute('aria-pressed',Number(b.dataset.r)===(fixed()?0:radius));
  }
}
function persist(){
  try{localStorage.setItem(storeKey,cells.join(''))}catch{note('浏览器未允许保存，此次修改仅留在当前页面')}
  dirty=true;states();
}
function record(before){
  if(before.every((v,i)=>v===cells[i]))return;
  undo.push(before);if(undo.length>64)undo.shift();redo=[];persist();
}
function historyMove(from,to){
  if(!from.length||playing||drag)return;
  to.push(cells);cells=from.pop();persist();
}
$('undo').onclick=()=>historyMove(undo,redo);$('redo').onclick=()=>historyMove(redo,undo);
$('reset').onclick=()=>{if(!playing&&!drag){let before=cells;cells=initialMap();lesson=false;dirty=true;record(before);home();note('已恢复初始地形 · 可撤销')}};
$('hit').onclick=()=>{
  collision=!collision;states();
  note(collision?'绿色可走，红色阻挡 · C 关闭':'碰撞检视已关闭');
};
$('grid').onclick=()=>{grid=!grid;states()};
$('trees').onclick=()=>{visible=!visible;dirty=true;states()};
$('info').onclick=()=>$('help').showModal();
$('close').onclick=()=>$('help').close();
const names=['草地','邮路','云海','木桥'];
let inspect=false,pointer=null;
$('inspect').onclick=()=>{inspect=!inspect;states()};
function showMask(){
  $('maskView').hidden=!inspect||playing||!pointer;
  if($('maskView').hidden)return;
  const x=Math.floor(((pointer.x-ox)/scale-T/2)/T),y=Math.floor(((pointer.y-oy)/scale-T/2)/T);
  const bits=mask(cells,x,y,material);
  const lines=[names[material]+'  '+bits.toString(2).padStart(4,'0')+'  = '+bits];
  ctx.strokeStyle='#fff1ac';ctx.lineWidth=1/scale;
  ctx.strokeRect(x*T+T/2,y*T+T/2,T,T);
  for(let j=0;j<2;j++){
    const row=[];
    for(let i=0;i<2;i++){
      const id=1<<(i+2*j),cx=(x+i)*T+T/2,cy=(y+j)*T+T/2;
      row.push(id+' '+names[at(cells,x+i,y+j)]);
      rect(ctx,cx-2,cy-2,5,5,'#101929');
      rect(ctx,cx-1,cy-1,3,3,bits&id?'#ffcd55':'#a9ccef');
    }
    lines.push(row.join('   '));
  }
  const text=lines.join('\n');
  if($('maskView').textContent!==text)$('maskView').textContent=text;
}
names.forEach((name,m)=>{
  const b=document.createElement('button'),preview=surface(32,20),im=preview.createImageData(32,20);
  const pix=new Uint32Array(im.data.buffer);
  for(let i=0;i<640;i++)pix[i]=tex[m][((i/32|0)+40)*PW+60+i%32];
  preview.putImageData(im,0,0);b.dataset.m=m;b.append(preview.canvas,name);
  b.insertAdjacentHTML('beforeend','<kbd>'+(m+1)+'</kbd>');
  b.onclick=()=>{material=m;states()};$('materials').append(b);
});
for(const b of document.querySelectorAll('[data-r]'))b.onclick=()=>{radius=Number(b.dataset.r);states()};
function camera(){
  const w=screenMap.width,h=screenMap.height;
  scale=Math.max(scale,w/PW,h/PH);
  focusX=clamp(focusX,w/scale/2,PW-w/scale/2);focusY=clamp(focusY,h/scale/2,PH-h/scale/2);
  ox=Math.round(w/2-focusX*scale);oy=Math.round(h/2-focusY*scale);
}
function resize(){
  screenMap.width=innerWidth;screenMap.height=innerHeight;
  normal=Math.max(1,Math.round(Math.min(innerWidth/640,innerHeight/360)));
  scale=normal;ctx.imageSmoothingEnabled=false;camera();states();
}
function home(){focusX=PW/2;focusY=PH/2;scale=lesson?Math.min(normal,Math.max(1,Math.floor(innerWidth/376))):normal;camera();states()}
function zoom(d,x=innerWidth/2,y=innerHeight/2){
  const before=scale;
  const next=d>0?Math.floor(scale)+1:Math.ceil(scale)-1;
  scale=clamp(next,Math.max(innerWidth/PW,innerHeight/PH,.5),Math.max(6,normal*3));
  focusX+=(x-innerWidth/2)*(1/before-1/scale);focusY+=(y-innerHeight/2)*(1/before-1/scale);
  camera();states();
}
$('minus').onclick=()=>zoom(-1);$('plus').onclick=()=>zoom(1);$('home').onclick=home;
addEventListener('resize',resize);resize();
screenMap.onwheel=e=>{e.preventDefault();zoom(-Math.sign(e.deltaY),e.clientX,e.clientY)};
function locate(e){return [Math.floor((e.clientX-ox)/scale/T),Math.floor((e.clientY-oy)/scale/T)]}
screenMap.oncontextmenu=e=>e.preventDefault();
screenMap.onpointerdown=e=>{
  if(drag||!e.isPrimary)return;
  screenMap.setPointerCapture(e.pointerId);
  const [x,y]=locate(e);
  if(playing)return;
  if(e.button!==0||keys.has(' ')){drag={pan:true,x:e.clientX,y:e.clientY};screenMap.style.cursor='grabbing';return}
  drag={x,y,before:cells.slice()};pencil(cells,x,y,x,y,radius,material);dirty=true;
};
screenMap.onpointermove=e=>{
  pointer={x:e.clientX,y:e.clientY};hover=locate(e);if(!drag)return;
  if(drag.pan){
    focusX+=(drag.x-e.clientX)/scale;focusY+=(drag.y-e.clientY)/scale;camera();drag.x=e.clientX;drag.y=e.clientY;
  }else{
    const [x,y]=hover;if(x===drag.x&&y===drag.y)return;
    pencil(cells,drag.x,drag.y,x,y,radius,material);dirty=true;drag.x=x;drag.y=y;
  }
};
function finish(){
  if(drag?.before)record(drag.before);
  drag=null;screenMap.style.cursor=playing?'default':'crosshair';
}
screenMap.onpointerup=screenMap.onpointercancel=screenMap.onlostpointercapture=finish;
screenMap.onpointerleave=()=>{hover=pointer=null};
addEventListener('blur',()=>{keys.clear();finish()});
function kind(x,y){return x<0||x>=PW||y<0||y>=PH?undefined:ground[Math.floor(y)*PW+Math.floor(x)]}
function pass(x,y){return canStand(world,x,y)}
function toggle(){
  if(drag)return;
  if(!playing){
    if(dirty)refresh();
    let best=Infinity,pos;
    for(let y=8;y<PH;y+=T)for(let x=8;x<PW;x+=T){
      const d=Math.hypot(x-focusX,y-focusY);
      if(d<best&&kind(x,y)!==SKY&&pass(x,y)){best=d;pos={x,y}}
    }
    if(world.postal&&pass(center(POST.start),center(POST.row)))pos={x:center(POST.start),y:center(POST.row)};
    if(!pos){note('请先画一块可落脚的陆地');return}
    Object.assign(hero,pos,{dir:1,step:0,done:false});
    focusX=hero.x;focusY=hero.y;
    $('walk').textContent=world.postal?'按 D 向右送信　·　Tab 返回编辑':'WASD 移动　·　Tab 返回编辑';
  }
  playing=!playing;keys.clear();hover=null;pointer=null;
  $('practice').hidden=playing;tips();
  if(!playing&&lesson)home();
  $('dock').hidden=playing;$('walk').hidden=!playing;
  $('play').querySelector('span').textContent=playing?'编辑':'试玩';
  $('mode').textContent=playing?'试玩':'编辑';
  screenMap.style.cursor=playing?'default':'crosshair';
  $('files').hidden=playing;$('reset').disabled=playing;$('trees').disabled=playing;states();
}
$('play').onclick=toggle;
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  const k=e.key.toLowerCase();keys.add(k);
  if(k==='tab'||k===' '||k.startsWith('arrow'))e.preventDefault();
  if(e.repeat||drag)return;
  if(k==='tab'||(k==='escape'&&playing))toggle();
  else if(k==='m')$('inspect').click();
  else if(k==='c'&&!e.ctrlKey&&!e.metaKey)$('hit').click();
  else if(k==='g')$('grid').click();
  else if(k==='t')$('trees').click();
  else if(e.ctrlKey&&k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  else if(e.ctrlKey&&k==='y'){e.preventDefault();$('redo').click()}
  else if(/^[1-4]$/.test(k)){material=Number(k)-1;states()}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function move(dt){
  const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
  const x=pressed('d','arrowright')-pressed('a','arrowleft'),y=pressed('s','arrowdown')-pressed('w','arrowup');
  if(x||y){
    const speed=80*dt/Math.hypot(x,y);
    if(x)hero.dir=x;
    const px=hero.x,py=hero.y;
    if(pass(hero.x+x*speed,hero.y))hero.x+=x*speed;
    if(pass(hero.x,hero.y+y*speed))hero.y+=y*speed;
    if(px!==hero.x||py!==hero.y)hero.step+=dt*5;
    else hero.step=0;
    if(!hero.done&&delivered(world,hero)){
      hero.done=true;$('walk').textContent='✓ 信已送达！　·　Tab 返回编辑';
    }else if(!hero.done&&world.postal&&x>0&&px===hero.x){
      $('walk').textContent='前方不通，按 Tab 回去搭桥或绕路';
    }else if(!hero.done&&world.postal&&px!==hero.x){
      $('walk').textContent='按 D 向右送信　·　Tab 返回编辑';
    }
  }else hero.step=0;
  focusX=hero.x;focusY=hero.y;camera();
}
$('save').onclick=()=>{
  if(dirty)refresh();
  const out=surface(PW,PH);out.imageSmoothingEnabled=false;
  drawWorld(out,world,0,null,true);
  const a=document.createElement('a');a.download='windpost.png';a.href=out.canvas.toDataURL();a.click();
};
function replaceMap(next){
  if(playing||drag)return;
  const before=cells;cells=next;lesson=false;dirty=true;record(before);home();
  $('projects').close();note('地图已载入 · 可撤销');
}
$('files').onclick=()=>{
  keys.clear();hover=pointer=null;
  $('feedback').textContent='打开和新建地图都可以撤销。';
  $('projects').showModal();
};
$('back').onclick=()=>$('projects').close();
$('empty').onclick=()=>replaceMap(new Uint8Array(W*H).fill(SKY));
$('grass').onclick=()=>replaceMap(new Uint8Array(W*H));
$('roll').onclick=()=>{$('seed').value=Math.floor(Math.random()*1000000)};
$('generate').onclick=()=>{
  if($('seed').reportValidity())replaceMap(islands($('seed').valueAsNumber));
};
$('exportImage').onclick=()=>$('save').click();
$('exportMap').onclick=()=>{
  const link=document.createElement('a');
  link.download='windpost.json';
  link.href='data:application/json;charset=utf-8,'+encodeURIComponent(encodeMap(cells));
  link.click();
};
$('openMap').onclick=()=>$('inputMap').click();
$('inputMap').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>65536)throw Error('File too large');
    const parsed=decodeMap(await file.text());
    if($('projects').open)replaceMap(parsed);
  }catch{
    $('feedback').textContent='无法打开，请选择本工具生成的 JSON 工程（最大 64 KiB）。原图已保留。';
  }
};
let last=0;
function draw(time){
  if(dirty)refresh();
  if(playing&&!document.querySelector('dialog[open]'))move(Math.min(.05,(time-last)*.001));
  last=time;
  ctx.setTransform(scale,0,0,scale,ox,oy);
  drawWorld(ctx,world,time,playing?hero:null);
  if(collision){
    if(!hitLayer)hitLayer=collisionLayer(world);
    ctx.drawImage(hitLayer,0,0);
    if(playing){
      rect(ctx,hero.x-3,hero.y-3,7,7,'#132739');rect(ctx,hero.x-2,hero.y-2,5,5,'#ffffc4');
    }
  }
  if(lesson&&!playing&&world.postal){
    for(let x=POST.start;x<=POST.end;x++){
      const type=x<=POST.west||x>=POST.east?ROAD:BRIDGE;
      if(at(cells,x,POST.row)===type)continue;
      ctx.fillStyle=type===ROAD?'#ffffec59':'#14325e55';
      ctx.fillRect(x*T,POST.row*T,T,T);
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.setLineDash([3,2]);
      ctx.strokeRect(x*T+1,POST.row*T+1,T-2,T-2);ctx.setLineDash([]);
    }
  }
  ctx.lineWidth=1/scale;
  if(grid){
    ctx.strokeStyle='#06254b70';ctx.beginPath();
    for(let x=0;x<PW;x+=T){ctx.moveTo(x,0);ctx.lineTo(x,PH)}
    for(let y=0;y<PH;y+=T){ctx.moveTo(0,y);ctx.lineTo(PW,y)}
    ctx.stroke();
  }
  if(hover&&!playing&&!drag?.pan&&!inspect){
    const [x,y]=hover;ctx.strokeStyle='#fff1ac';ctx.lineWidth=2/scale;
    const size=fixed()?0:radius;
    for(let j=-size;j<=size;j++)for(let i=-size;i<=size;i++)if(Math.hypot(i,j)<=size+.35){
      rect(ctx,(x+i)*T,(y+j)*T,T,T,'#fff4b330');ctx.strokeRect((x+i)*T,(y+j)*T,T,T);
    }
  }
  showMask();
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
