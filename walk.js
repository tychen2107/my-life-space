import {stationSkins,resolveSkin,suggestSkin} from "./station-skins.mjs";
import {layoutKey,appUrl,decodeLayout,readPlaces,landing,vacancySites,protectedOverlap,clinicSite} from "./layout.mjs?v=10-guide";
import {shiftSky} from "./stars.js?v=7";
import {length,height,decks,ladders,deck,bound,route} from "./terrain.mjs?v=6";
const stock=[
 {x:124,floor:"river",name:"厝裡有",art:"station-1.webp",path:"chuliyouhave",category:"日常生活",icon:"guide-icon-chuliyouhave.png",desc:"管理家中備品、庫存、效期與補貨提醒。"},
 {x:413,floor:"river",name:"今天吃什麼",art:"station-2.webp",path:"eat-today",category:"日常生活",icon:"guide-icon-eat-today.png",desc:"收藏餐廳、隨機選餐、揪團訂餐。"},
 {x:620,floor:"left",name:"雲朵記帳",art:"station-3.webp",path:"cloud-ledger",category:"財務管理",icon:"guide-icon-cloud-ledger.png",desc:"記錄日常收入、支出及消費統計。"},
 {x:974,floor:"right",name:"飲料杯杯",art:"station-4.webp",path:"drink-cup",category:"日常生活",icon:"guide-icon-drink-cup.png",desc:"記錄喝過的飲料、口味及喜好。"},
 {x:1005,floor:"river",name:"旅程空間",art:"station-5.webp",path:"travel-ledger",category:"旅遊與健康",icon:"guide-icon-travel-ledger.png",desc:"規劃旅遊行程、機酒、旅費及旅遊回憶。"},
 {x:488,floor:"crown",name:"貼貼日曆",art:"station-6.webp",path:"daily-journal",category:"日常生活",icon:"guide-icon-daily-journal.png",desc:"查看行程、寫日記、貼貼紙及每日打卡。"},
 {x:1233,floor:"right",name:"小金庫",art:"station-7.webp",path:"little-vault",category:"財務管理",icon:"guide-icon-little-vault.png",desc:"統整所有帳戶餘額與個人資產。"},
 {x:1353,floor:"lookout",name:"亭有錢途",art:"station-8.webp",path:"my-life-space",category:"財務管理",icon:"guide-icon-my-life-space.webp",desc:"管理外幣、基金、保險及投資損益。"},
 {x:690,floor:"crown",name:"股股有錢賺",art:"station-9.webp",path:"gugu-stock",category:"財務管理",icon:"guide-icon-gugu-stock.png",desc:"管理股票、ETF、交易紀錄及股息。"},
 {x:1545,floor:"river",name:"億起有錢",art:"station-10.webp",path:"billion-together",category:"財務管理",icon:"guide-icon-billion-together.png",desc:"規劃存錢目標、購屋及房貸。"},
 {x:1320,floor:"river",name:"健康人森",art:"station-11.webp",path:"healthy-life",category:"旅遊與健康",icon:"guide-icon-healthy-life.png",desc:"記錄血壓、血糖及日常身體健康狀況。"}
];
const guideGroups=["財務管理","日常生活","旅遊與健康","其他"];
const guideOrder=["cloud-ledger","little-vault","gugu-stock","my-life-space","billion-together","chuliyouhave","eat-today","drink-cup","daily-journal","travel-ledger","healthy-life"];
const $=id=>document.getElementById(id),world=$("world"),marker=$("marker"),wash=$("wash"),view=$("view"),mapScroll=$("mapScroll"),panel=$("panel"),enter=$("enter"),note=$("sceneNote");
const base="https://tychen2107.github.io/";
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let viewW=0,viewH=0,nativeBrowsing=false;
let x=285,floor="river",y=deck(floor).y,unit=1,cam=0,margin=0,steps=[],climb=null,held=0,last=0,lastNear=null,focusBefore=null,manualCam=null;
const visited=new Set();
const lots=[...stock.map(s=>({id:s.path,x:s.x,floor:s.floor})),{id:"vacant-a",x:636,floor:"river"},{id:"vacant-b",x:1172,floor:"lookout"},{id:"vacant-c",x:1518,floor:"right"},{id:"vacant-d",x:830,floor:"river"},{id:"vacant-e",x:350,floor:"left"},{id:"vacant-f",x:879,floor:"crown"}];
const catalog=new Map(stock.map(s=>[s.path,{...s,id:s.path}]));
let stored;try{stored=localStorage.getItem(layoutKey);}catch{}
const critters=[];
let pets={};try{pets=JSON.parse(stored||"null")?.pets??{};}catch{}
let draftPets=null;
let {positions,own}=decodeLayout(stored,stock,lots),places=readPlaces(stored,lots,decks),draft=null,adding=false,drag=null,homes=[],stops=[],offers={};
const houseFor=id=>catalog.get(id)??own.get(id);
const emptyHome={name:"空屋",art:"station-empty.svg"};
const currentPlaces=()=>draft??places;
const houseGap=()=>166;
const activeAnimal=q=>{
 const p=(draftPets??pets)[q.lot],d=p&&deck(p.floor);
 return d&&Number.isFinite(p.x)&&p.x>=d.a+45&&p.x<=d.b-45?{...q,x:p.x,floor:p.floor}:q;
};
const artWidth=(el,fallback)=>((el?.getBoundingClientRect().width||fallback)*.91)/unit;
const petFootprints=(except="")=>critters.filter(q=>q.lot!==except).map(q=>({...activeAnimal(q),width:artWidth(q.el,24)}));
function paintPets(){
 $("animals").setAttribute("aria-hidden",String(!draft));
 for(const q of critters){
  const pos=activeAnimal(q);
  q.el.style.setProperty("--x",pos.x);q.el.style.setProperty("--floor",100*(deck(pos.floor).y-3)/height+"%");
  if(draft){q.el.tabIndex=0;q.el.setAttribute("role","button");q.el.setAttribute("aria-label","搬動"+q.name);}
  else{q.el.removeAttribute("tabindex");q.el.removeAttribute("role");q.el.removeAttribute("aria-label");}
 }
}

function persistLayout(){
 try{localStorage.setItem(layoutKey,JSON.stringify({positions,places,pets,own:[...own.values()]}));return true;}catch{return false;}
}

