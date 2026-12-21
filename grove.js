'use strict';
// Build each crown from discrete, lit leaf clusters, then cache the resulting sprite.
function plant(seed,type){
  const c=surface(80,90),r=(i,j=0)=>random(i,j,seed);
  const p=[
    ['#3d3553','#683550','#9b4747','#ca5144','#e87236','#f8a02e','#ffca45','#fff08b'],
    ['#293954','#234e5b','#236569','#27837a','#3ca282','#6fbe76','#aade70','#f1f693'],
    ['#45385a','#5c4a65','#726079','#95838a','#ae9990','#d1b99b','#f5d598','#fff5cc'],
    ['#324662','#266258','#427c56','#599954','#86b448','#afd149','#dee671','#fff4ae']
  ][type];
  function bunch(x,y,w,h,bias){
    for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){
      const d=(i/w)**2+(j/h)**2;
      const light=noise((x+i)/3.4,(y+j)/2.8,seed);
      if(d>.77+light*.52)continue;
      const tone=3.35+bias-j/h*2.4-i/w*1.5+(light-.48)*4+(r(i+x,j+y)-.5)*1.25;
      rect(c,x+i,y+j,1,1,p[clamp(Math.round(tone-(d>.81?1:0)),0,7)]);
    }
  }
  if(type===2){
    bunch(40,77,10,7,-1);bunch(49,80,6,4,0);bunch(33,81,4,2,0);
  }else if(type===3){
    bunch(40,75,11,8,-.5);bunch(46,79,8,5,.4);bunch(33,80,7,4,-.6);
    for(let i=0;i<9;i++)rect(c,29+r(i,2)*19,69+r(i,3)*10,2,2,i%2?'#fff6cb':'#ff784e');
  }else{
    for(let i=0;i<5;i++){
      const dx=(i%2?1:-1)*(10+i*3);
      line(c,38,63+i*2,38+dx,56-i*4,'#3a3049',4);
      line(c,38,64+i*2,38+dx,56-i*4,'#aa5c3b',2);
    }
    rect(c,35,46,10,38,'#352e49');rect(c,36,48,6,35,'#834540');rect(c,37,62,2,20,'#ce7946');
    line(c,37,77,28,83,'#453248',3);line(c,42,76,48,83,'#453248',3);
    bunch(41,46,28,22,-1.6);
    for(let i=0;i<24;i++){
      const x=(i%6-2.5)*8+39+(r(i,7)*6|0),y=55-(i/6|0)*10+(r(i,1)*5|0)+Math.abs(x-40)*.18|0;
      bunch(Math.floor(x),y,8+(r(i,4)*5|0),7+(r(i,12)*4|0),i<6?-1.3:i<12?-.5:.4);
    }
    bunch(36,20,15,11,.65);
    for(let i=0;i<36;i++)rect(c,13+r(i,5)*54,46+r(i,8)*30,2,1,p[i%3+3]);
  }
  return c.canvas;
}
const sprites=Array.from({length:4},(_,k)=>Array.from({length:6},(_,i)=>plant(i+7,k)));
function landscaping(a,field,visible){
  base.drawImage(paper.canvas,0,0);
  const items=[];
  if(!visible)return items;
  for(let k=0;k<5500;k++){
    const x=4+Math.floor(random(k,91)*(PW-8)),y=8+Math.floor(random(k,31)*(PH-12));
    if(field[y*PW+x]!==GRASS)continue;
    const f=noise(x/26,y/24,230);
    if(f>.55){
      const h=3+Math.floor(random(k,81)*5);
      rect(base,x,y-h,1,h,'#408452');
      rect(base,x-1,y-h,3,2,f>.73?'#fd6a3c':k%3?'#fffed7':'#fff07d');
      rect(base,x,y-h+1,1,1,'#f5a23d');
    }else if(field[(y-4)*PW+x]===GRASS){
      for(let i=-1;i<=1;i++){
        const h=2+Math.floor(random(i,k)*4);
        rect(base,x+i*2,y-h,1,h,'#58973f');rect(base,x+i*3,y-h-1,1,2,'#e3f276');
      }
    }
  }
  function add(x,y,t,s,k){
    const radius=t<2?12:6;
    if(x<12||y<12||x>=PW-12||y>=PH-12)return;
    for(let j=-radius;j<=radius;j+=3)for(let i=-radius;i<=radius;i+=3){
      if(field[(y+j)*PW+x+i]!==GRASS)return;
    }
    if(x>290&&x<888&&y>286&&y<453){
      if(x>338&&x<458||x>684&&x<814||y>373&&y<449)return;
    }
    if(items.some(o=>Math.abs(o.x-x)<(o.r+radius)*1.6&&Math.abs(o.y-y)<(o.r+radius)*1.3))return;
    const w=Math.round(s*80),h=Math.round(s*90);
    items.push({x,y,t,img:sprites[t][k%6],w,h,r:radius});
    oval(base,x+5,y,Math.floor(s*(t<2?23:10)),Math.floor(s*(t<2?8:4)),'#24455f5e');
  }
  const pins=[[18,20,0],[20,19,1],[29,21,0],[42,21,1],[53,20,0],[50,20,1],[50,28,0],[22,27,0],[22,21,3],[47,26,2],[40,22,3]];
  pins.forEach(([x,y,t],k)=>add(x*T+8,y*T+8,t,.89,k));
  for(let k=1;k<1400;k++){
    const x=22+Math.floor(random(k,4,87)*(PW-44)),y=24+Math.floor(random(k,52,99)*(PH-45));
    if(k<500&&noise(x/100,y/63,221)<.39)continue;
    const type=k<500?(random(k,33)>.6?0:1):k%3===0?2:3;
    add(x,y,type,.56+random(k,112)*.53,k);
  }
  return items.sort((a,b)=>a.y-b.y);
}
