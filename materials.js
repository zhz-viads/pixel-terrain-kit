'use strict';
// A browser and a headless renderer can use the same four pixel drawings.
// makeSurface(w,h) returns a CanvasRenderingContext2D.
function makeMaterials(makeSurface){
  const grass=makeSurface(64,64),road=makeSurface(64,64);
  const flowers=makeSurface(24,24),stones=makeSurface(24,24);
  const put=(c,x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)};
  const green=['#386741','#53924a','#6bab4d','#7ebb50','#92c455','#a6d563','#c7e971','#e5f891'];
  const sand=['#b36e46','#d38f52','#e4a959','#edb865','#f2c579','#f7d085','#ffdc96','#ffecae'];
  // Interpolate a periodic lattice. The right neighbour of the last sample is the first.
  function period(x,y,n,seed){
    const u=x*n/64,v=y*n/64,i=Math.floor(u),j=Math.floor(v);
    const mix=(a,b,f)=>a+(b-a)*f*f*(3-2*f);
    const row=b=>mix(random(i,b%n,seed),random((i+1)%n,b%n,seed),u-i);
    return mix(row(j),row(j+1),v-j);
  }
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const broad=period(x,y,4,102),detail=period(x,y,12,86),grain=random(x,y,17);
    const g=Math.floor(3.75+(broad-.5)*2.25+(detail-.5)*1.7+(grain-.5)*1.45);
    put(grass,x,y,1,1,green[g]);
    put(road,x,y,1,1,sand[Math.floor(4.23+(detail-.5)*1.8+(grain-.5)*.85)]);
  }
  function dot(c,x,y,color){put(c,(x+64)%64,(y+64)%64,1,1,color)}
  for(let i=0;i<123;i++){
    const x=Math.floor(random(i,5,12)*64),y=Math.floor(random(i,53,92)*64);
    const h=1+Math.floor(random(i,22)*3);
    for(let j=0;j<h;j++){
      dot(grass,x,y-j,green[1+(i%2)]);dot(grass,x+1,y-j-1,green[j===h-1?6:5]);
    }
    if(i%3===0){dot(grass,x-1,y-1,green[3]);dot(grass,x-2,y-2,green[5])}
    if(i%2===0){
      const width=i%3+1;
      for(let j=0;j<width;j++){
        dot(road,x+j,y,sand[i%4?6:3]);dot(road,x+j,y+1,sand[i%4?2:4]);
      }
    }
  }
  function tuft(c,x,y){
    put(c,x-3,y,7,1,'#537e42');put(c,x-2,y-1,5,1,'#2c7549');
    put(c,x-3,y-3,2,2,'#46943e');put(c,x-3,y-3,2,1,'#95ce4d');
    put(c,x,y-4,1,4,'#327440');put(c,x+1,y-3,2,2,'#72b844');
    put(c,x+2,y-4,2,1,'#d1ec6a');
  }
  for(const [x,y,h,id] of [[7,16,7,0],[15,14,9,1],[18,19,6,0],[11,21,6,2]]){
    const c=flowers;
    tuft(c,x,y);put(c,x,y-h,1,h,'#305f3f');put(c,x+1,y-h,1,h-3,'#84b936');
    const p=[['#efad49','#fff3bb','#fffdeb'],['#af4238','#ff6946','#ffa876'],['#c9692a','#ffbd2f','#fff475']][id];
    put(c,x-2,y-h-1,5,4,p[0]);put(c,x-1,y-h-2,3,5,p[1]);
    put(c,x-3,y-h-1,7,2,p[1]);put(c,x-1,y-h-3,2,3,p[2]);
    put(c,x-3,y-h-1,2,1,p[2]);put(c,x-1,y-h,2,2,id===2?'#b85834':'#ffb027');
  }
  const stone=['#344959','#536166','#778782','#a7b09e','#d3d3ad','#fff1c8'];
  function pebble(x,y,w,h){
    for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){
      const d=(i/w)**2+(j/h)**2;
      if(d>1.1+random(x+i,y+j)*.16)continue;
      const q=j>h*.6||d>.94?0:j>h*.25?1:j<-h*.51&&i<w*.35?4:j<0&&i<w*.38?3:2;
      put(stones,x+i,y+j,1,1,stone[q]);
    }
    put(stones,x-2,y-h+1,3,1,stone[5]);
  }
  tuft(stones,16,14);pebble(9,13,7,5);pebble(17,16,4,3);tuft(stones,5,19);
  put(stones,11,20,3,1,stone[1]);put(stones,11,19,2,1,stone[4]);
  return [grass,road,flowers,stones].map(c=>c.canvas);
}