const build=({tag,cls,text,attrs={}})=>{
 const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;
};
const img=(s,cls)=>build({tag:"img",cls,attrs:{src:""+s.art,alt:"",draggable:"false"}});
const link=(s,cls,text)=>build({tag:"a",cls,text,attrs:{href:s.url??base+s.path+"/",target:"_blank",rel:"noopener noreferrer"}});
const svg=(tag,attrs,parent)=>{
 const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 parent.append(el);return el;
};
const defs=document.querySelector("svg.scenery defs");
for(const [id,top,mid,last] of [["bank","#c6c6b5","#b5a6b5","#7b799d"],["ledge","#c5c5b1","#c2afb3","#827c9f"]]){
 const g=svg("linearGradient",{id,x2:"0%",y2:"100%"},defs);
 for(const [offset,color] of [["0%",top],["38%",mid],["100%",last]])svg("stop",{offset,"stop-color":color},g);
}
const paper=svg("filter",{id:"paperNoise",x:"0%",y:"0%",width:"100%",height:"100%"},defs);
svg("feTurbulence",{type:"fractalNoise",baseFrequency:".54",numOctaves:3,seed:7},paper);
const gard=$("garden"),layers=$("platforms");
for(const d of decks){
 const {a,b,y,row}=d,w=b-a,n=row?34:58;
 const g=svg("g",{},layers);
 const rim=svg("filter",{id:"edge-"+d.id,x:"-3%",y:"-15%",width:"106%",height:"130%"},defs);
 svg("feTurbulence",{type:"fractalNoise",baseFrequency:".055 .14",numOctaves:2,seed:31+row,result:"ripple"},rim);
 svg("feDisplacementMap",{in:"SourceGraphic",in2:"ripple",scale:"4",xChannelSelector:"R",yChannelSelector:"G"},rim);
 g.setAttribute("filter",`url(#edge-${d.id})`);
 const silhouette=`M${a} ${y} Q${a+12} ${y-10} ${a+26} ${y-8} H${b-17} Q${b} ${y-9} ${b} ${y+3} L${b-14} ${y+n*.58} Q${b-31} ${y+n} ${b-80} ${y+n*.74} T${a+w*.51} ${y+n*.78} T${a+65} ${y+n*.82} Q${a+16} ${y+n*.68} ${a} ${y}Z`;
 svg("path",{d:silhouette,fill:`url(#${row?"ledge":"bank"})`,stroke:"#948461","stroke-width":1.3,"stroke-opacity":".6"},g);
 svg("path",{d:silhouette,fill:"url(#grain)"},g);
 svg("path",{d:`M${a+4} ${y} Q${a+12} ${y-7} ${a+30} ${y-7} H${b-16} Q${b-10} ${y-5} ${b-6} ${y}`,fill:"none",stroke:"#899c70","stroke-width":7,"stroke-linecap":"round"},g);
 svg("path",{d:`M${a+12} ${y-6} H${b-14}`,fill:"none",stroke:"#edddac","stroke-width":3.5,"stroke-linecap":"round"},g);
 for(let i=0;i<Math.floor(w/28);i++){
  const u=a+13+i*28+(i%3)*4,v=y+15+(i%5)*4;
  if(i%5===0)svg("use",{href:"#sprig",transform:`translate(${u} ${y-4}) scale(${.48+i%3*.11})`,opacity:".92"},gard);
  svg("ellipse",{cx:u,cy:v,rx:5+i%7,ry:2+i%3,fill:i%2?"#f3dfb9":"#8e986f",opacity:".38",transform:`rotate(${i%3*12-12} ${u} ${v})`},g);
 }
}
// Little field details leave ladders and app signs unobstructed.
const decorate=[
 [58,"river","stones"],[176,"river","pot"],[318,"river","bench"],[513,"river","flowers"],[785,"river","fence"],[1093,"river","pot"],[1490,"river","flowers"],[34,"river","rabbit"],[518,"river","cat"],[552,"river","flowers"],[1250,"river","rabbit"],
 [146,"left","flowers"],[478,"left","bench"],[535,"left","pot"],[654,"left","flowers"],[1034,"right","fence"],[1161,"right","flowers"],[1303,"right","pot"],[197,"left","birds"],[548,"left","flowers"],[1305,"right","cat"],
 [318,"crown","flowers"],[585,"crown","flowers"],[823,"crown","bench"],[1160,"lookout","flowers"],[1225,"lookout","bench"],[1452,"lookout","pot"],[570,"crown","birds"],[1212,"lookout","flowers"],[1430,"lookout","rabbit"],
];
for(const [x,id,kind] of decorate){
 const g=svg("g",{transform:`translate(${x} ${deck(id).y-4})`,opacity:".94"},gard);
 if(kind==="bench"){
  svg("use",{href:"#bench-art"},g);
  for(const side of [-1,1])svg("use",{href:"#sprig",transform:`translate(${side*28} 0) scale(${side*.73} .65)`},g);
 }else if(["rabbit","cat","birds"].includes(kind)){
  // Anchor to the platform but keep the painted assets in CSS pixel proportions.
  const animals=$("animals");
  const pair=kind==="birds"?[{name:"bird",shift:-13},{name:"bird",shift:12,small:true}]:[{name:kind,shift:0}];
  for(const animal of pair){
   const el=build({tag:"img",cls:"animal animal-"+animal.name+(animal.small?" animal-small":""),attrs:{src:"critter-"+animal.name+".webp",alt:"",draggable:"false"}});
   const q={el,lot:id+"-"+x+"-"+animal.shift,name:{cat:"小貓",rabbit:"小兔",bird:"小鳥"}[animal.name],x:x+animal.shift,floor:id,pet:true};
   el.dataset.pet=q.lot;critters.push(q);
   el.onpointerdown=e=>{if(draft)startHouseDrag(e,el,activeAnimal(q));};
   el.onkeydown=e=>{if(draft)nudgeHouse(e,activeAnimal(q));};
   animals.append(el);
  }
 }else if(kind==="fence"){
  svg("path",{d:"M-23-8Q0-12 24-9m-47 7q23-4 47-1M-19 0v-16m12 15v-18m12 16v-18m12 20v-19",stroke:"#b19471","stroke-width":"3.7","stroke-linecap":"round",fill:"none"},g);
  svg("path",{d:"M-22-9Q0-13 24-10",stroke:"#efdbaf","stroke-width":"1.15",fill:"none"},g);
 }else if(kind==="pot"){
  svg("path",{d:"M-12-10Q0-13 12-10L8 1H-8Z",fill:"#bb866e",stroke:"#9e705f","stroke-width":"1.2"},g);
  svg("path",{d:"M-13-10Q0-8 13-11",stroke:"#ecc5a0","stroke-width":"3.5","stroke-linecap":"round"},g);
  for(const [i,j] of [[-5,.59],[3,.77]])svg("use",{href:"#sprig",transform:`translate(${i} -10) scale(${j})`},g);
 }else if(kind==="flowers"){
  for(const [j,sc] of [[-15,.64],[-4,1],[13,.86],[23,.55]])svg("use",{href:"#sprig",transform:`translate(${j} ${j%2?1:-2}) scale(${sc})`},g);
  svg("path",{d:"M-14 0q-4-7-11-7m10 7q-1-8 3-8m27 8q2-6 10-8",stroke:"#80996e","stroke-width":2,"stroke-linecap":"round",fill:"none"},g);
 }else{
  svg("path",{d:"M-16-1q4-8 12-4q6-6 11 0q8-4 11 3q-15 4-34 1Z",fill:"#c5bd9d",stroke:"#a5a186","stroke-width":"1.2"},g);
  svg("use",{href:"#sprig",transform:"translate(12 -1) scale(.65)"},g);
 }
}
for(const l of ladders){
 const {x}=l,t=deck(l.hi).y-10,b=deck(l.lo).y+1;
 const g=svg("g",{id:"art-"+l.id,"stroke-linecap":"round"},gard);
 svg("path",{d:`M${x-8} ${t} L${x-10} ${b} M${x+8} ${t} L${x+10} ${b}`,stroke:"#927a5e","stroke-width":4.5},g);
 for(let i=t+8;i<b-3;i+=12)svg("path",{d:`M${x-7} ${i} Q${x} ${i-2} ${x+8} ${i}`,stroke:"#b2916e","stroke-width":3.6},g);
 svg("path",{d:`M${x-9} ${t+2} v${b-t-4} M${x+7} ${t+3} v${b-t-5}`,stroke:"#e7c99b","stroke-width":1.3,opacity:".8"},g);
 const hit=build({tag:"button",cls:"ladder-hit",attrs:{type:"button","aria-label":"走到木梯並換層","data-ladder":l.id}});
 hit.style.setProperty("--x",x);hit.style.setProperty("--top",100*t/height+"%");hit.style.setProperty("--tall",100*(b-t)/height+"%");
 hit.onclick=()=>{if(climb||panel.open||draft||adding)return;const first=floor===l.hi?l.hi:l.lo;go(x,first,[{x,ladder:l.id,to:first===l.hi?l.lo:l.hi}]);};
 $("ladderTargets").append(hit);
}
svg("rect",{x:0,y:0,width:length,height,filter:"url(#paperNoise)",opacity:".14",style:"mix-blend-mode:multiply;pointer-events:none"},$("garden"));
const flat=$("terrainFlat"),liveTerrain=document.querySelector(".scenery");
const useFlat=()=>{if(flat.naturalWidth){flat.classList.add("ready");liveTerrain.hidden=true;liveTerrain.style.display="none";}};
if(flat.complete)useFlat();else flat.addEventListener("load",useFlat,{once:true});
const pad=build({tag:"div",cls:"landing-pad",attrs:{"aria-hidden":"true"}});pad.hidden=true;view.append(pad);
function renderHomes(focusId){
 const coordinates=currentPlaces();
 stops=lots.flatMap(l=>{const home=houseFor(positions[l.id]);return home?[{...home,floor:coordinates[l.id]?.floor??l.floor,x:coordinates[l.id]?.x??l.x,lot:l.id}]:[];});
 const entries=new Map(stops.map(h=>[h.lot,h]));
 offers=adding?vacancySites(lots,positions,coordinates,decks,houseGap(),c=>!protectedOverlap(c,78/unit,petFootprints(),4/unit)):{};
 homes=lots.flatMap(l=>{
  const house=entries.get(l.id),site=house??offers[l.id];
  if(!site)return [];
  const s=house??emptyHome;
  const label=draft?s.name+"，拖曳搬屋":house?"開啟"+s.name:"空屋，新增 App";
  const el=build({tag:"button",cls:"home"+(!house?" vacant":""),attrs:{type:"button","aria-label":label,"data-lot":l.id}});
  el.dataset.floor=site.floor;el.style.setProperty("--x",site.x);el.style.setProperty("--floor",100*deck(site.floor).y/height+"%");
  el.append(img(s,"house-art"),build({tag:"span",cls:"plaque",text:s.name}));
  el.onclick=()=>{if(draft){showEditNote("按住屋子拖到平台上的空處，放開就定位。");return;}if(adding&&house){showEditNote("選一間標有「空屋」的小站，才會新增。");return;}if(house)openHouse(house);else editOwn(l.id);};
  if(draft&&house){
   el.onpointerdown=e=>startHouseDrag(e,el,house);
   el.onkeydown=e=>nudgeHouse(e,house);
  }
  return [el];
 });
 $("homes").replaceChildren(...homes);paintPets();
 $("visited").textContent=visited.size+" / "+stops.length+" 間";
 if(focusId)homes.find(el=>el.dataset.lot===focusId)?.focus({preventScroll:true});
}
function showEditNote(extra){
 $("moveNote").textContent=extra??(adding?"左右滑，看空屋位置。點一間就能填名稱和網址。":"按住小站或小動物拖曳，排好再按完成。");
}
function showEditMode(){
 $("moveHomes").setAttribute("aria-pressed",String(!!draft));
 $("moveHomes").textContent=draft?"搬屋中":"搬小屋";
 $("addHomes").setAttribute("aria-pressed",String(adding));
 $("moveDock").hidden=!draft&&!adding;
 $("saveMove").hidden=!draft;
 $("cancelMove").textContent=adding?"返回":"取消";
 document.querySelector(".controls").hidden=!!draft||adding;
 document.querySelector(".game").classList.toggle("moving-homes",!!draft);
 document.querySelector(".game").classList.toggle("adding-homes",adding);
 renderHomes();
 syncPlanetBack();
 if(adding&&!Object.keys(offers).length)showEditNote("目前沒有空屋可用。自訂小站可先騰空，或搬開太靠近空屋的站。");
 else if(adding||draft)showEditNote();
}
function beginEdit(mode){
 if(drag)return;
 held=0;steps=[];manualCam=cam;
 if(mode==="add"){if(draft)return;adding=!adding;}
 else{if(adding)return;if(draft){$("saveMove").focus();return;}draft={...places};draftPets={...pets};}
 showEditMode();
}
function finishEdit(commit=false){
 if(drag)return;
 if(draft&&commit){const before=places,formerPets=pets;places=draft;pets=draftPets;if(!persistLayout()){places=before;pets=formerPets;showEditNote("這個瀏覽器存不下配置，原本的位置沒改。");return;}}
 const trigger=adding?"addHomes":"moveHomes";
 draft=null;draftPets=null;adding=false;showEditMode();$(trigger).focus({preventScroll:true});
}
function setDraftLocation(h,target){
 if(target.reason){showEditNote(target.reason==="animal"?"這裡有小動物，往旁邊一點就可以放。":target.reason==="overlap"?"這裡有另一間小站，找一塊空處再放。":"要放在平台上。小站先留在原處。");return;}
 if(h.pet)draftPets={...draftPets,[h.lot]:{x:target.x,floor:target.floor}};
 else draft={...draft,[h.lot]:{x:target.x,floor:target.floor}};
 renderHomes(h.lot);showEditNote("「"+h.name+"」已放好。可繼續拖，排好再按完成。");
}
function pickLanding(px,py,h,el){
 const p=landing(px,py,decks,h.pet?[]:stops,h.lot,houseGap());
 if(p.reason)return p;
 const w=artWidth(h.pet?el:el?.querySelector("img"),h.pet?24:104);
 const others=petFootprints(h.pet?h.lot:"");
 if(protectedOverlap(p,w,others,4/unit))return {...p,reason:"animal"};
 if(h.pet){
  const houses=stops.map(x=>({...x,width:artWidth(homes.find(v=>v.dataset.lot===x.lot)?.querySelector("img"),104)}));
  if(protectedOverlap(p,w,houses,4/unit))return {...p,reason:"overlap"};
 }
 return p;
}
function startHouseDrag(e,el,house){
 if(!draft||drag||e.button!==0)return;
 e.preventDefault();
 const r=view.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;
 drag={id:e.pointerId,el,house,px,py,sx:px,sy:py,dx:house.x*unit+margin-cam-px,dy:deck(house.floor).y*r.height/height-py,didMove:false,ghost:null,tx:null};
 nativeBrowsing=false;manualCam=cam=mapScroll.scrollLeft;el.setPointerCapture(e.pointerId);
}
function paintHouseDrag(){
 if(!drag?.didMove)return;
 const q=drag,r=view.getBoundingClientRect();
 const gx=q.px+q.dx,gy=q.py+q.dy;
 q.tx=pickLanding((gx+cam-margin)/unit,gy*height/r.height,q.house,q.el);
 q.ghost.style.left=gx+"px";q.ghost.style.top=gy+"px";
 q.ghost.classList.toggle("invalid",!!q.tx.reason);
 pad.hidden=!q.tx.floor;
 if(!pad.hidden){
  pad.style.left=(q.tx.x*unit+margin-cam)+"px";pad.style.top=(deck(q.tx.floor).y*r.height/height)+"px";
  pad.classList.toggle("blocked",!!q.tx.reason);pad.classList.toggle("tiny-pad",!!q.house.pet);
 }
}
function finishHouseDrag(e,commit){
 if(!drag||drag.id!==e.pointerId)return;
 const q=drag;
 if(commit&&q.didMove){
  const r=view.getBoundingClientRect();q.px=e.clientX-r.left;q.py=e.clientY-r.top;paintHouseDrag();
 }
 drag=null;q.ghost?.remove();q.el.classList.remove("drag-origin");pad.hidden=true;
 if(commit&&q.didMove&&q.tx)setDraftLocation(q.house,q.tx);
 if(q.didMove){blockHouseClick=true;setTimeout(()=>{blockHouseClick=false;},0);}
}
let blockHouseClick=false;
view.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 e.preventDefault();
 const q=drag,r=view.getBoundingClientRect();q.px=e.clientX-r.left;q.py=e.clientY-r.top;
 if(!q.didMove&&Math.hypot(q.px-q.sx,q.py-q.sy)>=5){
  q.didMove=true;q.el.classList.add("drag-origin");
  q.ghost=build({tag:"div",cls:"home drag-ghost",attrs:{"aria-hidden":"true"}});
  if(q.house.pet){q.ghost.classList.add("pet-ghost");const copy=q.el.cloneNode(false);copy.removeAttribute("tabindex");copy.removeAttribute("data-pet");copy.removeAttribute("role");copy.removeAttribute("aria-label");copy.style.height=q.el.getBoundingClientRect().height+"px";q.ghost.append(copy);}
  else q.ghost.append(img(q.house,"house-art"));
  view.append(q.ghost);
 }
 paintHouseDrag();
});
view.addEventListener("pointerup",e=>finishHouseDrag(e,true));
view.addEventListener("pointercancel",e=>finishHouseDrag(e,false));
view.addEventListener("lostpointercapture",e=>finishHouseDrag(e,false));
view.addEventListener("click",e=>{if(blockHouseClick){e.stopImmediatePropagation();e.preventDefault();}},true);
function nudgeHouse(e,h){
 if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 const up=e.key==="ArrowUp",down=e.key==="ArrowDown";
 const nextX=h.x+(e.key==="ArrowLeft"?-25:e.key==="ArrowRight"?25:0),nextY=deck(h.floor).y+(up?-102:down?102:0);
 setDraftLocation(h,pickLanding(nextX,nextY,h,h.pet?h.el:homes.find(v=>v.dataset.lot===h.lot)));
}
function skinPicker(initial){
 const group=build({tag:"fieldset",cls:"skin-picker"});
 group.append(build({tag:"legend",text:"小站外觀"}));
 const tiles=build({tag:"div",cls:"skin-tiles"});
 const list=initial==="classic"?[stationSkins.at(-1),...stationSkins.slice(0,-1)]:stationSkins;
 for(const skin of list){
  const opt=build({tag:"label",cls:"skin-tile"});
  const radio=build({tag:"input",attrs:{type:"radio",name:"station-skin",value:skin.id}});
  radio.checked=initial===skin.id;
  const photo=img(skin,"skin-preview");
  opt.append(radio,photo,build({tag:"span",text:skin.name}));tiles.append(opt);
 }
 group.append(tiles);return group;
}
const chosenSkin=form=>resolveSkin(new FormData(form).get("station-skin"));
function changeSkin(home){
 const form=build({tag:"form",cls:"yard-form"});
 const error=build({tag:"p",cls:"yard-error",attrs:{role:"alert"}});
 form.append(skinPicker(resolveSkin(home.skin).id),build({tag:"small",text:"只換外觀，名稱、連結和位置不變。"}),error,build({tag:"button",cls:"launch",text:"儲存外觀",attrs:{type:"submit"}}));
 form.onsubmit=e=>{
  e.preventDefault();
  const next=chosenSkin(form),previous=own.get(home.id);
  if(!previous)return;
  own.set(home.id,{...previous,skin:next.id,art:next.art});
  if(!persistLayout()){own.set(home.id,previous);error.textContent="目前無法儲存，原本的外觀沒變。";return;}
  panel.close();renderHomes(home.lot);
 };
 show("換外觀","小站管理",[form]);
}
function editOwn(lot,existing){
 const form=build({tag:"form",cls:"yard-form"});
 const name=build({tag:"input",attrs:{id:"yard-name",required:"",maxlength:"20",placeholder:"例如：串串星球"}});
 const url=build({tag:"input",attrs:{id:"yard-url",type:"url",inputmode:"url",required:"",maxlength:"2048",placeholder:"https://"}});
 const category=build({tag:"select",attrs:{id:"yard-category"}});
 for(const g of guideGroups)category.append(build({tag:"option",text:g,attrs:{value:g}}));
 category.value=existing?.category??"其他";
 const desc=build({tag:"input",attrs:{id:"yard-desc",maxlength:"80",placeholder:"例如：記錄手作水晶作品"}});
 const icon=build({tag:"input",attrs:{id:"yard-icon",type:"url",inputmode:"url",maxlength:"2048",placeholder:"https://（選填）"}});
 if(existing){name.value=existing.name;url.value=existing.url;desc.value=existing.desc==="你自己加入的太空小站。"?"":existing.desc;icon.value=existing.icon??"";}
 const error=build({tag:"p",cls:"yard-error",attrs:{role:"alert"}});
 form.append(build({tag:"label",text:"小屋名稱",attrs:{for:name.id}}),name,build({tag:"label",text:"App 網址",attrs:{for:url.id}}),url,build({tag:"label",text:"指南分類",attrs:{for:category.id}}),category,build({tag:"label",text:"一句話介紹（選填）",attrs:{for:desc.id}}),desc,build({tag:"label",text:"App 圖示網址（選填）",attrs:{for:icon.id}}),icon,...(existing?[]:[skinPicker(suggestSkin(own).id)]),build({tag:"small",text:"只存在這個瀏覽器。不會更動原本的 App 資料。"}),error,build({tag:"button",cls:"launch",text:existing?"儲存小屋":"加入小屋",attrs:{type:"submit"}}));
 form.onsubmit=e=>{
  e.preventDefault();
  const v=appUrl(url.value),n=name.value.trim(),iconUrl=icon.value.trim()?appUrl(icon.value):"";
  if(!n||!v){error.textContent="請填屋名和有效的 http 或 https 網址。";return;}
  if(icon.value.trim()&&!iconUrl){error.textContent="請填有效的圖示網址，或留空使用小屋圖案。";return;}
  const id=existing?.id??"own-"+(globalThis.crypto?.randomUUID?.()??Date.now().toString(36));
  const old=positions,oldPlaces=places;positions={...positions,[lot]:id};
  if(!existing&&offers[lot])places={...places,[lot]:offers[lot]};
  const skin=existing?resolveSkin(existing.skin):chosenSkin(form);
  own.set(id,{id,name:n,url:v,skin:skin.id,art:skin.art,desc:desc.value.trim()||"你自己加入的太空小站。",category:category.value,icon:iconUrl,custom:true});
  if(!persistLayout()){if(existing)own.set(id,existing);else own.delete(id);positions=old;places=oldPlaces;error.textContent="目前無法儲存，原有配置沒變。";return;}
  panel.close();if(adding){adding=false;showEditMode();}else renderHomes();homes.find(el=>el.dataset.lot===lot)?.focus({preventScroll:true});
 };
 show(existing?"編輯小屋":"幫空屋加一個 App","小站管理",[form]);name.focus();
}
// A new built-in house must not land on a house or pet the user has moved.
let oldPositions;try{oldPositions=JSON.parse(stored||"null")?.positions}catch{}
if(!Object.hasOwn(oldPositions??{},"healthy-life")){
 const clinicLot=lots.find(l=>positions[l.id]==="healthy-life");
 if(clinicLot){
  const site=clinicSite(clinicLot,lots,positions,places,decks,ladders,petFootprints(),houseGap());
  if(site){places={...places,[clinicLot.id]:site};if(stored)persistLayout();}
 }
}
$("moveHomes").onclick=()=>beginEdit("move");
$("addHomes").onclick=()=>beginEdit("add");
$("cancelMove").onclick=()=>requestPlanetBack();
$("saveMove").onclick=()=>finishEdit(true);
renderHomes();
const roles=[
 {id:"blue",label:"霧藍太空旅人",src:"blue-astronaut.webp"},
 {id:"pink",label:"莓粉太空旅人",src:"pink-astronaut.webp"}
];
let roleId="blue",face=1;
try{const saved=localStorage.getItem("planet-traveler-v5");if(roles.some(r=>r.id===saved))roleId=saved;}catch{}
function portraitInto(el,role){el.src=""+role.src;}
const pilot=build({tag:"img",cls:"pilot",attrs:{alt:"",draggable:"false"}});marker.append(pilot);
const npcs=[["blue",213,"river"],["pink",571,"crown"]].map(([id,x,floor])=>{
 const el=build({tag:"img",cls:"village-npc",attrs:{alt:"",draggable:"false","data-person":id}});
 el.style.setProperty("--x",x);el.style.setProperty("--floor",100*deck(floor).y/height+"%");
 portraitInto(el,roles.find(r=>r.id===id));$("people").append(el);return {id,el};
});
function setRole(id){
 roleId=id;
 try{localStorage.setItem("planet-traveler-v5",id);}catch{}
 const role=roles.find(r=>r.id===id);$("role").setAttribute("aria-label","換旅人，目前："+role.label);
 marker.dataset.role=id;portraitInto(pilot,role);
 for(const n of npcs)n.el.hidden=n.id===id;
}
function roleMenu(){
 const list=build({tag:"div",cls:"role-grid"});
 for(const r of roles){
  const button=build({tag:"button",cls:"role-card",attrs:{type:"button","aria-pressed":String(roleId===r.id)}});
  const el=build({tag:"img",attrs:{alt:""}});portraitInto(el,r);button.append(el);
  button.append(build({tag:"span",text:r.label}));button.onclick=()=>{setRole(r.id);panel.close();};list.append(button);
 }
 show("選一位旅人","星海散步",[list]);
}
$("role").onclick=roleMenu;setRole(roleId);
const getNear=()=>climb?null:stops.find(s=>s.floor===floor&&Math.abs(s.x-x)<43);
const nearby=d=>ladders.filter(l=>(d<0?l.lo:l.hi)===floor&&Math.abs(l.x-x)<45).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
function go(tx,to=floor,extra=[]){if(panel.open||climb)return;nativeBrowsing=false;cam=mapScroll.scrollLeft;manualCam=null;held=0;paintControls();steps=[...(route(floor,x,to,tx)||[]),...extra];}
function changeLevel(d){
 if(climb||panel.open||draft||adding)return;
 const l=ladders.filter(l=>(d<0?l.lo:l.hi)===floor).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
 if(!l){note.textContent=d<0?"已經在最高一層":"已經在最下面一層";return;}
 go(l.x,floor,[{x:l.x,ladder:l.id,to:d<0?l.hi:l.lo}]);
}
// Keep navigation state only in memory; browser history carries a boolean marker.
const planetFrames=[];
let planetFormBaseline=null,planetRemovingGuard=false,handling=false,activeDepth=0;
const planetBackKey="starseaBack13",token=Math.random().toString(36).slice(2);
function formSnapshot(){
 const form=$("panelBody").querySelector("form");
 if(!form)return null;
 return JSON.stringify([...form.querySelectorAll("input,select,textarea")].map(el=>[el.value,el.type==="radio"||el.type==="checkbox"?el.checked:null]));
}
function panelFrame(){
 return {title:$("panelTitle").textContent,tag:$("panelTag").textContent,nodes:[...$("panelBody").childNodes],scroll:panel.scrollTop,focus:document.activeElement,baseline:planetFormBaseline};
}
function setPlanetPanel(title,tag,content){
 panel.classList.toggle("guide-panel",title==="星球指南");
 $("panelTitle").textContent=title;$("panelTag").textContent=tag;$("panelBody").replaceChildren(...content);
 $("close").setAttribute("aria-label",planetFrames.length?"返回上一層":"關閉");
 $("close").textContent=planetFrames.length?"‹":"×";
}
function show(title,tag,content){
 if(panel.open)planetFrames.push(panelFrame());
 else{planetFrames.length=0;focusBefore=document.activeElement;}
 steps=[];held=0;paintControls();
 setPlanetPanel(title,tag,content);
 planetFormBaseline=formSnapshot();
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 $("close").focus();
 syncPlanetBack();
}
function depth(){return (draft||adding?1:0)+(panel.open?1+planetFrames.length+($("panelBody").querySelector('[data-confirm="yes"]')?1:0):0);}
function historyDepth(){const s=history.state;return s?.[planetBackKey]===token&&Number.isSafeInteger(s.backDepth)?s.backDepth:0;}
function goDepth(delta){if(delta){planetRemovingGuard=true;history.go(delta);}}
function syncPlanetBack(){
 if(planetRemovingGuard||handling)return;
 const want=depth(),current=historyDepth();activeDepth=current;
 if(want<current){goDepth(want-current);return;}
 for(let level=current+1;level<=want;level++){history.pushState({...history.state,[planetBackKey]:token,backDepth:level},'');activeDepth=level;}
}
function requestPlanetBack(){
 if(panel.open){
  if(planetFormBaseline!==null&&formSnapshot()!==planetFormBaseline&&!confirm("尚未儲存的修改將會放棄，確定返回？"))return;
  const pending=$("panelBody").querySelector('[data-confirm="yes"]');
  if(pending){
   pending.dataset.confirm="";pending.textContent="騰空小屋";
   const tip=$("panelBody").querySelector(".yard-error");if(tip)tip.textContent="";
   return;
  }
  const previous=planetFrames.pop();
  if(previous){
   setPlanetPanel(previous.title,previous.tag,previous.nodes);
   planetFormBaseline=previous.baseline;
   panel.scrollTop=previous.scroll;
   if(previous.focus?.isConnected)previous.focus.focus({preventScroll:true});else $("close").focus();
  }else panel.close();
  return;
 }
 if(draft){
  const changed=JSON.stringify(draft)!==JSON.stringify(places)||JSON.stringify(draftPets)!==JSON.stringify(pets);
  if(changed&&!confirm("小屋或動物的位置還沒儲存，確定放棄這次搬動？"))return;
  if(drag){
   const q=drag;
   finishHouseDrag({pointerId:q.id},false);
   if(q.el.hasPointerCapture?.(q.id))q.el.releasePointerCapture(q.id);
  }
  finishEdit();return;
 }
 if(adding)finishEdit();
}
window.addEventListener('popstate',()=>{
 const landed=historyDepth(),prior=activeDepth;activeDepth=landed;
 if(planetRemovingGuard){planetRemovingGuard=false;syncPlanetBack();return;}
 if(landed>=prior){syncPlanetBack();return;}
 handling=true;try{requestPlanetBack();}finally{handling=false;}
 const want=depth();if(want>landed&&want<=prior){goDepth(want-landed);return;}
 syncPlanetBack();
 });
