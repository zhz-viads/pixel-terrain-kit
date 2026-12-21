'use strict';
// All Windpost artwork is generated from pixel primitives. Positions are foot anchors.
const postInk='#3a2b43',paperWhite='#fff2ca',vermilion='#e04939';
const center=n=>n*T+T/2;
function envelope(c,x,y){
  rect(c,x-8,y-5,16,11,postInk);rect(c,x-7,y-4,14,9,paperWhite);
  line(c,x-7,y-4,x,y+1,'#c87557');line(c,x,y+1,x+6,y-4,'#c87557');
  rect(c,x-1,y,3,3,vermilion);
}
function building(c,x,y,mill,time){
  c.save();c.translate(x,y);
  const b=(x,y,w,h,col)=>rect(c,x,y,w,h,col);
  const trim='#774044',shade='#c87b55',sun='#ffd990',dark='#30405a';
  oval(c,5,1,mill?35:45,9,'#38445748');
  if(mill){
    for(let j=-61;j<=0;j++){
      const w=23+Math.floor(j*.136);
      b(-w,j,w*2+1,1,postInk);b(-w+2,j,w*2-3,1,shade);
      b(-w+3,j,Math.floor(w*1.36),1,sun);b(-w+5,j,Math.floor(w*.7),1,paperWhite);
    }
    for(let i=0;i<60;i++){
      const xx=Math.floor(random(i,55)*30-15),yy=Math.floor(random(i,99)*38-46);
      b(xx,yy,2+i%4,1,xx<6?'#dfac73':'#b46852');
    }
    b(-22,-20,45,5,trim);b(-23,-21,47,2,sun);b(-24,-24,49,4,postInk);b(-23,-24,47,2,shade);
    for(let i=-21;i<23;i+=7)b(i,-32,2,9,trim);
    b(-23,-33,45,2,trim);
    for(let j=0;j<23;j++){
      const w=Math.floor(23*Math.sqrt(1-(j/23)**2));
      b(-w,-60-j,w*2+1,1,postInk);b(-w+2,-60-j,Math.max(0,w*2-3),1,'#a53542');
      b(-w+2,-60-j,Math.max(0,Math.floor(w*1.23)),1,j%6<2?'#d84438':'#f6683c');
      if(w>10)b(-w+5,-60-j,5,1,'#ffa854');
    }
    b(-1,-95,2,15,postInk);b(1,-95,13,6,vermilion);b(1,-94,9,2,'#ffbe59');
    b(-23,-62,47,3,trim);
  }else{
    b(-33,-36,67,37,postInk);b(-31,-34,63,32,sun);b(19,-34,13,32,shade);
    for(let i=-31;i<32;i+=5)b(i,-29,1,28,'#bc7950');
    b(-34,-5,69,5,trim);b(-33,-5,67,1,shade);
    b(15,-60,10,24,trim);b(17,-57,5,19,shade);b(13,-62,14,4,postInk);
    b(14,-62,11,2,paperWhite);
    for(let j=0;j<25;j++){
      const w=39-Math.floor(j*.79);
      b(-w,-30-j,w*2+1,1,postInk);b(-w+2,-30-j,w*2-4,1,j%5<2?'#233855':'#2f7190');
      for(let i=-w+3;i<w-3;i+=7)b(i,-30-j,4,1,j%5===2?'#6fc5be':'#2e5a76');
    }
    b(-22,-56,45,4,postInk);b(-21,-56,42,1,'#80cdc3');
    b(-38,-31,77,3,trim);
    for(const i of [-27,14]){
      b(i,-24,13,14,trim);b(i+1,-23,11,11,dark);
      b(i+2,-22,4,8,'#86c9bd');b(i+7,-22,4,8,'#5c9ca9');b(i,-18,12,1,trim);
      b(i-1,-11,16,2,paperWhite);b(i,-9,14,2,shade);
    }
    b(-11,-42,22,16,postInk);b(-10,-41,20,14,vermilion);envelope(c,0,-34);
    for(let j=0;j<3;j++){
      const h=(time*.013+j*12)%36;
      oval(c,20+Math.round(h*.38),Math.floor(-67-h),4+(h>>3),4+(h>>3),'rgba(255,250,216,'+(.8-h*.021)+')');
    }
  }
  b(-8,-17,16,18,postInk);b(-6,-16,12,15,mill?'#326876':'#a83c35');
  b(-5,-14,9,6,dark);b(-4,-13,7,4,'#fabc55');b(-1,-14,1,6,trim);
  b(3,-6,2,2,sun);b(-10,0,20,3,trim);b(-9,0,18,1,paperWhite);
  if(mill){
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+time*.00057+.46,u=Math.cos(a),v=Math.sin(a);
      for(let j=2;j<=50;j++){
        const px=Math.round(u*j),py=Math.round(v*j)-55;
        if(j>=11){
          const width=6+Math.floor((j-11)/9);
          for(let i=0;i<=width;i++){
            const color=i===width||j===50||j===11?trim:j%10===0?'#db9a63':j>41&&j<47?vermilion:paperWhite;
            b(px-v*i,py+u*i,2,2,color);
          }
        }
        b(px-1,py-1,3,3,postInk);b(px-1,py-1,2,2,'#a95135');
      }
    }
    oval(c,0,-55,6,6,postInk);oval(c,0,-55,4,4,'#f1a342');b(-2,-58,3,3,paperWhite);
  }
  c.restore();
}
function mailbox(c,x,y,time,done){
  const b=(i,j,w,h,col)=>rect(c,x+i,y+j,w,h,col);
  oval(c,x,y,10,3,'#57304466');
  b(-3,-15,6,15,postInk);b(-2,-14,3,13,'#ab573e');b(-7,-2,14,3,postInk);
  b(-10,-24,20,14,postInk);b(-8,-26,15,3,postInk);
  b(-9,-22,18,11,'#aa2840');b(-8,-24,12,12,vermilion);b(-6,-25,9,2,'#ff9d53');
  b(-8,-21,11,3,postInk);b(-6,-16,7,3,paperWhite);
  b(5,-28,2,12,postInk);b(6,-29,7,6,done?'#5fb956':'#ffc857');
  const yy=y-40+Math.round(2*Math.sin(time*.004));
  if(done){
    oval(c,x,yy,9,9,postInk);oval(c,x,yy,8,8,'#20855b');
    line(c,x-5,yy,x-1,yy+4,paperWhite,2);line(c,x-1,yy+4,x+5,yy-4,paperWhite,2);
  }else envelope(c,x,yy);
}
const courierFace=[
'       ooooooo       ',
'     ooaaaaaaaoo     ',
'    oaaawwwwwwaao    ',
'   oaaawwyyyywwaao   ',
'  oaaaaworrrrowaao   ',
'  oooaaaorwrrroooo   ',
' ooooobbbbbbbbbbbboo ',
' otthhoooooooooooooo ',
' ohhhhhhttthhttthho  ',
'ohhhhhhthhfhfhhfho   ',
'ohhhhtthhfwwwfwfoo   ',
' ohhthhhffooofofoo   ',
' ohhtshhfwoowfofoo   ',
'  ohhsfhffooffffo    ',
'  ohhhshfffppffo     ',
'   oohhhofffffo      ',
'     oorrrrrro       ',
'    orryyyyyyro      '
];
const inks={o:'#2c2943',a:'#ed513a',r:'#b82942',w:'#fff4d4',y:'#ffc056',h:'#16768b',t:'#59d5c4',s:'#30446a',b:'#603552',f:'#ffd092',p:'#ef8864'};
function courier(c,x,y,direction,phase,time){
  const step=Math.sin(phase*Math.PI),bob=Math.abs(step)>.6?1:0;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(direction,1);
  const b=(x,y,w,h,col)=>rect(c,x,y,w,h,col);
  oval(c,1,0,12,3,'#23334969');
  for(let j of [-1,1]){
    const dx=Math.round(step*j*4)+j*3-2,dy=step*j>0?2:0;
    b(dx,-8,5,8-dy,postInk);b(dx+1,-8,3,4,'#f9b47e');
    b(dx,-4-dy,5,4,'#542e43');b(dx,-2-dy,7,2,'#322847');b(dx+1,-4-dy,3,1,'#ee7949');
  }
  c.translate(0,-bob);
  for(let i=0;i<12;i++){
    const dy=Math.round(Math.sin(i*.37-time*.009)*1.8);
    b(-7-i,-24+dy,1,7,postInk);b(-7-i,-23+dy,1,4,i<7?'#138192':'#54c7c2');
    b(-6-i,-18+dy,1,3,vermilion);b(-6-i,-17+dy,1,1,'#ffac48');
  }
  b(-7,-16,14,11,postInk);b(-6,-14,12,7,'#27547a');b(2,-15,3,8,'#50a7b2');
  b(-6,-8,12,2,'#85d1c6');b(-10,-15,9,9,postInk);b(-9,-14,7,7,'#cc783c');b(-9,-14,7,3,'#ffdb72');
  b(-7,-12,3,3,'#fff4cb');line(c,-1,-10,5,-15,'#ffd385',2);
  const swing=Math.round(-step*3);
  b(3+swing,-13,5,6,postInk);b(4+swing,-11,3,3,'#ffcf93');
  courierFace.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(inks[row[i]])b(i-10,j-33,1,1,inks[row[i]]);
  });
  c.restore();
}

