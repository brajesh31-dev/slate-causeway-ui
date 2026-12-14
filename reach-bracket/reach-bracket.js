const tag="slate-reach-bracket";
const left=86,right=634,width=right-left;
const x=value=>left+value*width/100;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const contours=Array.from({length:10},(_,i)=>{
  const y=65+i*6;
  return `<path d="M54 ${y+16} C154 ${y-32},209 ${y+34},259 ${y+3} S342 ${y-22},411 ${y+3} S589 ${y-33},670 ${y+6}"/><path d="M45 ${y+173} C109 ${y+131},185 ${y+182},254 ${y+149} S346 ${y+136},427 ${y+174} S558 ${y+201},665 ${y+153}"/>`;
}).join("");
const grid=Array.from({length:17},(_,i)=>`<path d="M${72+i*36} 45v209"/>`).join("")+
 Array.from({length:7},(_,i)=>`<path d="M72 ${50+i*32}H648"/>`).join("");
const ticks=Array.from({length:21},(_,i)=>`<path d="M${x(i*5)} 243v${i%2===0?11:5}" opacity="${i%2===0?.93:.45}"/>`).join("");
const labels=Array.from({length:6},(_,i)=>`<text x="${x(i*20)}" y="271">${i*20}</text>`).join("");
const flank=(part)=>{
  const near=part==="start";
  const sign=near?1:-1;
  return `<g class="${part}-marker">
  <g class="lever"><path d="M${sign*5} -7H${sign*26}L${sign*30} -3V3L${sign*25} 7H${sign*5}Z" fill="#443d35" stroke="#dbad73" stroke-width="1.2"/><path d="M${sign*9} -3H${sign*23}" stroke="#e6b787" stroke-width="1.2"/></g>
  <path d="M0 -37V99" fill="none" stroke="#ffe7b9" stroke-opacity=".87" stroke-dasharray="2 4"/>
  <path d="M-17 -24H17L21 -19V15L16 20H-16L-21 15V-19Z" fill="url(#metal)" stroke="#eac492" stroke-width="1.2"/>
  <path d="M-13 -19H13L16 -16V12L12 15H-12L-16 11V-16Z" fill="#39474b" stroke="#b5a27f" stroke-opacity=".82"/>
  <path d="M-8 8H8M-8 11H8" stroke="#789487" stroke-width=".9"/>
  <text class="${part}-figure" x="0" y="4" text-anchor="middle" font-family="monospace" font-weight="700" font-size="11" fill="#ffedca"></text>
  </g>`;
};

