'use strict';
// Sampling is in world pixels, even when rendering a 1-pixel-wide strip of a chunk.
function makeStitcher(tiles,seed,makeSurface){
  const mod=(a,n)=>((a%n)+n)%n;
  const data=tiles.slice(0,2).map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data);
  // Offset each lane with a deterministic phase. Adjacent cells share a continuous course.
  const cache=new Map();
  function road(i,j){
    const key=i+','+j;
    if(cache.has(key))return cache.get(key);
    const band=Math.floor((j+7)/29),column=Math.floor((i+6)/45);
    const a=6.283*(random(147,band,seed)-random(147,0,42));
    const b=6.283*(random(318,column,seed)-random(318,0,42));
    const shift=Math.round((random(141,column+3,seed)-random(141,3,42))*10);
    const center=7+29*band+Math.round(2.35*Math.sin(i*.24+a)+1.55*Math.sin(i*.145+a*.42)
      +.48*Math.sin(i*.39+a)+2*(noise(i/13,band,seed+93)-.5));
    const fork=16+45*column+shift+Math.round(2.1*Math.sin(j*.31+b)+1.8*Math.sin(j*.13+b*.35));
    const cross=Math.abs(i-fork-.5)<1;
    const join=band=>column===0&&band===0||random(column,band,seed+245)>.37;
    const paved=Math.abs(j-center-.5)<1||cross&&(j<center?join(band):join(band+1));
    if(cache.size>=8192)cache.clear();
    cache.set(key,paved);
    return paved;
  }
  function roadMask(i,j){
    return +road(i,j)+2*road(i+1,j)+4*road(i,j+1)+8*road(i+1,j+1);
  }
  // The same four-corner weight function as the editable map, specialised for two surfaces.
  const lut=Array.from({length:16},(_,bits)=>{
    const result=new Uint8Array(T*T);
    for(let j=0;j<T;j++)for(let i=0;i<T;i++){
      result[j*T+i]=+(weight(bits,(i+.5)/T,(j+.5)/T)>.5);
    }
    return result;
  });
  function isRoad(x,y){
    const px=x-T/2,py=y-T/2;
    return lut[roadMask(Math.floor(px/T),Math.floor(py/T))][mod(py,T)*T+mod(px,T)];
  }
  // Resize before clipping. Otherwise a browser can round the scaled source rectangle
  // differently when half of a sprite falls on the next page.
  const variants=new Map();
  function stamp(c,tile,x,y,flip,size=tile.width){
    const key=tiles.indexOf(tile)+'/'+size+'/'+Number(flip);
    if(!variants.has(key)){
      const sprite=makeSurface(size,size);
      if(flip){sprite.translate(size,0);sprite.scale(-1,1)}
      sprite.drawImage(tile,0,0,size,size);
      variants.set(key,sprite.canvas);
    }
    c.drawImage(variants.get(key),x,y);
  }
  function spots(x0,y0,w,h){
    const list=[];
    // A 24px transparent PNG may cross a chunk boundary. Include its neighbouring cells.
    for(let j=Math.floor((y0-24)/32);j<=Math.floor((y0+h+24)/32);j++){
      for(let i=Math.floor((x0-24)/32);i<=Math.floor((x0+w+24)/32);i++){
        const x=i*32+8+Math.floor(random(i,j,seed+11)*16);
        const y=j*32+8+Math.floor(random(i,j,seed+17)*16);
        const cluster=noise(x/74,y/66,seed+6);
        if(random(i,j,seed+51)>.15+cluster*.63)continue;
        if([-10,0,10].some(b=>[-10,0,10].some(a=>isRoad(x+a,y+b))))continue;
        list.push({x,y,size:[14,18,20,24][Math.floor(random(i,j,seed+23)*4)],type:random(i,j,seed+88)<cluster+.13?2:3,flip:random(i,j,seed+111)>.5});
      }
    }
    return list;
  }
  // 0 repeated decoration, 1 base, 2 square road, 3 smoothed road, 4 composed.
  // 5 and 6 compare independent random pixels with a shared light field.
  function meadow(x,y){
    return .72*noise(x/87,y/72,seed+33)+.28*noise(x/35,y/29,seed+9);
  }
  function patch(x0,y0,w,h,mode=4){
    const c=makeSurface(w,h),image=c.createImageData(w,h),out=image.data;
    const stride=w+2,labels=new Uint8Array((h+2)*stride);
    if(mode>=2&&mode<=4){
      for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){
        const u=x+x0,v=y+y0;
        labels[(y+1)*stride+x+1]=mode===2?+road(Math.floor(u/T),Math.floor(v/T)):isRoad(u,v);
      }
    }
    for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
      const u=x+x0,v=y+y0,q=(y+1)*stride+x+1,t=labels[q];
      let sx=u,sy=v;
      if((mode===4||mode===5||mode===6)&&!t){
        sx+=Math.round(7*noise(u/59,v/42,seed+2));
        sy+=Math.round(7*noise(u/49,v/39,seed+4));
      }
      const k=4*(mod(sy,64)*64+mod(sx,64)),src=data[t];
      let light=0;
      if(mode>=3&&t){
        if(!labels[q-stride]||!labels[q-1])light=-60;
        else if(!isRoad(u,v-2)||!isRoad(u-2,v))light=-19;
        else if(!labels[q+stride]||!labels[q+1])light=23;
      }else if(mode>=3){
        if(labels[q-stride]||labels[q-1])light=-36;
        else if(labels[q+stride]||labels[q+1])light=25;
      }
      if((mode===4||mode===5||mode===6)&&!t){
        const area=mode===5?random(u,v,seed+33):meadow(u,v);
        light+=Math.round((area-.5)*7)*15;
        if((labels[q+stride]||labels[q+1])&&random(u,v,94)>.5)light+=14;
      }
      out[p]=src[k]+light*1.48;out[p+1]=src[k+1]+light;out[p+2]=src[k+2]+light*(light<0?-.26:.22);out[p+3]=255;
    }
    c.putImageData(image,0,0);
    if(mode===0){
      for(let j=Math.floor((y0-63)/64);j<=Math.floor((y0+h)/64);j++){
        for(let i=Math.floor((x0-63)/64);i<=Math.floor((x0+w)/64);i++){
          stamp(c,tiles[2],i*64+4-x0,j*64+7-y0,false);
          stamp(c,tiles[3],i*64+36-x0,j*64+31-y0,false);
        }
      }
    }else if(mode===4){
      for(const o of spots(x0,y0,w,h))stamp(c,tiles[o.type],o.x-x0-o.size/2,o.y-y0-o.size/2,o.flip,o.size);
    }
    return c.canvas;
  }
  return {patch,spots,roadMask,road,isRoad,meadow};
}
function tileCache(stitcher,makeSurface){
  const size=256,limit=36,pages=new Map();
  function view(x,y,w,h){
    const out=makeSurface(w,h);
    for(let j=Math.floor(y/size);j<=Math.floor((y+h-1)/size);j++){
      for(let i=Math.floor(x/size);i<=Math.floor((x+w-1)/size);i++){
        const key=i+','+j;
        const tile=pages.get(key)||stitcher.patch(i*size,j*size,size,size);
        pages.delete(key);pages.set(key,tile);
        if(pages.size>limit)pages.delete(pages.keys().next().value);
        out.drawImage(tile,i*size-x,j*size-y);
      }
    }
    return out.canvas;
  }
  return {view,pages,size,limit};
}