// One renderer powers the editable map, the play test and the still export.
function prepareMap(a,visible=true){
  const field=raster(a),items=landscaping(a,field,visible);
  for(let row=1;row<H-1;row++)for(let x=1;x<W-1;x++){
    if(at(a,x,row)!==BRIDGE||at(a,x,row+1)!==SKY)continue;
    const y=(row+1)*T;
    // Stays and tie boards are attached to either bank, never to a passable pixel.
    for(const dir of [-1,1]){
      if(![GRASS,ROAD].includes(at(a,x-dir,row)))continue;
      const end=x*T+(dir>0?0:T-1);
      for(let j=0;j<3;j++){
        line(base,end,y+21-j,end+dir*20,y+4-j,j===1?'#bc653d':'#583446',2);
      }
      rect(base,end-2,y+1,5,23,'#513043');rect(base,end,y+2,2,19,'#b6683d');
    }
    if(x%2===1){
      rect(base,x*T+5,y,5,7,'#422d41');rect(base,x*T+6,y,2,5,'#d27a42');
      rect(base,x*T+6,y+1,2,2,'#ffce73');
    }
  }
  const postal=at(a,20,21)===ROAD&&at(a,52,26)===ROAD&&
    [24,49].every(x=>[x-1,x,x+1].every(i=>at(a,i,22)===GRASS))&&
    at(a,46,23)===GRASS&&at(a,POST.start,POST.row)!==SKY;
  if(postal){
    for(const [col,row,type,rx,ry] of [[24,22,4,32,10],[49,22,5,22,10],[46,23,6,8,4]]){
      items.push({x:center(col),y:center(row),t:type,rx,ry,w:100,h:110});
    }
    items.sort((a,b)=>a.y-b.y);
  }
  return {field,items,postal};
}
function solidSize(o){return [o.rx||(o.t===2?10:6),o.ry||5]}
function canStand(world,x,y){
  return walkable(world.field,x,y)&&!world.items.some(o=>{
    if(o.t===3)return false;
    const [w,h]=solidSize(o);
    return Math.abs(x-o.x)<w&&Math.abs(y-o.y)<h;
  });
}
function delivered(world,actor){
  return world.postal&&Math.hypot(actor.x-center(POST.end),actor.y-center(POST.row-1))<24;
}
function wind(c,time,field){
  for(let i=0;i<36;i++){
    const x=Math.floor((i*237+time*.036+random(i,55)*200)%PW),y=Math.floor(64+random(i,72)*(PH-80)+Math.sin(time*.002+i)*13);
    if(field[y*PW+x]!==SKY)continue;
    rect(c,x,y,11+i%23,1,'#fffbed99');
    rect(c,x-5,y+2,6,1,'#fffbed88');
  }
  for(let i=0;i<8;i++){
    const x=Math.round((530+i*31+time*.017)%PW),y=Math.round(233+Math.sin(time*.0013+i)*15+i%3*9);
    if(field[y*PW+x]!==SKY)continue;
    const flap=Math.round(Math.sin(time*.006+i)*2.2);
    line(c,x-5,y+flap,x,y+1,'#43587b');line(c,x,y+1,x+5,y+flap,'#43587b');
    rect(c,x-1,y,3,1,paperWhite);
  }
  for(let i=0;i<90;i++){
    const x=(i*239+Math.floor(time*.019))%PW,y=Math.floor((i*331+Math.sin(i+time*.002)*13+PH)%PH);
    if(field[y*PW+x]===GRASS&&Math.sin(i+time*.003)>.4){
      rect(c,x,y-6,2,1,'#fff9ac');rect(c,x+2,y-7,2,1,'#fffec9');
    }
  }
}
function drawWorld(c,world,time,actor=null,still=false){
  if(still)time=0;
  c.drawImage(base.canvas,0,0);
  if(!still)wind(c,time,world.field);
  let show=Boolean(actor);
  for(const o of world.items){
    if(show&&actor.y<o.y){courier(c,actor.x,actor.y,actor.dir,actor.step,time);show=false}
    if(actor&&o.y>actor.y&&o.y-actor.y<o.h&&Math.abs(o.x-actor.x)<o.w*.36)c.globalAlpha=.48;
    if(o.t===6)mailbox(c,o.x,o.y,time,actor?.done);
    else if(o.t===4||o.t===5)building(c,o.x,o.y,o.t===5,time);
    else c.drawImage(o.img,o.x-(o.w>>1),o.y-o.h+Math.round(o.h*.055),o.w,o.h);
    c.globalAlpha=1;
  }
  if(show)courier(c,actor.x,actor.y,actor.dir,actor.step,time);
}

function collisionLayer(world){
  const result=surface(PW,PH),bitmap=result.createImageData(PW,PH);
  const ink=new Uint32Array(bitmap.data.buffer);
  for(let y=0,p=0;y<PH;y++)for(let x=0;x<PW;x++,p++){
    ink[p]=walkable(world.field,x,y)?0x4539d887:0x804538cc;
  }
  result.putImageData(bitmap,0,0);
  for(const o of world.items)if(o.t!==3){
    const [w,h]=solidSize(o);
    rect(result,o.x-w+1,o.y-h+1,w*2-1,h*2-1,'#992040cf');
  }
  return result.canvas;
}