export class ReachBracket extends HTMLElement{
 static observedAttributes=["start","end"];
 #range=[24,76]; #prior=null; #drag=null; #reflecting=false;
 #inputs; #map; #panel; #selection; #reticle; #span; #dash; #read; #markers; #figures; #flash; #announcer;
 #reduces=matchMedia("(prefers-reduced-motion: reduce)");
 constructor(){
  super();
  const root=this.attachShadow({mode:"open"});
  root.innerHTML=`<style>
   :host{display:block;color:#eee5ce;font:15px/1.5 system-ui,sans-serif;min-width:0}
   section{overflow:hidden;border:1px solid #697a79;border-radius:1rem;background:linear-gradient(130deg,#33454a,#202d35);box-shadow:0 1rem 2rem #22323420}
   .bay{padding:.45rem .65rem 0;background:#202a30}
   svg{display:block;width:100%;height:auto}
   .map{touch-action:none;cursor:crosshair;user-select:none}
   .map.is-active{cursor:grabbing}
   .lever{transform-box:view-box;transform-origin:0px 0px;transition:transform 175ms cubic-bezier(.18,1.22,.34,1)}
   [data-active=start] .start-marker .lever{transform:rotate(-23deg)}
   [data-active=end] .end-marker .lever{transform:rotate(23deg)}
   .set{opacity:.68;transition:opacity 165ms ease}
   [data-active] .set{opacity:.97}
   .controls{padding:.8rem clamp(.7rem,3.6vw,1.25rem) 1rem;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem 1rem;align-items:start}
   .meter{grid-column:1/-1;display:flex;align-items:baseline;justify-content:space-between;gap:.15rem 1rem;flex-wrap:wrap}
   .meter h2{font:600 1.3rem Georgia,serif;margin:0}
   .reading{font:700 .76rem/1.4 ui-monospace,monospace;letter-spacing:.07em;color:#f0d2a3}
   label{font-weight:650;display:flex;justify-content:space-between;gap:.35rem;color:#f3e5c7;font-size:.88rem}
   input{width:100%;min-height:44px;accent-color:#dec48c;margin:0;display:block}
   input:focus-visible{outline:2px solid #fff0c9;outline-offset:3px}
   small{grid-column:1/-1;color:#cdcbb7}
   .a11y{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
   @media(prefers-reduced-motion:reduce){.lever,.set{transition:none}}
  </style><section><div class="bay"><svg class="map" viewBox="0 0 720 302" aria-hidden="true">
  <defs>
   <linearGradient id="slate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#516465"/><stop offset=".42" stop-color="#33474d"/><stop offset="1" stop-color="#263940"/></linearGradient>
   <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b8a585"/><stop offset=".36" stop-color="#79817b"/><stop offset="1" stop-color="#4c5656"/></linearGradient>
   <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#476d72"/><stop offset=".49" stop-color="#719598"/><stop offset="1" stop-color="#294f5c"/></linearGradient>
   <linearGradient id="reach" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fae3ac" stop-opacity=".8"/><stop offset=".57" stop-color="#e0b87e" stop-opacity=".25"/><stop offset="1" stop-color="#f2ce88" stop-opacity=".63"/></linearGradient>
   <clipPath id="frame"><path d="M68 40H652L673 60V241L651 260H69L47 241V61Z"/></clipPath>
   <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1l6-6M0 8l7-7" fill="none" stroke="#e6cc94" stroke-opacity=".47" stroke-width=".65"/></pattern>
  </defs>
  <path d="M63 25H656L692 58V240L658 274H62L28 240V59Z" fill="#1c292f" stroke="#7e9086" stroke-width="1.1"/>
  <path d="M68 31H651L684 61V239L652 267H68L36 237V63Z" fill="#455456" stroke="#abaab6" stroke-opacity=".55"/>
  <path d="M68 40H652L673 60V241L651 260H69L47 241V61Z" fill="url(#slate)" stroke="#141f25" stroke-width="7"/>
  <g clip-path="url(#frame)">
    <g fill="none" stroke="#bbd1bc" stroke-opacity=".135" stroke-width=".7">${grid}</g>
    <g fill="none" stroke="#d9d7b0" stroke-opacity=".29" stroke-width=".77">${contours}</g>
    <path d="M30 118C107 88 179 109 237 132S331 116 403 139S522 172 579 134S642 117 693 123V198C625 202 588 213 540 212S465 218 401 195S312 180 235 187S132 163 31 181Z" fill="url(#river)" stroke="#afc6b9" stroke-opacity=".7" stroke-width="1.3"/>
    <path d="M27 132C95 97 179 137 232 148S329 130 400 155S516 191 577 154S649 134 696 138 M27 161C96 133 163 152 238 171S327 152 395 175S506 209 580 178S655 163 696 170" fill="none" stroke="#d2eddb" stroke-opacity=".32" stroke-width="1.18"/>
    <path d="M74 160H644" fill="none" stroke="#1e333b" stroke-width="16"/>
    <path d="M74 158H644" fill="none" stroke="#97a095" stroke-width="9"/>
    <path d="M74 162H644" fill="none" stroke="#d6c8a4" stroke-opacity=".54" stroke-width="1.25" stroke-dasharray="1 10"/>
    <g class="set"><rect class="selection" y="130" height="63" fill="url(#reach)"/>
      <rect class="dash" y="185" height="8" fill="url(#hatch)"/>
      <path class="reticle" stroke="#ffe7b3" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <path class="flash" fill="none" stroke="#fff3ca" stroke-width="4" opacity="0"/>
    </g>
  </g>
  <path d="M68 40H652L673 60V241L651 260H69L47 241V61Z" fill="none" stroke="#c6be9b" stroke-opacity=".67" stroke-width="1.15"/>
  <g fill="none" stroke="#d9cc9f" stroke-width="1.13">${ticks}</g>
  <g fill="#e9d7b2" text-anchor="middle" font-family="monospace" font-size="9">${labels}</g>
  <g transform="translate(0 150)">${flank("start")}${flank("end")}</g>
  <path d="M39 96h23m-11.5-11.5v23 M648 90h23m-11.5-11.5v23" stroke="#e5d9ae" stroke-opacity=".48" stroke-width="1"/>
  <g fill="#202d33" stroke="#a39b78" stroke-width="1.2"><circle cx="54" cy="63" r="3.8"/><circle cx="666" cy="63" r="3.8"/><circle cx="54" cy="231" r="3.8"/><circle cx="666" cy="231" r="3.8"/></g>
  <text x="360" y="291" fill="#cdccb2" font-size="10" font-family="monospace" text-anchor="middle" letter-spacing="2.2">SURVEY REACH / 00–100 KM</text>
  </svg></div><div class="controls">
   <div class="meter"><h2>Survey reach</h2><output class="reading" aria-hidden="true"></output></div>
   <div><label for="start-km">Start <span class="start-read" aria-hidden="true"></span></label><input type="range" id="start-km" step="1" aria-describedby="range-hint"></div>
   <div><label for="end-km">End <span class="end-read" aria-hidden="true"></span></label><input type="range" id="end-km" step="1" aria-describedby="range-hint"></div>
   <small id="range-hint">Drag either bracket on the chart or use the sliders. Keep at least 5 km between endpoints.</small>
   <span class="a11y" role="status"></span>
  </div></section>`;
  this.#panel=root.querySelector("section");this.#map=root.querySelector("svg");
  this.#selection=root.querySelector(".selection");this.#reticle=root.querySelector(".reticle");
  this.#dash=root.querySelector(".dash");this.#flash=root.querySelector(".flash");
  this.#read=root.querySelector(".reading");this.#announcer=root.querySelector('[role="status"]');
  this.#inputs=[root.querySelector("#start-km"),root.querySelector("#end-km")];
  this.#markers=[root.querySelector(".start-marker"),root.querySelector(".end-marker")];
  this.#figures=[root.querySelector(".start-figure"),root.querySelector(".end-figure")];
  this.#span=[root.querySelector(".start-read"),root.querySelector(".end-read")];
  this.#inputs.forEach((input,i)=>{
   input.addEventListener("input",()=>{
     this.#prior??=[...this.#range];this.#panel.dataset.active=i===0?"start":"end";
     this.#apply(i,input.valueAsNumber,true);
   });
   input.addEventListener("change",()=>this.#commit(this.#prior));
   input.addEventListener("blur",()=>{if(this.#prior)this.#commit(this.#prior);});
  });
  this.#map.addEventListener("pointerdown",event=>this.#startDrag(event));
  this.#map.addEventListener("pointermove",event=>this.#moveDrag(event));
  this.#map.addEventListener("pointerup",event=>this.#endDrag(event,false));
  this.#map.addEventListener("pointercancel",event=>this.#endDrag(event,true));
  this.#map.addEventListener("lostpointercapture",event=>this.#endDrag(event,true));
  this.#render();
 }
 connectedCallback(){this.#readAttributes();}
 disconnectedCallback(){if(this.#drag)this.#endDrag({pointerId:this.#drag.id},true);}
 attributeChangedCallback(_,before,after){if(!this.#reflecting&&before!==after&&this.isConnected)this.#readAttributes();}
 get start(){return this.#range[0];}
 set start(value){this.#apply(0,Number(value),false);}
 get end(){return this.#range[1];}
 set end(value){this.#apply(1,Number(value),false);}
 setRange(start,end){
  const [a,b]=[Number(start),Number(end)];if(!Number.isFinite(a)||!Number.isFinite(b))return;
  const low=clamp(Math.round(a),0,95),high=clamp(Math.round(b),low+5,100);
  this.#range=[low,high];this.#render();this.#reflect();
 }
 #readAttributes(){this.setRange(this.getAttribute("start")??this.start,this.getAttribute("end")??this.end);}
 #reflect(){
  this.#reflecting=true;
  this.setAttribute("start",String(this.start));this.setAttribute("end",String(this.end));
  this.#reflecting=false;
 }
 #chartValue(event){
  const matrix=this.#map.getScreenCTM();if(!matrix)return this.start;
  const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  return clamp(Math.round((point.x-left)*100/width),0,100);
 }
 #startDrag(event){
  if(this.#drag||event.button!==0||!event.isPrimary)return;
  this.#commit(this.#prior);
  const value=this.#chartValue(event);
  const idx=Math.abs(value-this.start)<=Math.abs(value-this.end)?0:1;
  this.#drag={id:event.pointerId,idx,prior:[...this.#range]};
  this.#panel.dataset.active=idx===0?"start":"end";
  this.#map.classList.add("is-active");
  this.#map.setPointerCapture(event.pointerId);
  if(event.cancelable)event.preventDefault();
 }
 #moveDrag(event){if(this.#drag?.id===event.pointerId)this.#apply(this.#drag.idx,this.#chartValue(event),true);}
 #endDrag(event,cancelled){
  if(this.#drag?.id!==event.pointerId)return;
  const {idx,prior}=this.#drag;this.#drag=null;
  this.#map.classList.remove("is-active");
  if(cancelled){
   const changed=!prior.every((v,i)=>v===this.#range[i]);
   this.#range=prior;this.#render();delete this.#panel.dataset.active;
   if(changed)this.#emit("slate-cancel");
   return;
  }
  this.#apply(idx,this.#chartValue(event),true);
  this.#commit(prior);
 }
 #apply(idx,value,preview){
  if(!Number.isFinite(value))return;
  const next=idx===0?clamp(Math.round(value),0,this.end-5):clamp(Math.round(value),this.start+5,100);
  if(next===this.#range[idx])return;
  this.#range[idx]=next;this.#render();
  if(preview)this.#emit("slate-input");else this.#reflect();
 }
 #commit(before){
  delete this.#panel.dataset.active;this.#prior=null;
  if(!before||before.every((v,i)=>v===this.#range[i]))return;
  this.#reflect();
  if(!this.#reduces.matches){
    for(const a of this.#flash.getAnimations())a.cancel();
    this.#flash.animate([{opacity:.59,strokeWidth:3.6},{opacity:0,strokeWidth:.6}],{duration:350,easing:"ease-out"});
  }
  this.#announcer.textContent=`Survey reach ${this.start} to ${this.end} kilometers.`;
  this.#emit("slate-change");
 }
 #emit(type){this.dispatchEvent(new CustomEvent(type,{bubbles:true,composed:true,detail:{start:this.start,end:this.end}}));}
 #render(){
  const a=x(this.start),b=x(this.end),size=b-a;
  for(const band of [this.#selection,this.#dash]){
   band.setAttribute("x",String(a));band.setAttribute("width",String(size));
  }
  const path=`M${a} 130h${size} M${a} 193h${size}`;
  this.#reticle.setAttribute("d",path);this.#flash.setAttribute("d",path);
  for(const [i,value] of this.#range.entries()){
   const input=this.#inputs[i];
   input.min=String(i===0?0:this.start+5);input.max=String(i===0?this.end-5:100);
   input.value=String(value);input.setAttribute("aria-valuetext",`${value} kilometers`);
   this.#markers[i].setAttribute("transform",`translate(${x(value)} 0)`);
   this.#figures[i].textContent=String(value).padStart(2,"0");
   this.#span[i].textContent=`${value} km`;
  }
  this.#read.value=`${this.start} → ${this.end} KM · ${this.end-this.start} KM SPAN`;
 }
}
if(!customElements.get(tag))customElements.define(tag,ReachBracket);
