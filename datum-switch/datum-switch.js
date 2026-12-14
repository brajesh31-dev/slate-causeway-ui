const tag="slate-datum-switch";
const initialDatums=[
 {id:"river",label:"River zero",level:0},
 {id:"deck",label:"Deck reference",level:5.4},
 {id:"crest",label:"Bank crest",level:8.2}
];
const initialMeasures=[
 {label:"Sill",elevation:2.3},
 {label:"Deck",elevation:5.4},
 {label:"Crest",elevation:8.2}
];
const limit=9;
const fixed=n=>n.toLocaleString("en",{minimumFractionDigits:1,maximumFractionDigits:1});
const signed=n=>Math.abs(n)<.05?"0.0":(n>0?"+":"−")+fixed(Math.abs(n));
const svg=(tag,props)=>{
 const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [key,value] of Object.entries(props))node.setAttribute(key,String(value));
 return node;
};
const substrate=Array.from({length:13},(_,i)=>`<path d="M70 ${163+i*6}Q192 ${149+i*7} 260 ${189+i*4}T651 ${173+i*5}"/>`).join("");
export class DatumSwitch extends HTMLElement{
 static observedAttributes=["datum"];
 #datums=[...initialDatums];#measurements=[...initialMeasures];#datum="river";#reflecting=false;
 #select;#baseline;#trace;#markers;#body;#status;#axis;#read;
 constructor(){
  super();
  const root=this.attachShadow({mode:"open"});
  root.innerHTML=`<style>
   :host{display:block;min-width:0;color:#efe4ce;font:15px/1.45 system-ui,sans-serif}
   section{overflow:hidden;border:1px solid #968575;border-radius:1rem;background:linear-gradient(145deg,#493d35,#362d2a);box-shadow:0 1rem 2rem #46372b1f}
   .bay{background:#282a2b;padding:.45rem .65rem 0}.bay svg{display:block;width:100%;height:auto}
   .baseline{transform:translateY(var(--datum-line,148px));transition:transform 310ms cubic-bezier(.22,.75,.3,1)}
   .trim{stroke-dasharray:2 7;transition:stroke-dasharray 250ms ease-out 100ms}
   [data-datum-changed] .trim{stroke-dasharray:3 3}
   .body{padding:.76rem clamp(.7rem,3vw,1.22rem) 1rem}h2{font:600 1.25rem Georgia,serif;margin:.1rem 0 .4rem}
   label{display:block;font-weight:700}.toolbar{display:flex;align-items:center;gap:.35rem .75rem;flex-wrap:wrap;margin:.35rem 0 .5rem}
   select{max-width:100%;min-height:44px;padding:.35rem .65rem;color:#fff0d4;background:#554537;border:1px solid #c19e75;border-radius:.4rem;font:inherit}
   select:focus-visible{outline:2px solid #fff0bf;outline-offset:3px}
   .caption{color:#f0c998;font:700 .76rem ui-monospace,monospace}
   table{border-collapse:collapse;width:100%;font-size:.86rem;margin-top:.65rem}
   th,td{padding:.32rem .3rem;border-bottom:1px solid #795f4e;font-variant-numeric:tabular-nums}
   th:first-child{text-align:left;overflow-wrap:anywhere}th:not(:first-child),td{text-align:right}
   td.delta{font-weight:730;color:#efd6a5}
   .status{display:block;color:#ded0af;margin-top:.65rem;font-size:.79rem}
   @media(prefers-reduced-motion:reduce){.baseline,.trim{transition:none}}
  </style><section><div class="bay"><svg viewBox="0 0 720 250" aria-hidden="true"><defs>
   <linearGradient id="ash" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#626154"/><stop offset=".6" stop-color="#444840"/><stop offset="1" stop-color="#353e3a"/></linearGradient>
   <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#94785b"/><stop offset=".5" stop-color="#675341"/><stop offset="1" stop-color="#453b31"/></linearGradient>
   <linearGradient id="plumb" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fee6ac"/><stop offset=".55" stop-color="#b59461"/><stop offset="1" stop-color="#6b5338"/></linearGradient>
   <clipPath id="plate"><path d="M65 40H655L675 59V200L654 222H66L45 202V61Z"/></clipPath>
   <clipPath id="sample-cut"><path d="M67 47H650V214H67Z"/></clipPath>
  </defs>
   <path d="M62 26H657L691 57V204L657 233H63L29 204V57Z" fill="#28232a" stroke="#b69c78" stroke-opacity=".58" stroke-width="1.1"/>
   <path d="M65 34H654L683 59V202L655 227H66L38 202V61Z" fill="#605847" stroke="#d4bb8d" stroke-opacity=".46"/>
   <path d="M65 40H655L675 59V200L654 222H66L45 202V61Z" fill="url(#ash)" stroke="#211e25" stroke-width="5"/>
   <g clip-path="url(#plate)">
    <path d="M60 154L115 148L170 151L201 139L258 160L304 169L357 159L399 145L434 157L490 135L537 142L589 120L674 117V228H60Z" fill="url(#earth)" stroke="#e2c79a" stroke-opacity=".53" stroke-width="1.1"/>
    <g stroke="#e8be8d" opacity=".26" fill="none">${substrate}</g>
    <path d="M59 146L150 144L174 140L203 144L266 162Q316 180 372 153L397 143L433 155" stroke="#bdc9b0" stroke-opacity=".32" fill="none"/>
    <path d="M60 173V210H674V169L648 173L615 169L589 173L541 170L507 176L466 171L438 179L398 178L366 174L326 180L292 172L240 173L216 167L170 169L129 165L99 169Z" fill="#594c3a" fill-opacity=".54"/>
    <g class="axis" fill="none" stroke="#ddd0ab" stroke-opacity=".37"></g>
    <g class="markers" clip-path="url(#sample-cut)"></g>
    <g class="baseline">
      <path d="M65 0H657" stroke="#f6d6a0" stroke-width="1.35" class="trim"/>
      <path d="M641 -6H663L670 0L663 6H641Z" fill="url(#plumb)" stroke="#efdcae" stroke-width=".9"/>
      <circle cx="650" cy="0" r="2" fill="#5a4636"/>
      <path d="M68 -6H77L85 0L77 6H68Z" fill="#f3cd9d" opacity=".88"/>
    </g>
   </g>
   <path d="M65 40H655L675 59V200L654 222H66L45 202V61Z" fill="none" stroke="#d5bf8c" stroke-opacity=".66" stroke-width="1.08"/>
   <text x="360" y="243" text-anchor="middle" font-family="monospace" font-size="9" letter-spacing="2" fill="#dac5a0">CROSS SECTION / ELEVATION DATUM</text>
  </svg></div><div class="body"><h2>Elevation comparison</h2>
   <div class="toolbar"><label for="datum-mode">Reference datum</label><select id="datum-mode"></select><span class="caption"></span></div>
   <table><thead><tr><th scope="col">Observation</th><th scope="col">Recorded m</th><th scope="col">Relative m</th></tr></thead><tbody></tbody></table>
   <output class="status" role="status"></output>
  </div></section>`;
  this.#trace=root.querySelector("section");this.#select=root.querySelector("select");this.#baseline=root.querySelector(".baseline");
  this.#markers=root.querySelector(".markers");this.#body=root.querySelector("tbody");this.#status=root.querySelector("output");this.#axis=root.querySelector(".axis");this.#read=root.querySelector(".caption");
  this.#select.addEventListener("change",()=>{
   this.datum=this.#select.value;
   const {id,level}=this.#current();
   this.dispatchEvent(new CustomEvent("slate-datumchange",{detail:{datum:id,level},bubbles:true,composed:true}));
  });
  this.#options();this.#render();
 }
 connectedCallback(){this.#readAttribute();}
 attributeChangedCallback(){if(this.isConnected&&!this.#reflecting)this.#readAttribute();}
 get datums(){return this.#datums.map(v=>({...v}));}
 set datums(raw){
  if(!Array.isArray(raw))return;
  const seen=new Set(),next=[];
  for(const item of raw){
   if(!item||typeof item.id!=="string"||!item.id||typeof item.label!=="string"||!item.label||!Number.isFinite(item.level)||Math.abs(item.level)>1e9||seen.has(item.id))continue;
   seen.add(item.id);next.push({id:item.id,label:item.label,level:item.level});
   if(next.length===limit)break;
  }
  if(!next.length)return;
  this.#datums=next;this.#options();this.datum=seen.has(this.datum)?this.datum:next[0].id;
 }
 get measurements(){return this.#measurements.map(v=>({...v}));}
 set measurements(raw){
  if(!Array.isArray(raw))return;
  this.#measurements=raw.filter(m=>m&&typeof m.label==="string"&&m.label&&Number.isFinite(m.elevation)&&Math.abs(m.elevation)<=1e9)
    .slice(0,limit).map(m=>({label:m.label,elevation:m.elevation}));
  this.#render();
 }
 get datum(){return this.#datum;}
 set datum(raw){
  if(!this.#datums.some(d=>d.id===raw))return;
  this.#trace.toggleAttribute("data-datum-changed",this.#datum!==raw);
  this.#datum=raw;
  this.#reflecting=true;this.setAttribute("datum",raw);this.#reflecting=false;
  this.#render();
 }
 #current(){return this.#datums.find(d=>d.id===this.#datum)??this.#datums[0];}
 #readAttribute(){const candidate=this.getAttribute("datum");this.datum=this.#datums.some(d=>d.id===candidate)?candidate:this.#current().id;}
 #options(){
  this.#select.replaceChildren(...this.#datums.map(d=>{
   const opt=document.createElement("option");opt.value=d.id;opt.textContent=d.label;return opt;
  }));
 }
 #render(){
  const selected=this.#current();this.#select.value=selected.id;
  const elevations=[...this.#datums.map(d=>d.level),...this.#measurements.map(m=>m.elevation)];
  const low=Math.min(...elevations),high=Math.max(...elevations),span=Math.max(1,high-low);
  const y=e=>+(190-(e-low)*122/span).toFixed(2);
  this.#baseline.style.setProperty("--datum-line",`${y(selected.level)}px`);
  this.#read.textContent=`${fixed(selected.level)} m absolute`;
  this.#status.value=`Relative elevations are calculated from ${selected.label}, ${fixed(selected.level)} meters. The recorded elevations are unchanged.`;
  this.#axis.replaceChildren(...Array.from({length:6},(_,i)=>svg("path",{d:`M85 ${68+i*24.4}H640`,"stroke-dasharray":"1 6"})));
  this.#markers.replaceChildren(...this.#measurements.map((m,i)=>{
   const px=154+(this.#measurements.length===1?206:i*406/Math.max(1,this.#measurements.length-1));
   const py=y(m.elevation),group=svg("g",{class:"measurement",transform:`translate(${px} ${py})`});
   group.append(svg("path",{d:"M0 -13V13M-13 0H13",stroke:"#e6d5b5","stroke-opacity":".71"}),
    svg("path",{d:"M0 -5L5 0L0 5L-5 0Z",fill:"#f1d2a0",stroke:"#43352d","stroke-width":"1.05"}));
   return group;
  }));
  const rows=this.#measurements.map(m=>{
   const tr=document.createElement("tr"),label=document.createElement("th"),recorded=document.createElement("td"),delta=document.createElement("td");
   label.scope="row";label.textContent=m.label;recorded.textContent=fixed(m.elevation);delta.className="delta";delta.textContent=signed(m.elevation-selected.level);
   tr.append(label,recorded,delta);return tr;
  });
  if(!rows.length){
   const row=document.createElement("tr"),cell=document.createElement("td");
   cell.colSpan=3;cell.textContent="No observations supplied.";row.append(cell);rows.push(row);
  }
  this.#body.replaceChildren(...rows);
 }
}
if(!customElements.get(tag))customElements.define(tag,DatumSwitch);
