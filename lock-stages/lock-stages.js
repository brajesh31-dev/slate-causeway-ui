const tag="slate-lock-stages";
const phases=[
 {label:"Approach",note:"Verify the entry checklist before moving on.",level:177,entry:37,exit:0},
 {label:"Secure",note:"Record the closed-entry checkpoint.",level:177,entry:0,exit:0},
 {label:"Equalize",note:"Track the chamber equalization checkpoint.",level:142,entry:0,exit:0},
 {label:"Exit",note:"Record clearance and complete the sequence.",level:142,entry:0,exit:36}
];
const outcomes=new Set(["active","blocked","complete"]);
const rivets=Array.from({length:8},(_,i)=>`<circle cx="${114+i*69}" cy="78" r="2.8"/>`).join("");
const surface=Array.from({length:7},(_,i)=>`<path d="M${191+i*14} ${145+i*4}Q363 ${123+i*13} ${540-i*16} ${155+i*6}"/>`).join("");
export class LockStages extends HTMLElement{
 static observedAttributes=["stage","status","readonly"];
 #stage=0;#status="active";#reflecting=false;#panel;#list;#body;#next;#back;#badge;
 constructor(){
  super();
  const root=this.attachShadow({mode:"open"});
  root.innerHTML=`<style>
   :host{display:block;min-width:0;color:#efe8d4;font:15px/1.45 system-ui,sans-serif}
   section{border:1px solid #788480;border-radius:1rem;overflow:hidden;background:linear-gradient(145deg,#34484d,#25343a);box-shadow:0 1rem 2rem #20323c20}
   .bay{padding:.4rem .6rem 0;background:#253239}svg{display:block;width:100%;height:auto}
   .entry-gate,.exit-gate{transform:translateY(var(--lift,0px));transition:transform 320ms cubic-bezier(.22,.72,.34,1)}
   .entry-gate{--lift:var(--entry,0px)}.exit-gate{--lift:var(--exit,0px)}
   .chamber{transform:translateY(var(--water,0px));transition:transform 470ms cubic-bezier(.17,.64,.31,1) 80ms}
   [data-stage="3"] .exit-gate{transition-delay:225ms}
   .check{opacity:0;transform:scale(.92);transform-origin:center;transform-box:fill-box;transition:opacity 220ms 120ms,transform 290ms 120ms}
   [data-status="complete"] .check{opacity:1;transform:scale(1)}
   .main{padding:.75rem clamp(.7rem,3vw,1.25rem) 1rem}
   .bar{display:flex;align-items:center;justify-content:space-between;gap:.4rem 1rem;flex-wrap:wrap}h2{font:600 1.24rem Georgia,serif;margin:0}
   output{font:700 .74rem ui-monospace,monospace;letter-spacing:.06em;color:#f2d9ad}
   [data-status="blocked"] output{color:#ffcfae}
   ol{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.42rem;margin:1rem 0 .8rem;padding:0;list-style:none}
   li{padding:.4rem .45rem;border:1px solid #72827e;border-radius:.4rem;overflow-wrap:anywhere}
   li[aria-current="step"]{border-color:#edc383;background:#43564f}
   li[data-done]{border-color:#99a789;background:#354742}
   .step-state{display:block;margin-top:.08rem;color:#ded2a6;font-size:.66rem;letter-spacing:.045em}
   .step-state:empty{display:none}
   .count{display:block;color:#d7c399;font:700 .71rem ui-monospace,monospace}.name{font-size:.84rem;font-weight:710}
   .description{color:#ded7bd;margin:.35rem 0 .65rem}
   .actions{display:flex;gap:.45rem .7rem;flex-wrap:wrap}
   button{min-height:44px;padding:.4rem .8rem;color:#f6e7c7;background:#46594f;border:1px solid #a8ae8c;border-radius:.45rem;font:700 .9rem system-ui,sans-serif;cursor:pointer}
   button:disabled{opacity:.56;cursor:default}button:focus-visible{outline:2px solid #fff0bb;outline-offset:3px}
   @media(max-width:31rem){ol{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @media(prefers-reduced-motion:reduce){.entry-gate,.exit-gate,.chamber,.check{transition:none}}
  </style><section data-stage="0" data-status="active">
  <div class="bay"><svg viewBox="0 0 720 276" aria-hidden="true"><defs>
   <linearGradient id="well" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#475c62"/><stop offset=".52" stop-color="#283a43"/><stop offset="1" stop-color="#223139"/></linearGradient>
   <linearGradient id="brick" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a19475"/><stop offset=".48" stop-color="#706b58"/><stop offset="1" stop-color="#504b42"/></linearGradient>
   <linearGradient id="fluid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8cac9f"/><stop offset=".38" stop-color="#62898a"/><stop offset="1" stop-color="#315762"/></linearGradient>
   <pattern id="blocks" width="37" height="15" patternUnits="userSpaceOnUse"><path d="M0 0H37M18.5 0v7.5M0 7.5H37M5 7.5V15" stroke="#d4bf94" stroke-opacity=".36" stroke-width=".85"/></pattern>
   <pattern id="cut" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0l8 8M-4 4l8 8M4-4l8 8" stroke="#140f15" stroke-opacity=".32" stroke-width="1.2"/></pattern>
   <clipPath id="chamber-cut"><path d="M183 94H537V217H183Z"/></clipPath>
   <clipPath id="apron-cut"><path d="M57 62H661V226H57Z"/></clipPath></defs>
   <path d="M60 39H659L681 62V221L662 241H58L39 222V62Z" fill="#232c33" stroke="#687879" stroke-width="1.35"/>
   <path d="M64 46H655L674 66V218L657 233H64L47 219V66Z" fill="url(#well)" stroke="#c0b495" stroke-opacity=".57"/>
   <path d="M60 177H183V217H60Z" fill="url(#fluid)"/><path d="M537 142H661V217H537Z" fill="url(#fluid)"/>
   <path d="M60 174Q112 180 183 174M537 138Q606 143 661 140" fill="none" stroke="#bfe2d3" stroke-opacity=".66"/>
   <g clip-path="url(#chamber-cut)"><g class="chamber"><path d="M183 142H537V290H183Z" fill="url(#fluid)"/><path d="M183 142Q260 135 358 143T537 142" fill="none" stroke="#f0e3ad" stroke-width="1.7"/><g stroke="#e0e6bc" stroke-opacity=".3" fill="none">${surface}</g></g></g>
   <path d="M62 216H172V200H188V215H532V200H548V216H658V230H62Z" fill="url(#brick)" stroke="#d6bf95" stroke-width="1.05"/>
   <path d="M62 216H172V200H188V215H532V200H548V216H658V230H62Z" fill="url(#blocks)"/>
   <path d="M76 64H644V90H76Z" fill="#69746b" stroke="#bda986" stroke-width="1.5"/><path d="M84 68H636V86H84Z" fill="url(#cut)"/>
   <g fill="#344747" stroke="#d5b98b" stroke-width="1">${rivets}</g>
   <path d="M172 88h17v115h-17ZM531 88h17v115h-17Z" fill="#1d2e38" stroke="#ac9d7a" stroke-width="1.05"/>
   <g clip-path="url(#apron-cut)">
    <g class="entry-gate"><path d="M167 91H196L198 103V216L189 222H175L167 215Z" fill="url(#brick)" stroke="#d4ba8b" stroke-width="1.2"/><path d="M173 105H191V209H173Z" fill="url(#cut)"/><path d="M179 110V204M185 110V204" stroke="#e0c396" stroke-opacity=".55"/></g>
    <g class="exit-gate"><path d="M524 91H553L555 103V216L546 222H532L524 215Z" fill="url(#brick)" stroke="#d4ba8b" stroke-width="1.2"/><path d="M530 105H548V209H530Z" fill="url(#cut)"/><path d="M536 110V204M542 110V204" stroke="#e0c396" stroke-opacity=".55"/></g>
   </g>
   <path d="M280 118H440M295 127H425" stroke="#c4d4be" stroke-opacity=".3" stroke-dasharray="2 6"/>
   <g fill="#e2d1ac" text-anchor="middle" font-family="monospace" font-size="9" letter-spacing="1.05"><text x="116" y="118">LOW REACH</text><text x="360" y="109">LOCK CHAMBER</text><text x="603" y="118">HIGH REACH</text></g>
   <g class="check"><circle cx="360" cy="163" r="24" fill="#2d4643" stroke="#ebcb92" stroke-width="1.5"/><path d="M350 163L357 170L371 155" fill="none" stroke="#f9ddae" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
   <path d="M310 248H410" stroke="#b3a982" stroke-opacity=".6"/><text x="360" y="265" fill="#d8caa9" font-family="monospace" font-size="9" text-anchor="middle" letter-spacing="2">SECTION AA / LOCK SEQUENCE</text>
  </svg></div>
  <div class="main"><div class="bar"><h2>Lock progress</h2><output role="status"></output></div><ol>
  ${phases.map((p,i)=>`<li><span class="count">0${i+1}</span><span class="name">${p.label}</span><span class="step-state"></span></li>`).join("")}</ol>
  <p class="description"></p><div class="actions"><button class="back" type="button">Back</button><button class="next" type="button">Next stage</button></div></div></section>`;
  this.#panel=root.querySelector("section");this.#list=[...root.querySelectorAll("li")];this.#body=root.querySelector(".description");
  this.#badge=root.querySelector("output");this.#back=root.querySelector(".back");this.#next=root.querySelector(".next");
  this.#back.addEventListener("click",()=>this.#act(-1));
  this.#next.addEventListener("click",()=>this.#act(1));
  this.#render();
 }
 connectedCallback(){this.#fromAttributes();}
 attributeChangedCallback(){if(!this.#reflecting&&this.isConnected)this.#fromAttributes();}
 get stage(){return this.#stage;}
 set stage(value){this.update({stage:value,status:"active"});}
 get status(){return this.#status;}
 set status(value){this.update({status:value});}
 update({stage=this.stage,status=this.status}={}){
  let value=Number(stage);
  if(!Number.isFinite(value)||!outcomes.has(status))return false;
  value=Math.max(0,Math.min(phases.length-1,Math.round(value)));
  if(status==="complete")value=phases.length-1;
  this.#stage=value;this.#status=status;
  this.#reflecting=true;this.setAttribute("stage",String(value));this.setAttribute("status",status);this.#reflecting=false;
  this.#render();return true;
 }
 #fromAttributes(){
  const stage=this.getAttribute("stage")??this.stage,status=this.getAttribute("status")??this.status;
  if(!this.update({stage,status}))this.#render();
 }
 #act(change){
  if(this.hasAttribute("readonly")||this.status==="blocked")return;
  if(change<0&&this.status==="complete")this.update({status:"active"});
  else if(change>0&&this.stage===phases.length-1)this.update({status:"complete"});
  else this.update({stage:this.stage+change,status:"active"});
  this.dispatchEvent(new CustomEvent("slate-stagechange",{bubbles:true,composed:true,detail:{stage:this.stage,status:this.status}}));
 }
 #render(){
  const current=phases[this.stage],state=this.status;
  this.#panel.dataset.stage=String(this.stage);this.#panel.dataset.status=state;
  this.#panel.style.setProperty("--water",`${current.level-142}px`);
  this.#panel.style.setProperty("--entry",`${-current.entry}px`);
  this.#panel.style.setProperty("--exit",`${-current.exit}px`);
  this.#list.forEach((item,i)=>{
   if(i===this.stage&&state!=="complete")item.setAttribute("aria-current","step");
   else item.removeAttribute("aria-current");
   const label=item.lastElementChild;
   const done=i<this.stage||state==="complete";
   item.toggleAttribute("data-done",done);
   label.textContent=done?"Recorded":i===this.stage&&state==="blocked"?"Blocked":"";
  });
  this.#badge.value=state==="complete"?"Complete":`${state==="blocked"?"Blocked · ":""}${this.stage+1} / ${phases.length} · ${current.label}`;
  this.#body.textContent=state==="complete"?"All four checkpoints have been recorded.":state==="blocked"?`Paused at ${current.label.toLowerCase()}. Resume through the host application.`:current.note;
  const readonly=this.hasAttribute("readonly");
  this.#back.hidden=this.#next.hidden=readonly;
  this.#back.disabled=this.stage===0||state==="blocked";
  this.#next.disabled=state!=="active";
  this.#next.textContent=this.stage===phases.length-1?"Complete steps":"Next stage";
 }
}
if(!customElements.get(tag))customElements.define(tag,LockStages);