window.addEventListener("pageshow",syncPlanetBack);
function enterHouse(){openHouse(getNear());}
function openHouse(s){
 if(!s||panel.open)return;
 visited.add(s.id);$("visited").textContent=visited.size+" / "+stops.length+" 間";
 const content=[img(s,"room-img"),build({tag:"p",cls:"panel-intro",text:s.desc}),link(s,"launch","開啟 "+s.name)];
 if(s.custom){
  const edit=build({tag:"button",cls:"quick yard-edit",text:"編輯小屋",attrs:{type:"button"}});
  edit.onclick=()=>editOwn(s.lot,s);
  const appearance=build({tag:"button",cls:"quick yard-edit",text:"換外觀",attrs:{type:"button"}});
  appearance.onclick=()=>changeSkin(s);
  const remove=build({tag:"button",cls:"quick yard-edit",text:"騰空小屋",attrs:{type:"button"}});
  const tip=build({tag:"p",cls:"yard-error",attrs:{role:"status"}});
  remove.onclick=()=>{
   if(remove.dataset.confirm!=="yes"){remove.dataset.confirm="yes";remove.textContent="確認騰空";tip.textContent="只移除這個入口，不會刪除 App 裡的資料。";syncPlanetBack();return;}
   const old=positions;positions={...positions,[s.lot]:null};own.delete(s.id);
   if(!persistLayout()){positions=old;own.set(s.id,s);tip.textContent="目前無法儲存，原有配置沒變。";return;}
   visited.delete(s.id);renderHomes(s.lot);panel.close();
  };
  content.push(appearance,edit,remove,tip);
 }
 show(s.name,"走進小屋",content);
}
function shortcuts(){
 const box=build({tag:"div",cls:"guide-list"});
 const sorted=[...stops].sort((a,b)=>(guideOrder.includes(a.id)?guideOrder.indexOf(a.id):100)-(guideOrder.includes(b.id)?guideOrder.indexOf(b.id):100));
 for(const group of guideGroups){
  const items=sorted.filter(s=>(guideGroups.includes(s.category)?s.category:"其他")===group);
  if(!items.length)continue;
  const section=build({tag:"section",cls:"guide-group"});
  section.dataset.category=group;
  section.append(build({tag:"h3",text:group,cls:"guide-category"}));
  for(const s of items){
   const a=link(s,"app-link guide-link","");
   const icon=build({tag:"img",cls:"guide-icon",attrs:{src:s.icon||s.art,alt:"",draggable:"false",referrerpolicy:"no-referrer"}});
   icon.onerror=()=>{icon.onerror=null;icon.src=s.art;};
   const copy=build({tag:"span",cls:"guide-copy"});
   copy.append(build({tag:"strong",text:s.name}),build({tag:"small",text:s.desc}));
   a.append(icon,copy,build({tag:"span",cls:"guide-arrow",text:"›",attrs:{"aria-hidden":"true"}}));
   section.append(a);
  }
  box.append(section);
 }
 show("星球指南","我的生活星球",[box]);
}
$("close").onclick=()=>{requestPlanetBack();syncPlanetBack();};
panel.addEventListener("cancel",e=>{e.preventDefault();requestPlanetBack();syncPlanetBack();});
panel.addEventListener("click",e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){requestPlanetBack();syncPlanetBack();}}});
panel.addEventListener("close",()=>{if(panel.open)return;planetFrames.length=0;planetFormBaseline=null;focusBefore?.focus({preventScroll:true});syncPlanetBack();});
$("quick").onclick=shortcuts;enter.onclick=enterHouse;
const joy=$("joystick"),stick=$("stick");
let pointer=null,stickZone="",stickV=0,lockedDir=0;
function paintControls(){$("left").classList.toggle("pressed",held<0);$("right").classList.toggle("pressed",held>0);}
function move(d){if(panel.open||climb)return;nativeBrowsing=false;cam=mapScroll.scrollLeft;manualCam=null;steps=[];held=d;paintControls();}
function releaseStick(){
 pointer=null;stickZone="";stickV=0;lockedDir=0;held=0;stick.style.setProperty("--jx","0px");stick.style.setProperty("--jy","0px");joy.classList.remove("dragging");paintControls();
}
function steer(dx,dy){
 const magnitude=Math.hypot(dx,dy),norm=magnitude>25?25/magnitude:1;
 stick.style.setProperty("--jx",dx*norm+"px");stick.style.setProperty("--jy",dy*norm+"px");
 const z=magnitude<10?"":Math.abs(dx)>=Math.abs(dy)?"h":dy<0?"up":"down";
 if(z==="h"){
   const next=Math.sign(dx)*clamp(Math.abs(dx)/24,.45,1);
   if(stickZone!=="h"&&!climb)x=bound(x+Math.sign(dx)*10,floor);
   stickV=next;move(next);
 }else{
   held=0;stickV=0;paintControls();
   if(z&&z!==stickZone)changeLevel(z==="up"?-1:1);
 }
 stickZone=z;
}
function steerPointer(e){const rect=joy.getBoundingClientRect();steer(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2);}
joy.addEventListener("pointerdown",e=>{
 if(e.button!==0||pointer!==null||panel.open)return;
 e.preventDefault();pointer=e.pointerId;joy.setPointerCapture(pointer);joy.classList.add("dragging");
 const start=e.target.closest(".dir")?.id;
 if(start==="left"||start==="right"){lockedDir=start==="left"?-1:1;stick.style.setProperty("--jx",lockedDir*19+"px");move(lockedDir);return;}
 if(start==="up"||start==="down"){lockedDir=2;changeLevel(start==="up"?-1:1);return;}
 steerPointer(e);
});
joy.addEventListener("pointermove",e=>{if(e.pointerId===pointer&&!lockedDir)steerPointer(e);});
for(const type of ["pointerup","pointercancel","lostpointercapture"])joy.addEventListener(type,e=>{if(e.pointerId===pointer)releaseStick();});
for(const [id,d] of [["left",-1],["right",1]])$(id).onclick=e=>{if(e.detail===0)go(x+d*75);};
$("up").onclick=e=>{if(e.detail===0)changeLevel(-1);};
$("down").onclick=e=>{if(e.detail===0)changeLevel(1);};
const dirs=new Map([["ArrowLeft",-1],["a",-1],["ArrowRight",1],["d",1]]);
window.addEventListener("keydown",e=>{
 if(panel.open||draft||adding||e.altKey||e.ctrlKey||e.metaKey)return;
 if(["ArrowUp","ArrowDown","w","s"].includes(e.key)){e.preventDefault();if(!e.repeat)changeLevel(["ArrowUp","w"].includes(e.key)?-1:1);return;}
 const d=dirs.get(e.key);if(d){e.preventDefault();move(d);}
 if(e.key==="Enter"&&e.target===document.body&&getNear()){e.preventDefault();enterHouse();}
});
window.addEventListener("keyup",e=>{if(dirs.get(e.key)===held){held=0;paintControls();}});
window.addEventListener("blur",releaseStick);
// Browse the map independently of the traveler. A short tap stays a tap,
 // including taps on houses; once a horizontal drag starts it cannot open a house.
