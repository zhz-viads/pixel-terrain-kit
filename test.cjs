'use strict';
const assert=require('node:assert/strict');
const {W,H,T,PW,PH,mask,weight,initialMap,terrain,stroke,islands,encodeMap,decodeMap}=require('./world.js');
const map=initialMap(),pixels=terrain(map);
for(let i=0;i<W*H;i++)assert.equal(pixels[(Math.floor(i/W)*T+8)*PW+(i%W)*T+8],map[i]);
for(let n=0;n<16;n++){
  const a=new Uint8Array(W*H);
  [0,1,W,W+1].forEach((p,k)=>a[p]=n>>k&1);
  assert.equal(mask(a,0,0,1),n);
  for(let k=0;k<4;k++)assert.equal(weight(n,k%2,k>>1),n>>k&1);
}
stroke(map,0,0,71,47,2,3);assert.equal(map.at(-1),3);
console.log("Tile masks and all cell centers passed");

const assertRoundTrip=a=>assert.deepEqual(decodeMap(encodeMap(a)),a);
assertRoundTrip(map);
assertRoundTrip(initialMap());
assert.deepEqual(islands(42),islands(42));
assert.notDeepEqual(islands(42),islands(43));
for(const v of [-1,0.25,NaN,1000000])assert.throws(()=>islands(v));
for(let i=0;i<4;i++)assert(terrain(new Uint8Array(W*H).fill(i)).every(t=>t===i));
for(let seed of [0,42,999999]){
  const a=islands(seed);
  assert(a.includes(0)&&a.includes(2));assertRoundTrip(a);
}
const data=JSON.parse(encodeMap(map));
for(const bad of [null,{}, {...data,version:2},{...data,tileSize:32},{...data,width:1},{...data,height:9},
  {...data,rows:data.rows.slice(1)}, {...data,rows:data.rows.map(()=>4)}, {...data,rows:data.rows.map(()=>'9'.repeat(W))}]){
  assert.throws(()=>decodeMap(JSON.stringify(bad)));
}
assert.throws(()=>decodeMap('['));
assert.throws(()=>decodeMap(' '.repeat(65537)));
assert.throws(()=>encodeMap(new Uint8Array(W*H).fill(255)));
const stripe=new Uint8Array(W*H).fill(2);
stroke(stripe,0,1,W-1,1,0,3);
assert(stripe.slice(W,2*W).every(v=>v===3));
assert(stripe.slice(0,W).every(v=>v===2));
const saved=require('node:fs').readFileSync(require('node:path').join(__dirname,'example.json'),'utf8');
assert.deepEqual(decodeMap(saved),islands(42));
console.log('Round trips, sample, seeds, uniform terrain, brush and invalid projects passed');

const {practiceMap,pencil,POST,walkable,ROAD,SKY,BRIDGE}=require('./world.js');
const start=practiceMap();
pencil(start,POST.start,POST.row,POST.end,POST.row,2,ROAD);
assert.deepEqual(start,practiceMap(1));
const mid=terrain(start);
assert(!walkable(mid,36*T+8,24*T+8));
for(let x of [27,30,41,44])for(let j=-2;j<18;j++){
  assert.equal(mid[(POST.row*T+j)*PW+x*T+8]===ROAD,j>=0&&j<16);
}
pencil(start,33,24,38,24,2,BRIDGE);
assert.deepEqual(start,initialMap());
for(let x=408;x<=744;x++)assert(walkable(pixels,x,392));
assert.equal(pixels[409*PW+584],SKY);
const diagonal=new Uint8Array(W*H);pencil(diagonal,1,1,7,7,2,ROAD);
assert.equal(diagonal.filter(v=>v===ROAD).length,13);
console.log('Windpost: 16px straight paths, bridge, rejected void and diagonal connections passed');
pencil(start,36,24,36,24,0,SKY);
assert(!walkable(terrain(start),584,392));
pencil(start,32,24,39,24,0,BRIDGE);
assert.deepEqual(start,initialMap());
const edge=practiceMap(2);
assert.equal(mask(edge,35,24,SKY),12);
assert.equal(mask(edge,35,24,BRIDGE),3);
pencil(edge,35,25,35,25,0,BRIDGE);
assert.equal(mask(edge,35,24,BRIDGE),7);
console.log('Bridge removal, restoration and four-corner example passed');
