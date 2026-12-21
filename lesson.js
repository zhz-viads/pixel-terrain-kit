'use strict';
const byId=id=>document.getElementById(id);
function makeSurface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;return g;
}
const pages=[
  ['两种拼法',0,4,'整块复制','分开拼接','先找最显眼的重复','同一朵红花，总跟着同一块石头出现，眼睛一下就能看出格子。把草、路当底图，花和石头单独摆，就能打破这条规律。','拖动白线，盯住左边的红花，再看右边。'],
  ['拆出地表和点缀',0,1,'花石固定','只铺草底','先把花和石头拿掉','这里的草地是一张 64 × 64 的小图，相邻两边过渡连续。把最显眼的花和石头单独存成透明 PNG，它们就能出现在任意位置。','试着换一张能无缝平铺的草地。底图四条边越协调，接缝越不显眼。'],
  ['用四角接上路面',2,3,'方格路','四角拼接','把拐角接顺','相邻四格的中心围成一个小方框。每个像素看四个角离自己有多近，属于路面的权重加起来超过一半，才显示路面。直路保持等宽，拐角自然收圆。','留意岔路的内角。换一张路面贴图，路线仍然不变。'],
  ['画出深浅层次',5,6,'逐点随机','成片明暗','一片草共享一种光','每个像素各抽一次深浅，远看像雪花。换成稀疏的明暗采样点，在相邻点之间平滑过渡，再叠细小的草叶，远近就有了层次。','试着眯眼看。右边仍然能看见深浅分区，左边只剩差不多的绿色。'],
  ['让草地有疏有密',3,4,'只有地面','疏密与明暗','花有花丛，草有深浅','先让相邻区域共享明暗，再把花和石头分散到不同位置。花丛大小有变化，路面附近主动留白。只要种子和坐标不变，回到原地就能看到同一丛花。','按「随机」，比较花丛、草色和路口的位置。输入原种子可以复现。'],
  ['种子与大世界',4,4,'','','地图可以边走边拼','试着往任意方向拖动。种子和世界坐标共同决定道路、深浅和点缀。这里按 256 × 256 像素分块，只生成镜头碰到的区域。花和路用全局坐标定位，跨过块边时能接起来。','拖远以后点「回原点」。缓存最多保留 36 块，丢掉旧块也能重建。']
];
const names=['草地','路面','花丛','石子'];
const original=makeMaterials(makeSurface);
const layers=original.slice();
const screen=byId('sample'),g=screen.getContext('2d'),width=screen.width,height=screen.height;
let seed=42,chapter=0,engine,cache,first,second,chosen=0,drag=null,px=0,py=0,request=0,zoom=1;
function paintSample(){
  if(chapter===5){
    g.drawImage(cache.view(px,py,width*zoom,height*zoom),0,0,width,height);
    byId('where').textContent='X '+px+'　Y '+py+'　 /　缓存 '+cache.pages.size+' 块';
    return;
  }
  const k=Number(byId('compare').value);
  byId('divider').style.left=k+'%';
  g.drawImage(second,0,0);
  if(k>0){
    const part=Math.round(width*k/100);
    g.drawImage(first,0,0,part,height,0,0,part,height);
  }
}
function selectChapter(n){
  chapter=n;drag=null;
  const [name,i,j,left,right,key,idea,tip]=pages[n];
  const explore=chapter===5;
  for(const el of byId('chapters').children)el.setAttribute('aria-pressed',el.dataset.id===String(n));
  for(const id of ['labels','compare','divider'])byId(id).hidden=explore;
  byId('stage').classList.toggle('explore',explore);
  byId('where').hidden=!explore;byId('panbar').hidden=!explore;
  byId('hint').textContent=explore?'拖动探索':'拖动白线，对照同一组素材';
  byId('left').textContent=left;byId('right').textContent=right;
  byId('key').textContent=key;byId('idea').textContent=idea;byId('try').textContent=tip;
  if(!explore){
    first=engine.patch(0,0,width,height,i);
    second=engine.patch(0,0,width,height,j);
    byId('compare').value=n===0?39:50;
  }
  paintSample();
}
function rebuild(){
  engine=makeStitcher(layers,seed,makeSurface);cache=tileCache(engine,makeSurface);
  byId('number').value=seed;
  for(const [i,b] of Array.from(byId('cards').children).entries())b.firstChild.replaceWith(layers[i]);
  selectChapter(chapter);
}
pages.forEach(([title],i)=>{
  const b=document.createElement('button');b.dataset.id=i;
  b.innerHTML='<span>0'+(i+1)+'</span>'+title;
  b.onclick=()=>selectChapter(i);
  byId('chapters').append(b);
});
names.forEach((name,i)=>{
  const b=document.createElement('button'),size=i<2?64:24;
  b.innerHTML='<span></span><div>'+name+'<small>'+size+' × '+size+'</small></div>';
  b.title='替换'+name+' PNG';b.onclick=()=>{chosen=i;byId('local').click()};
  byId('cards').append(b);
});
byId('compare').oninput=paintSample;
function setSeed(value){
  seed=value;
  if(chapter===1)chapter=0;
  rebuild();
  byId('message').textContent='世界种子 '+seed+' · 输入相同的数字，可复现当前地图。';
}
byId('seedForm').onsubmit=e=>{e.preventDefault();setSeed(byId('number').valueAsNumber)};
byId('seed').onclick=()=>{
  setSeed((seed+1+Math.floor(Math.random()*999999))%1000000);
};
byId('zoomOut').onclick=()=>{
  zoom=zoom===1?2:1;byId('zoomOut').textContent=zoom===1?'拉远':'拉近';paintSample();
};
byId('homeView').onclick=()=>{px=py=0;paintSample()};
byId('restore').onclick=()=>{
  request++;layers.splice(0,4,...original);seed=42;px=py=0;zoom=1;byId('zoomOut').textContent='拉远';rebuild();
  byId('message').textContent='已还原四张示例图。';
};
async function replaceImage(file,i){
  const job=++request;
  if(file.type!=='image/png'||file.size>8*1024*1024)throw Error('请选择小于 8 MiB 的 PNG。');
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    if(job!==request)return;
    if(image.width!==image.height||image.width>2048)throw Error('请选择边长不超过 2048 像素的正方形 PNG。');
    const size=i<2?64:24,c=makeSurface(size,size);c.drawImage(image,0,0,size,size);
    if(i<2&&c.getImageData(0,0,size,size).data.some((v,k)=>k%4===3&&v!==255)){
      throw Error('草地和路面需要不透明的底图。');
    }
    layers[i]=c.canvas;
    if(chapter===1&&i===1||chapter===2&&i>1||chapter===3&&i!==0)chapter=0;
    rebuild();
    byId('message').textContent=names[i]+'已替换，为本地预览，刷新即还原。';
  }finally{URL.revokeObjectURL(url)}
}
byId('local').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(file)try{await replaceImage(file,chosen)}catch(err){
    byId('message').textContent=err instanceof DOMException?'图片解码失败，原素材已保留。':err.message;
  }
};
screen.onpointerdown=e=>{
  if(chapter!==5||!e.isPrimary)return;
  screen.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,px,py};
};
screen.onpointermove=e=>{
  if(!drag)return;
  px=drag.px+Math.round((drag.x-e.clientX)*width*zoom/screen.clientWidth);
  py=drag.py+Math.round((drag.y-e.clientY)*height*zoom/screen.clientHeight);
  paintSample();
};
screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=()=>drag=null;
byId('saveView').onclick=()=>{
  const link=document.createElement('a');
  link.href=screen.toDataURL();link.download='windpost-'+seed+'.png';link.click();
};
rebuild();
