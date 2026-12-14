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
  assert.equal(await run("['reach-bracket','lock-stages','datum-switch'].every(n=>!!document.querySelector('slate-'+n)?.shadowRoot)"),true);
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
  const tapAt=async ([x,y])=>{
    await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
    await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await delay(75);
  };
  await open('/lock-stages/');
  assert.equal(await run('!!customElements.get("slate-lock-stages")&&!customElements.get("slate-datum-switch")'),true);
  await run(`window.lock=document.querySelector('slate-lock-stages');
    window.shell=lock.shadowRoot;
    window.next=shell.querySelector('.next');
    window.back=shell.querySelector('.back');
    window.lockEvents=[];
    lock.addEventListener('slate-stagechange',e=>lockEvents.push([e.detail.stage,e.detail.status,e.bubbles,e.composed]));
    window.lockState=()=>[lock.stage,lock.status,shell.querySelector('[aria-current="step"]')?.querySelector('.name').textContent??null];
    window.touchPos=el=>(el.scrollIntoView({block:'center'}),[el.getBoundingClientRect().x+el.offsetWidth/2,el.getBoundingClientRect().y+el.offsetHeight/2]);
    next.focus();`);
  assert.deepEqual(await run('lockState()'),[0,'active','Approach']);
  await key(' ','Space',32);
  assert.deepEqual(await run('lockState()'),[1,'active','Secure']);
  assert.equal(await run('shell.querySelectorAll("li[data-done]").length'),1);
  assert.deepEqual(await run('lockEvents'),[[1,'active',true,true]]);
  await run('lock.update({stage:2,status:"blocked"})');
  assert.deepEqual(await run('lockState()'),[2,'blocked','Equalize']);
  assert.equal(await run('next.disabled&&back.disabled'),true);
  assert.equal(await run('lockEvents.length'),1);
  await run('lock.update({status:"active"})');
  await tapAt(await run('touchPos(next)'));
  assert.deepEqual(await run('lockState()'),[3,'active','Exit']);
  await tapAt(await run('touchPos(next)'));
  assert.deepEqual(await run('lockState()'),[3,'complete',null]);
  assert.equal(await run('shell.querySelectorAll("li[data-done]").length'),4);
  assert.equal(await run('shell.querySelector("output").value'),'Complete');
  assert.deepEqual(await run('lockEvents'),[[1,'active',true,true],[3,'active',true,true],[3,'complete',true,true]]);
  assert.equal(await run('(getComputedStyle(shell.querySelector(".exit-gate")).transform,shell.getAnimations().length)'),0);
  assert.equal(await run('(lock.setAttribute("readonly",""),next.hidden&&back.hidden)'),true);
  assert.equal(await run('document.documentElement.scrollWidth<=innerWidth'),true);

  await open('/datum-switch/');
  assert.equal(await run('!!customElements.get("slate-datum-switch")&&!customElements.get("slate-reach-bracket")'),true);
  await run(`window.datum=document.querySelector('slate-datum-switch');
    window.droot=datum.shadowRoot;
    window.select=droot.querySelector('select');
    window.datumEvents=[];
    datum.addEventListener('slate-datumchange',e=>datumEvents.push([e.detail.datum,e.detail.level,e.bubbles,e.composed]));
    window.points=()=>[...droot.querySelectorAll('.measurement')].map(n=>n.getAttribute('transform'));
    window.cells=()=>[...droot.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent));
    select.focus();`);
  assert.equal(await run('datum.datum'),'river');
  const pre=await run('points()');
  assert.deepEqual(await run('cells()'),[['Sill','2.3','+2.3'],['Deck','5.4','+5.4'],['Crest','8.2','+8.2']]);
  await key('End','End',35);await key('Enter','Enter',13);
  assert.equal(await run('datum.datum'),'crest');
  assert.deepEqual(await run('datumEvents'),[['crest',8.2,true,true]]);
  assert.deepEqual(await run('points()'),pre,'Recorded marks must not move when datum changes');
  assert.deepEqual(await run('cells()'),[['Sill','2.3','−5.9'],['Deck','5.4','−2.8'],['Crest','8.2','0.0']]);
  await run('datum.datum="deck"');
  assert.equal(await run('datumEvents.length'),1);
  assert.deepEqual(await run('points()'),pre);
  assert.equal(await run('(getComputedStyle(droot.querySelector(".baseline")).transform,droot.getAnimations().length)'),0);
  await run(`datum.datums=[{id:'a',label:'A',level:2},{id:'b',label:'B',level:-2}];
    window.source=[{label:'Marker',elevation:-4}];datum.measurements=source;source[0].elevation=9;datum.datum='b';`);
  assert.deepEqual(await run('cells()'),[['Marker','-4.0','−2.0']]);
  assert.equal(await run('datum.measurements[0].elevation'),-4);
  assert.equal(await run('document.documentElement.scrollWidth<=innerWidth'),true);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1080,height:970,deviceScaleFactor:1,mobile:false});
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
  const snapshot=async scope=>{
    if(process.env.SCREENSHOT_DIR){
      const {data}=await cdp('Page.captureScreenshot',{format:'png'});
      await import('node:fs/promises').then(fs=>fs.writeFile(join(process.env.SCREENSHOT_DIR,scope+'.png'),Buffer.from(data,'base64')));
    }
  };
  await open('/lock-stages/');
  const lockMotion=await run(`(()=>{
    const lock=document.querySelector('slate-lock-stages'),root=lock.shadowRoot;
    const chamber=root.querySelector('.chamber'),gate=root.querySelector('.entry-gate');
    const matrix=node=>getComputedStyle(node).transform;
    const move=(node,at)=>{
      const ongoing=node.getAnimations().find(a=>a.transitionProperty==="transform");
      if(!ongoing)return null;
      ongoing.pause();ongoing.currentTime=at;
      return matrix(node);
    };
    const first=matrix(chamber),entry=matrix(gate);
    lock.update({stage:1,status:'active'});
    const gateMiddle=move(gate,130);gate.getAnimations().forEach(a=>a.finish());
    const gateEnd=matrix(gate),waterBefore=matrix(chamber);
    lock.update({stage:2,status:'active'});
    const waterMiddle=move(chamber,200);chamber.getAnimations().forEach(a=>a.finish());
    const waterEnd=matrix(chamber);
    return {first,entry,gateMiddle,gateEnd,waterBefore,waterMiddle,waterEnd};
  })()`);
  assert.equal(lockMotion.waterBefore,lockMotion.first);
  assert.ok(lockMotion.gateMiddle&&lockMotion.gateMiddle!==lockMotion.entry&&lockMotion.gateMiddle!==lockMotion.gateEnd);
  assert.ok(lockMotion.waterMiddle&&lockMotion.waterMiddle!==lockMotion.first&&lockMotion.waterMiddle!==lockMotion.waterEnd);
  await snapshot('slate-lock');
  await open('/datum-switch/');
  const datumMotion=await run(`(()=>{
    const datum=document.querySelector('slate-datum-switch'),root=datum.shadowRoot;
    const guide=root.querySelector('.baseline'),matrix=()=>getComputedStyle(guide).transform;
    const before=matrix();datum.datum='deck';matrix();
    const a=guide.getAnimations().find(a=>a.transitionProperty==='transform');
    if(!a)return null;
    a.pause();a.currentTime=150;const middle=matrix();a.finish();return [before,middle,matrix()];
  })()`);
  assert.equal(new Set(datumMotion).size,3,'Only the comparison guide should animate to the chosen baseline');
  await snapshot('slate-datum');
  assert.deepEqual(exceptions,[]);
  if(process.env.SCREENSHOT){
    const {data}=await cdp('Page.captureScreenshot',{format:'png'});
    await import('node:fs/promises').then(fs=>fs.writeFile(process.env.SCREENSHOT,Buffer.from(data,'base64')));
  }
  console.log('Verified actual gallery and standalone route, native keyboard limits, pointer draft/commit pulse, 390px touch cancel and commit, reflected state, lock keyboard/touch/blocked/completed transitions, datum keyboard and immutable observation geometry, and reduced motion.');
}finally{
  ws?.close();
  if(chrome.exitCode===null)chrome.kill();
  server.close();
  await delay(180);
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}
