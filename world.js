'use strict';
const W=72, H=48, T=16, PW=W*T, PH=H*T;
const GRASS=0, ROAD=1, SKY=2, BRIDGE=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function random(x,y,s=0){
  let z=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041)|0;
  z=Math.imul(z^z>>>13,1274126177);
  return ((z^z>>>16)>>>0)/4294967296;
}
function noise(x,y,s=0){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  return ((1-u)*random(i,j,s)+u*random(i+1,j,s))*(1-v)
    +((1-u)*random(i,j+1,s)+u*random(i+1,j+1,s))*v;
}
// Windpost's two terminals share a route. Side islands stay outside the practice area.
const POST={start:25,end:46,row:24,west:32,east:39};
function practiceMap(stage=0){
  const a=new Uint8Array(W*H).fill(SKY);
  const banks=[
    [23,23,9.8,6.1],[28,24,4.7,3.2],[20,20,5.8,3.1],[17,26,4.1,3.7],
    [48,23,9.3,6.4],[43,24,4.5,3.5],[54,22,5,3.6],[51,27,6.2,3.7],
    [9,14,3.5,2],[32,11,4,2.5],[60,12,6.8,3.8],[38,34,3,1.9],
    [17,37,7,3.4],[54,39,8.1,3.7],[65,29,2.5,1.6],[7,24,1.9,1.3]
  ];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const dx=x+(noise(x/4,y/3,23)-.5)*2,dy=y+(noise(x/3,y/3,55)-.5)*2.2;
    if(banks.some(([i,j,w,h])=>((dx-i)/w)**2+((dy-j)/h)**2<1))a[y*W+x]=GRASS;
  }
  const {west,east,row,start,end}=POST;
  for(let j=row-1;j<=row+1;j++){
    for(let i=start;i<=end;i++)a[j*W+i]=i>west&&i<east?SKY:GRASS;
  }
  for(const [x,y,u,v] of [[17,21,20,21],[20,21,20,24],[20,24,start-1,24],[end+1,24,52,24],[52,24,52,26],[52,26,54,26]]){
    pencil(a,x,y,u,v,0,ROAD);
  }
  if(stage>=1)pencil(a,start,row,end,row,0,ROAD);
  if(stage>=2)pencil(a,west+1,row,east-1,row,0,BRIDGE);
  return a;
}
function initialMap(){return practiceMap(2)}
function at(a,x,y){return a[clamp(y,0,H-1)*W+clamp(x,0,W-1)]}
// Corner masks in NW, NE, SW, SE order. Vertex jitter is shared by all materials.
function mask(a,x,y,m){
  return (at(a,x,y)===m?1:0)|(at(a,x+1,y)===m?2:0)|
    (at(a,x,y+1)===m?4:0)|(at(a,x+1,y+1)===m?8:0);
}
function weight(bits,u,v){
  return ((bits&1?1-u:0)+(bits&2?u:0))*(1-v)+
    ((bits&4?1-u:0)+(bits&8?u:0))*v;
}
function terrain(a){
  const field=new Uint8Array(PW*PH),codes=new Uint8Array(4);
  for(let j=-1;j<H;j++)for(let i=-1;i<W;i++){
    for(let k=0;k<4;k++) codes[k]=mask(a,i,j,k);
    // Keep built surfaces aligned to the grid. Natural edges share world-space jitter.
    const rough=codes[ROAD]||codes[BRIDGE]?0:3;
    const uniform=codes.indexOf(15),left=i*T+8,top=j*T+8;
    for(let y=Math.max(0,top);y<Math.min(PH,top+T);y++){
      if(uniform>=0){field.fill(uniform,y*PW+Math.max(0,left),y*PW+Math.min(PW,left+T));continue}
      for(let x=Math.max(0,left);x<Math.min(PW,left+T);x++){
        const u=clamp((x-left+.5+(noise(x/5,y/4,712)-.5)*rough)/T,0,1);
        const v=clamp((y-top+.5+(noise(x/5,y/4,238)-.5)*rough)/T,0,1);
        let best=-1,id=0;
        for(let k=0;k<4;k++){
          const score=weight(codes[k],u,v);
          if(score>best){best=score;id=k}
        }
        field[y*PW+x]=id;
      }
    }
  }
  return field;
}
function stroke(a,x,y,u,v,r,m,paintable=()=>true){
  const steps=Math.max(1,Math.abs(x-u),Math.abs(y-v));
  for(let n=0;n<=steps;n++){
    const cx=Math.round(x+(u-x)*n/steps),cy=Math.round(y+(v-y)*n/steps);
    for(let j=cy-r;j<=cy+r;j++)for(let i=cx-r;i<=cx+r;i++){
      if(i>=0&&j>=0&&i<W&&j<H&&Math.hypot(i-cx,j-cy)<=r+.35&&paintable(a[j*W+i]))a[j*W+i]=m;
    }
  }
}
// One-cell roads and bridges get an orthogonal connector at diagonal steps.
function pencil(a,x,y,u,v,r,m){
  if(m!==ROAD&&m!==BRIDGE)return stroke(a,x,y,u,v,r,m);
  const allowed=old=>m===BRIDGE?(old===SKY||old===BRIDGE):(old===GRASS||old===ROAD);
  const steps=Math.max(1,Math.abs(x-u),Math.abs(y-v));
  let lastX=x,lastY=y;
  for(let i=0;i<=steps;i++){
    const cx=Math.round(x+(u-x)*i/steps),cy=Math.round(y+(v-y)*i/steps);
    if(cx!==lastX&&cy!==lastY){
      if(allowed(at(a,cx,lastY)))stroke(a,cx,lastY,cx,lastY,0,m,allowed);
      else stroke(a,lastX,cy,lastX,cy,0,m,allowed);
    }
    stroke(a,cx,cy,cx,cy,0,m,allowed);
    lastX=cx;lastY=cy;
  }
}
function walkable(field,x,y){
  return x>=4&&x<PW-4&&y>=5&&y<PH-4&&field[Math.floor(y)*PW+Math.floor(x)]!==SKY;
}
// The file stores the actual edits. A generator seed is never required to reopen it.
function encodeMap(a){
  if(!(a instanceof Uint8Array)||a.length!==W*H||a.some(v=>v>BRIDGE))throw Error('Invalid tiles');
  const rows=Array.from({length:H},(_,j)=>a.subarray(j*W,(j+1)*W).join(''));
  return JSON.stringify({format:'pixel-terrain',version:1,width:W,height:H,tileSize:T,rows},null,2);
}
function decodeMap(text){
  if(typeof text!=='string'||text.length>65536)throw Error('Invalid input size');
  const data=JSON.parse(text);
  if(data?.format!=='pixel-terrain'||data.version!==1||data.width!==W||data.height!==H||
    data.tileSize!==T||!Array.isArray(data.rows)||data.rows.length!==H||
    data.rows.some(row=>typeof row!=='string'||row.length!==W||/[^0-3]/.test(row)))throw Error('Invalid project');
  return Uint8Array.from(data.rows.join(''),Number);
}
function islands(seed){
  if(!Number.isInteger(seed)||seed<0||seed>999999)throw Error('Invalid seed');
  const a=new Uint8Array(W*H).fill(SKY);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const dx=(x-W/2)/(W*.5),dy=(y-H/2)/(H*.5);
    const height=.54*noise(x/14,y/12,seed)+.29*noise(x/6,y/6,seed+1)+.17*noise(x/3,y/3,seed+2);
    const edge=.34*(dx*dx+dy*dy),summit=.7*Math.max(0,1-3*Math.hypot(dx,dy));
    if(height+summit-edge>.34)a[y*W+x]=GRASS;
  }
  return a;
}
if(typeof module!=='undefined')module.exports={W,H,T,PW,PH,GRASS,ROAD,SKY,BRIDGE,POST,practiceMap,pencil,walkable,initialMap,mask,terrain,stroke,weight,encodeMap,decodeMap,islands};
