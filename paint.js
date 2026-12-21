'use strict';
function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  return ctx;
}
function rect(c,x,y,w,h,col){
  c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.round(w),Math.round(h));
}
function oval(c,x,y,w,h,col){
  for(let j=-h;j<=h;j++){
    const dx=Math.round(w*Math.sqrt(1-j*j/(h+.25)**2));
    rect(c,x-dx,y+j,2*dx+1,1,col);
  }
}
function line(c,x,y,u,v,col,r=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
  for(let i=0;i<=n;i++)rect(c,x+(u-x)*i/n,y+(v-y)*i/n,r,r,col);
}
function color(s){
  return (0xff000000|parseInt(s.slice(0,2),16)|parseInt(s.slice(2,4),16)<<8|parseInt(s.slice(4),16)<<16)>>>0;
}
const palette=s=>s.split(' ').map(color);
const turf=palette('264755 266057 42835a 73a251 92b950 adc954 c4d95a dfe971 f5f59c');
const pathColors=palette('875049 b96a47 d78b51 e8a95b f2be6b f8ce80 fce299 fff1bc');
const timber=palette('4a3341 7e4441 ad5f43 d47d49 ea9854 faba67 ffdb93');
const rock=palette('343356 503c60 71465d 925164 ab605a cb7357 de8c58 f3a660');
const paper=surface(PW,PH),base=surface(PW,PH);
const tex=Array.from({length:4},()=>new Uint32Array(PW*PH));
function sky(){
  const c=surface(PW,PH);
  const colors=[[47,131,189],[84,178,210],[134,214,224],[249,221,181],[255,184,155]];
  for(let y=0;y<PH;y+=2){
    const h=y/PH*4,i=Math.floor(h),f=h-i;
    const rgb=colors[i].map((v,j)=>Math.round(v*(1-f)+colors[i+1][j]*f));
    rect(c,0,y,PW,2,'rgb('+rgb.join(',')+')');
  }
  for(let i=0;i<270;i++){
    const x=random(i,10)*PW,y=random(i,22)*PH;
    rect(c,x,y,12+random(i,51)*71,1+random(i,36)*2,'#ffffed32');
  }
  function cloud(x,y,w,k){
    const p=y<410?['#95cede','#cae7e6','#fff1d6','#fffde9']:['#e5abc0','#ffcfbd','#ffe8cf','#fff6df'];
    const group=Array.from({length:24},(_,i)=>{
      const a=(i/23-.5)*2;
      return [x+a*w,y-(1-a*a)*w*(.09+random(i,k)*.22),w*(.08+.18*random(i,11,k))];
    });
    for(let layer=0;layer<4;layer++){
      for(let [a,b,r] of group){
        const size=Math.floor(r*(1-layer*.09));
        oval(c,a-layer,b-layer*w*.037,size,Math.floor(size*.82),p[layer]);
      }
      rect(c,x-w-1,y-layer*w*.049,w*2,3,p[layer]);
    }
    for(let i=0;i<20;i++){
      rect(c,x-w*1.2+random(i,k,64)*w*2.1,y+random(i,k,6)*w*.32,w*random(i,k,13)*.47+7,i%4+1,p[i%3]);
    }
  }
  for(let row=0;row<5;row++)for(let i=0;i<6;i++){
    const x=i*230+(row%2?-67:25),y=110+row*154+Math.floor(random(i,row)*51);
    cloud(x,y,64+Math.floor(random(i,row,11)*67),row*6+i+11);
  }
  for(const [x,y,w] of [[552,303,26],[595,312,10],[344,533,15],[122,350,35],[829,502,24],[710,120,18],[982,150,30]]){
    for(let i=-w;i<=w;i++){
      const d=1-Math.abs(i)/w;
      const h=(.5+.5*random(i>>2,x))*w*d;
      rect(c,x+i,y,1,h+1,'#7999be');rect(c,x+i,y-2,1,3,'#75a9b6');
      if(i%5===0)rect(c,x+i,y-2,1,h*.7,'#87b9c5');
    }
    for(let j=0;j<7;j++)oval(c,x+(random(j,y)-.5)*w*1.5,y-3,3+j%3,3+j%5,'#78adb5');
    rect(c,x+2,y,2,w*2,'#fff4e2a0');
  }
  return new Uint32Array(c.getImageData(0,0,PW,PH).data.buffer);
}
function textures(){
  tex[SKY]=sky();
  for(let y=0,p=0;y<PH;y++)for(let x=0;x<PW;x++,p++){
    const r=random(x,y),n=noise(x/27,y/17),g=noise(x/6,y/5,3);
    tex[GRASS][p]=turf[clamp(Math.floor(2.15+n*4.4+(g-.5)*3.2+(r-.5)*1.3),2,7)];
    const grains=noise(x/5,y/4,215);
    tex[ROAD][p]=pathColors[clamp(Math.floor(3.68+grains*1.6+(r-.45)*.73),3,6)];
    const board=random(x>>3,y>>4,31)>.43?1:0;
    tex[BRIDGE][p]=timber[x%8===0?0:x%8===1?6:x%8===7?2:3+board+(r>.86?1:0)];
  }
  for(let k=0;k<28500;k++){
    const x=2+Math.floor(random(k,52)*(PW-6)),y=4+Math.floor(random(k,8)*(PH-6)),p=y*PW+x;
    const h=1+Math.floor(random(k,15)*3);
    tex[GRASS][p+1]=turf[3];
    for(let j=0;j<h;j++){
      tex[GRASS][p-j*PW]=turf[2];tex[GRASS][p+1-(j+1)*PW]=turf[j===h-1?8:6];
    }
    if(k<10300){
      const w=1+Math.floor(random(k,83)**2*3);
      for(let i=0;i<w;i++){
        tex[ROAD][p+i]=pathColors[k%3===0?3:6];
        tex[ROAD][p+i+PW]=pathColors[k%3===0?4:3];
      }
    }
  }
  for(let y=37;y<60;y++)for(let x=59;x<95;x++){
    if(y===44||y===45)tex[SKY][y*PW+x]=color('fffae5');
  }
}
function raster(a){
  const field=terrain(a),im=paper.createImageData(PW,PH),pixels=new Uint32Array(im.data.buffer);
  const kind=(x,y)=>field[clamp(y,0,PH-1)*PW+clamp(x,0,PW-1)];
  // Each column remembers the last solid ledge. The underside is visual only.
  for(let x=0;x<PW;x++){
    let ledge=-100,cap=SKY,height=0,shade=0;
    for(let y=0;y<PH;y++){
      const p=y*PW+x,t=field[p];
      let v=tex[t][p];
      if(t===SKY){
        const d=y-ledge;
        if(cap===BRIDGE&&d<=4)v=timber[d===1||d===4||x%8===0?0:1];
        else if(d<=height&&cap!==BRIDGE){
          const band=d<5?2:d<height*.53?1:d<height*.78?0:-2;
          v=rock[clamp(shade+band+(random(x,y,9)>.88?1:0),0,7)];
          if(d===height||d===1)v=rock[0];
          const moss=2+Math.floor(3*noise(x/4,ledge/11,3)+random(x>>1,12)**6*15);
          if(d<=moss)v=turf[d===moss?0:d===1?3:d<4?2:1];
          if(d>4&&d<moss&&x%3===0)v=turf[4];
        }
      }else{
        if(kind(x,y+1)===SKY){
          ledge=y;cap=t;
          height=12+Math.floor(25*noise(x/36,y/30,71)+random(x>>3,y>>4)*14+random(x>>1,1)*6);
          shade=Math.floor(random(x>>3,41)*3+random(x>>1,7)*1.5+1.4);
        }
        const north=kind(x,y-1),south=kind(x,y+1),left=kind(x-1,y),right=kind(x+1,y);
        if(t===GRASS){
          if(south===SKY||left===SKY||right===SKY)v=turf[1];
          else if(north===SKY||kind(x,y+2)===SKY)v=turf[8];
          else if(north===ROAD||left===ROAD)v=turf[3];
          else if(south===ROAD)v=turf[7];
        }else if(t===ROAD){
          if(north===GRASS||left===GRASS)v=pathColors[1];
          else if(kind(x,y-2)===GRASS||kind(x-2,y)===GRASS)v=pathColors[3];
          else if(south===GRASS||right===GRASS)v=pathColors[6];
        }else{
          const northEdge=north!==BRIDGE,southEdge=south!==BRIDGE;
          if(northEdge||southEdge)v=timber[0];
          else if(kind(x,y-2)!==BRIDGE||kind(x,y+2)!==BRIDGE)v=timber[6];
          else if(kind(x,y-4)!==BRIDGE||kind(x,y+4)!==BRIDGE)v=timber[x%8===4?0:2];
          else if((left===SKY||right===SKY)&&!northEdge)v=timber[1];
        }
      }
      pixels[p]=v;
    }
  }
  paper.putImageData(im,0,0);
  return field;
}
textures();