let swipe=null,dropClick=false;
const cameraMax=()=>Math.max(0,length*unit-viewW);
function beginNativeBrowse(){
 if(nativeBrowsing)return;
 nativeBrowsing=true;manualCam=cam=mapScroll.scrollLeft;
 steps=[];held=0;paintControls();
}
mapScroll.addEventListener("scroll",()=>{
 if(!nativeBrowsing)return;
 cam=manualCam=mapScroll.scrollLeft;
 shiftSky(cam,cameraMax(),reduced.matches);
 setDistrict();
},{passive:true});
view.addEventListener("pointerdown",e=>{
 if(!e.isPrimary||e.button!==0||panel.open||drag||(draft&&e.target.closest(".home,.animal"))||!e.target.closest("#mapScroll"))return;
 dropClick=false;
 if(e.pointerType!=="mouse"){beginNativeBrowse();return;}
 swipe={id:e.pointerId,sx:e.clientX,sy:e.clientY,base:mapScroll.scrollLeft,drag:false};
});
view.addEventListener("pointermove",e=>{
 if(!swipe||swipe.id!==e.pointerId)return;
 const dx=e.clientX-swipe.sx,dy=e.clientY-swipe.sy;
 if(!swipe.drag){
  if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(dy)*.84)return;
  swipe.drag=true;nativeBrowsing=false;
  try{view.setPointerCapture(e.pointerId);}catch{}
  view.classList.add("panning");
  steps=[];held=0;paintControls();
 }
 if(e.cancelable)e.preventDefault();
 manualCam=clamp(swipe.base-dx,0,cameraMax());
});
function endSwipe(e){
 if(!swipe||swipe.id!==e.pointerId)return;
 dropClick=swipe.drag;
 swipe=null;view.classList.remove("panning");
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])view.addEventListener(type,endSwipe);
view.addEventListener("click",e=>{
 if(dropClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();dropClick=false;}
},true);
mapScroll.addEventListener("wheel",e=>{
 if(panel.open||drag||(!e.deltaX&&!(e.shiftKey&&e.deltaY)))return;
 // Trackpads / horizontal mice already drive the scroll layer.
 beginNativeBrowse();
},{passive:true});
view.addEventListener("click",e=>{
 if(e.target.closest("button")||climb||draft||adding)return;
 const rect=view.getBoundingClientRect(),tx=(cam+e.clientX-rect.left-margin)/unit,ty=(e.clientY-rect.top)*height/rect.height;
 const d=decks.find(d=>tx>=d.a&&tx<=d.b&&Math.abs(d.y-ty)<31);
 if(d){go(tx,d.id);return;}
 const side=e.clientX-rect.left;if(side<rect.width*.28)go(x-96);else if(side>rect.width*.72)go(x+96);
});
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function resize(){
 viewW=view.clientWidth;viewH=view.clientHeight;
 unit=clamp(viewW/614,.43,1.17);
 margin=Math.max(0,(viewW-length*unit)/2);
 document.documentElement.style.setProperty("--unit",unit+"px");
 document.documentElement.style.setProperty("--scene-left",margin+"px");
 if(manualCam!==null)manualCam=nativeBrowsing?mapScroll.scrollLeft:clamp(manualCam,0,cameraMax());
}
new ResizeObserver(resize).observe(view);resize();
let statusKey="",skyCam=-1,skyWidth=-1,markerPose="";
function setDistrict(){
 const seenX=(cam+viewW*.5)/unit;
 const section=seenX<570?"月光碼頭":seenX<850?"淡紫環星":seenX<1110?"暖橘星灣":seenX<1390?"青玉星橋":"玫瑰星港";
 if($("district").textContent!==section)$("district").textContent=section;
}
function tick(now){
 const dt=Math.min((now-(last||now))/1000,.075);last=now;const oldX=x;
 if(climb&&!panel.open){
  const dest=deck(climb).y,dy=dest-y;
  if(Math.abs(dy)<=255*dt){y=dest;floor=climb;climb=null;if(pointer!==null&&stickZone==="h")move(stickV);}else y+=Math.sign(dy)*255*dt;
 }else if(held&&!panel.open){x=bound(x+held*341*dt,floor);}
 else if(steps.length&&!panel.open){
  const next=steps[0],delta=next.x-x,speed=390*dt;
  if(Math.abs(delta)<=speed){
   x=next.x;steps.shift();
   if(next.ladder){climb=next.to;face=1;}
  }else x+=Math.sign(delta)*speed;
 }
 const dx=x-oldX;
 if(Math.abs(dx)>.008)face=Math.sign(dx);
 if(drag?.didMove&&manualCam!==null){
  const v=viewW,room=Math.min(44,v*.14),p=drag.px, dir=p<room?-1:p>v-room?1:0;
  if(dir)manualCam=clamp(manualCam+dir*310*dt,0,cameraMax());
 }
 if(nativeBrowsing&&!climb&&!held&&!steps.length&&!drag){requestAnimationFrame(tick);return;}
 const desired=clamp(x*unit-viewW*.43,0,cameraMax());
 cam=manualCam??(reduced.matches?desired:cam+(desired-cam)*Math.min(1,dt*11));
 if(cam!==skyCam||viewW!==skyWidth){
  if(!nativeBrowsing&&Math.abs(mapScroll.scrollLeft-cam)>.55)mapScroll.scrollLeft=cam;
  shiftSky(cam,cameraMax(),reduced.matches);skyCam=cam;skyWidth=viewW;
 }
 if(drag?.didMove)paintHouseDrag();
 // While dragging the map, only the already-painted layers need to move.
 if(swipe?.drag&&!climb&&!held&&!steps.length&&!drag){
  setDistrict();requestAnimationFrame(tick);return;
 }
 const pose=`translate3d(${x*unit-10}px,${y*viewH/height-23}px,0)`;
 if(pose!==markerPose){marker.style.transform=pose;markerPose=pose;}
 marker.classList.toggle("climbing",!!climb);
 const walking=Math.abs(dx)>.008;
 marker.classList.toggle("walking",walking);
 pilot.style.setProperty("--face",face);
 const dot=$("mapDot");dot.setAttribute("cx",4+92*x/length);dot.setAttribute("cy",25-(deck("river").y-y)*18/(deck("river").y-deck("crown").y));
 setDistrict();
 const near=getNear(),up=!climb&&nearby(-1),down=!climb&&nearby(1);
 $("up").classList.toggle("ready",!!up);$("down").classList.toggle("ready",!!down);
 const nextStatus=manualCam!==null?"左右滑地圖，點小屋直接進入":climb?"正在換樓層":steps.some(s=>s.ladder)?"正在走向樓梯":near?near.name+" 到了，按「進屋」":up||down?"滑地圖看小屋，或用搖桿爬梯":"左右滑地圖，點小屋直接進入";
 if(nextStatus!==statusKey){statusKey=nextStatus;note.textContent=nextStatus;}
 if(lastNear!==(near??null)||enter.disabled===!!near){lastNear=near??null;enter.disabled=!near;enter.setAttribute("aria-label",near?"進入"+near.name:"走到屋前才能進屋");homes.forEach(el=>el.classList.toggle("near",el.dataset.lot===near?.lot));}
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// Register the current starsea shell, rather than the legacy planet app shell.
if("serviceWorker" in navigator&&location.protocol!=="file:"){navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("星海離線快取尚未就緒",e));}
