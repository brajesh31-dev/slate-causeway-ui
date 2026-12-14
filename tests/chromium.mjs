import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve('.');
const browser=process.env.CHROME_PATH||process.env.CHROMIUM_BIN||'chromium';
const profile=await mkdtemp(join(tmpdir(),'slate-browser-'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const file=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep))return res.writeHead(403).end();
    const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'};
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]||'text/plain'}).end(bytes);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const chrome=spawn(browser,['--no-sandbox','--headless','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let stderr='',launchError,ws;
chrome.stderr.on('data',data=>{stderr=(stderr+data).slice(-4000);});
chrome.on('error',error=>{launchError=error;});
try{
  let port;
  for(let i=0;i<300 && !port;i++){
    if(launchError)throw launchError;
    if(chrome.exitCode!==null)throw Error('Chromium exited: '+stderr);
    await delay(100);
    port=(await readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>'' )).split('\n')[0];
  }
  assert(port,'Chromium did not start: '+stderr);
  const [tab]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true});});
  let id=0;const queue=new Map(),exceptions=[];
  ws.addEventListener('message',event=>{
    const data=JSON.parse(event.data),slot=queue.get(data.id);
    if(data.method==='Runtime.exceptionThrown')exceptions.push(data.params.exceptionDetails.text);
    if(!slot)return;
    queue.delete(data.id);
    if(data.error)slot.reject(new Error(data.error.message));else slot.resolve(data.result);
  });
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{
    queue.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));
  });
  const run=async expression=>{
    const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  };
  const open=async path=>{
    await cdp('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+path});
    for(let i=0;i<100;i++){
      await delay(40);
      if(await run('location.pathname==='+JSON.stringify(path)+'&&document.readyState==="complete"'))return;
    }
    throw Error('Page never loaded: '+path);
  };
  await cdp('Runtime.enable');
  await open('/');
  assert.equal(await run("!!document.querySelector('slate-reach-bracket')?.shadowRoot"),true);
  await open('/reach-bracket/');
  await cdp('Page.bringToFront');
  await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
  const setup=`window.host=document.querySelector('slate-reach-bracket');
    window.mm=host.shadowRoot.querySelector('svg');
    window.panel=host.shadowRoot.querySelector('section');
    window.from=host.shadowRoot.querySelector('#start-km');
    window.to=host.shadowRoot.querySelector('#end-km');
    window.flash=host.shadowRoot.querySelector('.flash');
    window.state=()=>[host.start,host.end];
    window.attrs=()=>[+host.getAttribute('start'),+host.getAttribute('end')];
    window.events=[];
    for(const n of ['slate-input','slate-change','slate-cancel'])
      host.addEventListener(n,e=>events.push([n,e.detail.start,e.detail.end,e.bubbles,e.composed]));
    window.pos=(km)=>{const xy=new DOMPoint(86+km*5.48,150).matrixTransform(mm.getScreenCTM());return [xy.x,xy.y];};
    window.scrollChart=()=>mm.scrollIntoView({block:'center'});
  `;
  await run(setup);
  assert.deepEqual(await run('state()'),[24,76]);
  const key=async(key,code,id)=>{
    for(const type of ['rawKeyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:id});
  };
  await run('from.focus()');await key('ArrowRight','ArrowRight',39);
  assert.deepEqual(await run('state()'),[25,76]);
  assert.equal(await run('from.getAttribute("aria-valuetext")'),'25 kilometers');
  assert.deepEqual(await run('events'),[['slate-input',25,76,true,true],['slate-change',25,76,true,true]]);
  await key('End','End',35);
  assert.deepEqual(await run('state()'),[71,76]);
  await run('(host.setRange(24,76),events.length=0,scrollChart())');
  const mouse=async(type,[x,y],buttons)=>cdp('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons,clickCount:1});
  await mouse('mousePressed',await run('pos(24)'),1);
  assert.equal(await run('panel.dataset.active'),'start');
  assert.deepEqual(await run('state()'),[24,76]);
  await mouse('mouseMoved',await run('pos(42)'),1);
  assert.deepEqual(await run('state()'),[42,76]);
  assert.deepEqual(await run('attrs()'),[24,76]);
  await mouse('mouseReleased',await run('pos(42)'),0);
  assert.deepEqual(await run('attrs()'),[42,76]);
  assert.deepEqual(await run('events'),[['slate-input',42,76,true,true],['slate-change',42,76,true,true]]);
  assert.equal(await run('flash.getAnimations().length'),1);
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await open('/reach-bracket/');await run(setup);await run('scrollChart()');
  const touch=async(type,km)=>{
    const [x,y]=km===undefined?[]:await run('pos('+km+')');
    await cdp('Input.dispatchTouchEvent',{type,touchPoints:km===undefined?[]:[{x,y,id:0}]});
  };
  await touch('touchStart',76);await touch('touchMove',68);
  assert.deepEqual(await run('state()'),[24,68]);
  await touch('touchCancel');
  assert.deepEqual(await run('state()'),[24,76]);
  assert.deepEqual(await run('events'),[['slate-input',24,68,true,true],['slate-cancel',24,76,true,true]]);
  await run('events.length=0');
  await touch('touchStart',76);await touch('touchMove',59);await touch('touchEnd');
  assert.deepEqual(await run('attrs()'),[24,59]);
  assert.deepEqual(await run('events'),[['slate-input',24,59,true,true],['slate-change',24,59,true,true]]);
  assert.equal(await run('host.shadowRoot.getAnimations().length'),0);
  assert.equal(await run('document.documentElement.scrollWidth<=innerWidth'),true);
  assert.equal(await run('panel.querySelector("[role=status]").textContent'),'Survey reach 24 to 59 kilometers.');
  assert.deepEqual(exceptions,[]);
  if(process.env.SCREENSHOT){
    const {data}=await cdp('Page.captureScreenshot',{format:'png'});
    await import('node:fs/promises').then(fs=>fs.writeFile(process.env.SCREENSHOT,Buffer.from(data,'base64')));
  }
  console.log('Verified actual gallery and standalone route, native keyboard limits, pointer draft/commit pulse, 390px touch cancel and commit, reflected state, and reduced motion.');
}finally{
  ws?.close();
  if(chrome.exitCode===null)chrome.kill();
  server.close();
  await delay(180);
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}
