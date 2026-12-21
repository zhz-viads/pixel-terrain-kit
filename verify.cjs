'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
require('./test.cjs');
const edge=spawn(process.env.EDGE_PATH||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
 ['--headless=new','--mute-audio','--no-first-run','--disable-background-networking','--disable-sync','--no-default-browser-check','--disable-extensions','--remote-debugging-pipe','--user-data-dir='+path.join(__dirname,'.edge-test'),'about:blank'],
 {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,data='',sessionId,errors=[];
edge.on('error',error=>{console.error('Set EDGE_PATH to the Microsoft Edge executable.',error.message);process.exit(1)});
const requests=new Map();
function send(method,params={},session=sessionId){
  return new Promise((resolve,reject)=>{
    requests.set(++id,{resolve,reject});
    edge.stdio[3].write(JSON.stringify({id,method,params,sessionId:session})+'\0');
  });
}
edge.stdio[4].setEncoding('utf8').on('data',chunk=>{
  data+=chunk;
  while(data.includes('\0')){
    const off=data.indexOf('\0'),msg=JSON.parse(data.slice(0,off));data=data.slice(off+1);
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails);
    if(!requests.has(msg.id))continue;
    const q=requests.get(msg.id);requests.delete(msg.id);
    msg.error?q.reject(msg.error):q.resolve(msg.result);
  }
});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function check(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);
  return r.result.value;
}
async function screenshot(name){
  if(!process.argv.includes('--screenshots'))return;
  const {data}=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(__dirname,name+'.png'),Buffer.from(data,'base64'));
}
const timeout=setTimeout(()=>{edge.kill();process.exit(1)},48000);
async function test(){
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1360,height:768,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:pathToFileURL(path.join(__dirname,'index.html')).href});await pause(950);
  assert.deepEqual(errors,[]);
  await screenshot('lesson');
  assert(await check("chapter===0&&layers.length===4"));
  assert(await check("const initial=screen.toDataURL();byId('compare').value=12;paintSample();screen.toDataURL()!==initial"));
  await check("byId('chapters').children[2].click()");await screenshot('corners');
  await check("byId('chapters').children[3].click()");await screenshot('patterns');
  await check("byId('seed').click()");
  assert(await check("seed!==42"));
  await check("byId('restore').click();byId('chapters').children[5].click()");
  assert(await check("const firstSeed=screen.toDataURL();byId('number').value=731;byId('seedForm').requestSubmit();screen.toDataURL()!==firstSeed&&seed===731"));
  assert(await check("byId('number').value=42;byId('seedForm').requestSubmit();screen.toDataURL()===firstSeed"));
  await check("byId('zoomOut').click()");await screenshot('chunks');
  assert(await check("zoom===2&&screen.toDataURL()!==firstSeed"));
  await check("byId('zoomOut').click()");
  assert(await check("seed===42&&cache.pages.size>0"));
  await check("const start=screen.toDataURL();px=-137;py=183;paintSample()");
  const seams=await check(`(()=>{
    const a=g.getImageData(0,0,width,height).data;
    const b=engine.patch(px,py,width,height).getContext('2d').getImageData(0,0,width,height).data;
    let n=0,diff=[];
    for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){
      n++;if(diff.length<8)diff.push([i/4%width+px,Math.floor(i/4/width)+py,a[i],b[i]]);
    }
    return {n,diff};
  })()`);
  console.log('Chunk differences',seams);assert.equal(seams.n,0);
  assert(await check("screen.toDataURL()===engine.patch(px,py,width,height).toDataURL()"));
  await check("for(let i=0;i<24;i++)cache.view(i*512,0,400,256);byId('homeView').click()");
  assert(await check("cache.pages.size===36&&screen.toDataURL()===start"));
  assert(await check("(async()=>{const image=await new Promise(r=>layers[1].toBlob(r));await replaceImage(image,0);return layers[0].toDataURL()===layers[1].toDataURL()})()"));
  assert(await check("byId('restore').click();screen.toDataURL()===start"));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:820,deviceScaleFactor:1,mobile:true});
  assert(await check("document.body.scrollWidth<=innerWidth"));
  await send('Emulation.setDeviceMetricsOverride',{width:1360,height:768,deviceScaleFactor:1,mobile:false});
  await check("document.querySelector('.nav a').click()");await pause(950);
  assert.deepEqual(errors,[]);console.log('Edge: four assets, replacement, chunk seams, negative coordinates and cache eviction passed');
  await check("$('reset').click();$('note').style.opacity=0");await pause(300);
  console.log(await check("[objects.length,last,JSON.stringify(hover)]"));
  await screenshot('preview');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:680,y:405});
  await check("$('materials').children[2].click();$('inspect').click()");await pause(120);
  assert(await check("!$('maskView').hidden&&$('maskView').textContent.startsWith('云海  1100  = 12')&&$('maskView').textContent.split(String.fromCharCode(10)).length===3"));
  await screenshot('inspect');
  await check("$('inspect').click();$('materials').children[0].click()");
  await check("$('play').click();keys.add('d')");await pause(350);
  assert(await check('playing&&hero.x>center(POST.start)'));await check("keys.clear()");
  await screenshot('walk');
  await check("$('hit').click();$('note').style.opacity=0");await pause(270);
  assert(await check("collision&&hitLayer&&hitLayer.width===PW"));
  await screenshot('collision');
  await check("$('hit').click();$('note').style.opacity=0");
  await check("$('play').click();home();$('materials').children[2].click()");
  const prior=await check("cells.join('')");
  for(const type of ['mousePressed','mouseMoved','mouseReleased'])
    await send('Input.dispatchMouseEvent',{type,x:type==='mousePressed'?610:750,y:400,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  const after=await check("cells.join('')");
  assert.notEqual(after,prior);
  assert.equal(await check("$('undo').click();cells.join('')"),prior);
  assert.equal(await check("$('redo').click();cells.join('')"),after);
  await send('Page.reload');await pause(650);
  assert.equal(await check("cells.join('')"),after);
  await check("$('reset').click();$('grid').click();$('trees').click();refresh()");
  assert(await check("grid&&!objects.some(o=>o.t<4)&&world.postal"));
  assert(await check("!pass(4,6)&&pass(583,392)"));
  assert(await check("cells.join('')===initialMap().join('')"));
  await check("$('trees').click();refresh()");
  assert(await check("objects.filter(o=>o.t<2).every(o=>!pass(o.x,o.y))"));
  assert(await check("pass(center(25),center(24))&&!pass(580,425)"));
  assert(await check("let savedImage;const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){savedImage=this.href};$('save').click();HTMLAnchorElement.prototype.click=click;savedImage.startsWith('data:image/png;base64,')"));
  assert(await check("$('minus').click();$('plus').click();scale===normal"));
  await check("let start=performance.now();for(let i=0;i<4;i++)refresh()");
  console.log('Average terrain redraw ms',await check('Math.round((performance.now()-start)/4)'));
  assert.deepEqual(errors,[]);
  console.log("Edge: render, walk, paint, undo/redo, persistence, grid, foliage, collision passed");
  await check("$('files').click();$('seed').value=42;$('generate').click()");
  assert(await check("cells.join('')===islands(42).join('')"));
  const saved=await check("HTMLAnchorElement.prototype.click=function(){savedImage=this.href};$('exportMap').click();HTMLAnchorElement.prototype.click=click;decodeURIComponent(savedImage.split(',')[1])");
  assert.equal(saved.trim(),fs.readFileSync(path.join(__dirname,'example.json'),'utf8').trim());
  await check("$('files').click();$('empty').click();$('play').click()");
  assert(await check("!playing&&cells.every(k=>k===SKY)"));
  await check("$('files').click();window.loadFile=async text=>{const file=new File([text],'example.json');await $('inputMap').onchange({target:{files:[file]}})};loadFile('invalid')");
  assert(await check("$('projects').open&&cells.every(k=>k===SKY)&&$('feedback').textContent.includes('无法打开')"));
  await check("loadFile("+JSON.stringify(saved)+")");
  assert(await check("!$('projects').open&&cells.join('')===islands(42).join('')"));
  assert(await check("$('undo').click();cells.every(k=>k===SKY)"));
  assert(await check("$('redo').click();cells.join('')===islands(42).join('')"));
  assert(await check("const edgeMap=new Uint8Array(W*H);edgeMap[W]=SKY;raster(edgeMap);const px=paper.getImageData(PW-1,15,1,1);new Uint32Array(px.data.buffer)[0]===tex[0][16*PW-1]"));
  await check("$('reset').click();$('grid').click();$('note').style.opacity=0;$('files').click()");
  await pause(370);await screenshot('project');
  await check("$('back').click();$('practice').click()");await pause(140);await screenshot('practice');
  await check("$('play').click();keys.add('d');for(let i=0;i<150;i++)move(.04);keys.clear()");
  assert(await check("hero.x<530&&!hero.done"));
  await check("$('play').click();home();$('materials').children[1].click()");
  async function paint(from,to){
    for(const type of ['mousePressed','mouseMoved','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,x:type==='mousePressed'?from:to,y:400,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  }
  await paint(344,1016);
  assert(await check("cells.join('')===practiceMap(1).join('')"));
  await check("$('materials').children[3].click()");
  await paint(568,792);
  assert(await check("cells.join('')===initialMap().join('')"));
  await check("$('play').click();keys.add('d');for(let i=0;i<106;i++)move(.04);keys.clear()");
  assert(await check("hero.done&&$('walk').textContent.includes('送达')"));
  await pause(110);await screenshot('arrival');
  await check("$('play').click();$('files').click()");
  await send('Emulation.setDeviceMetricsOverride',{width:375,height:760,deviceScaleFactor:1,mobile:true});
  assert(await check("$('projects').getBoundingClientRect().width<=innerWidth"));
  assert.deepEqual(errors,[]);
  console.log('Edge: JSON, layers, invalid input, undo, edge pixels and first delivery passed');
}
test().catch(e=>{console.error(String(e).slice(0,400),JSON.stringify(errors).slice(0,1000));process.exitCode=1}).finally(async()=>{
  sessionId=undefined;send('Browser.close').catch(()=>{});clearTimeout(timeout);setTimeout(()=>process.exit(process.exitCode||0),900)
});
