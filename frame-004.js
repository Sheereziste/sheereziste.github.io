// Frame 004 — The Obstructed Spring. Photographic spring environment with live water optics.
// Photograph: Richard Justis / Cache Valley Visitor's Bureau, NARA 7720247 (public domain).
// World coordinates: 1600 × 1000; rendering and fixed-step simulation are separate.
(() => {
"use strict";
const W=1600,H=1000, STEP=1/60;
const poem=[["O life, you spared no stone against my clarity,","روزگار سنگ تمام گذاشتی بر زلالی ام"],["Like a spring blocked by stone, I shed my tears.","چو چشمه اشک می ریزم در انسداد سنگ"]];
const invitation=[["Touch and hold the spring, then release.","چشمه را لمس کن و نگه دار، سپس رهایش کن."],["Keep holding…","همچنان نگه دار…"],["Keep holding…","همچنان نگه دار…"],["Now release.","حالا رهایش کن."],["Watch the water.","آب را تماشا کن."],["",""]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function hash(x,y){let v=Math.imul(x,374761393)+Math.imul(y,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295}
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
function fb(x,y){return .54*noise(x,y)+.26*noise(x*2.08,y*2.08)+.13*noise(x*4.2,y*4.2)+.07*noise(x*9,y*9)}
// Pure model: source supply declines with backpressure; all seepage moves
// from reservoir to fracture volume, then to droplets and the receiving pool.
function createModel(seed=404){
 const random=rng(seed);
 return {random,t:0,reservoir:.37,fracture:[.018,.006,.012],threshold:[.036,.05,.043],drops:[],ripples:[],pool:0,source:0,phase:0,trace:0,attempt:0,quiet:0,seen:0,phaseTime:0,revealed:0,pressure:0,camera:0,events:[]};
}
const outlets=[{x:1015,y:566},{x:1081,y:590},{x:1131,y:605}];
function mark(s,type,extra={}){s.events.push({type,time:s.t,...extra})}
function advance(s,phase){s.phase=phase;s.phaseTime=0}
function update(s,dt,gesture){
 s.t+=dt;s.phaseTime+=dt;
 s.pressure=mix(s.pressure,(gesture==="stone"||gesture==="water")&&s.phase<4?.13:0,1-Math.exp(-dt*2));
 const supply=.032*Math.max(0,1-s.reservoir);
 const seep=Math.min(s.reservoir/dt,.037*s.reservoir*(1+s.pressure));
 s.reservoir+=(supply-seep)*dt;s.source+=supply*dt;
 for(let i=0;i<3;i++){
  s.fracture[i]+=seep*dt*[.48,.29,.23][i];
  if(s.fracture[i]>=s.threshold[i]){
   const volume=s.threshold[i];s.fracture[i]-=volume;s.threshold[i]=.027+s.random()*.025;
   s.drops.push({i,volume,x:outlets[i].x,y:outlets[i].y+11,v:0,drift:(s.random()-.5)*8,age:0});
   mark(s,"droplet-release",{outlet:i,volume});
  }
 }
 for(let i=s.drops.length-1;i>=0;i--){
  const d=s.drops[i];d.age+=dt;d.v+=390*dt;d.y+=d.v*dt;d.x+=d.drift*dt;
  if(d.y>=754+(d.i*10)){
   s.pool+=d.volume;s.ripples.push({x:d.x,y:754+d.i*10,age:0,volume:d.volume});
   s.drops.splice(i,1);mark(s,"droplet-impact",{outlet:d.i,volume:d.volume});
   if(s.phase===4&&gesture!=="stone"&&gesture!=="water")s.seen++;
  }
 }
 for(const r of s.ripples)r.age+=dt;s.ripples=s.ripples.filter(r=>r.age<3.6);
 // Meaningful input, followed by observation; no direct control of drops.
 if(s.phase===0&&gesture==="water"){mark(s,"first-water-interaction");advance(s,1)}
 if(s.phase===1){
  if(gesture==="water")s.trace+=dt;
  if(s.trace>=.75){advance(s,2);s.revealed=1;mark(s,"obstruction-discovered");mark(s,"first-verse")}
 }
 if(s.phase===2&&gesture==="stone"){
  if(s.attempt===0)mark(s,"stone-interaction");
  s.attempt+=dt;if(s.attempt>=.85){advance(s,3);mark(s,"fracture-discovered")}
 }
 if(s.phase===3&&gesture!=="stone"&&s.phaseTime>=.25){advance(s,4);mark(s,"observation-start")}
 if(s.phase===4){
  s.quiet+=dt;
  if(s.quiet>=2.7){s.revealed=2;advance(s,5);mark(s,"final-verse");mark(s,"poem-complete")}
 }
 const target=[0,.06+.06*ease(s.trace/.75),.13,.16,.18,.18][s.phase];
 s.camera=mix(s.camera,target,1-Math.exp(-dt*.47));
}
// A continuous camera, constrained by a meaningful field of view. In
// ultrawide windows, a live peripheral extension is preferable to losing the
// droplets or their receiving pool. Camera motion never affects the model.
function springCamera(w,h,p,t,reduced=false){
 const u=reduced?0:clamp(p,0,1),aspect=w/h;
 const initial=aspect<.9?954:800,focusX=mix(initial,1060,ease(u))+(reduced?0:(Math.sin(t*.19)*4+7*(noise(t*.24,11)-.5))*u);
 const focusY=mix(503,646,ease(u))+(reduced?0:Math.sin(t*.27+.8)*3*u);
 const cover=Math.max(w/W,h/H),nominal=cover*(1+u*(aspect<.9?.48:.76));
 const maxScale=Math.min(w/mix(610,292,u),h/mix(585,310,u));
 const scale=Math.max(cover,Math.min(nominal,maxScale)),sw=W*scale,sh=H*scale;
 const x=sw>=w?clamp(w/2-focusX*scale,w-sw,0):(w-sw)/2;
 const center=clamp(focusY,786-h/(2*scale),554+h/(2*scale));
 const y=clamp(h/2-center*scale,h-sh,0);
 return {scale,x,y};
}
const canvas=document.getElementById("ink"),surface=document.getElementById("living-poem"),ctx=canvas.getContext("2d",{alpha:false});
const verses=[document.getElementById("verse-one"),document.getElementById("verse-two")],hint=document.getElementById("journey-hint");
const poemPanel=document.getElementById("emerging-poem"),poemLines=document.getElementById("poem-lines");
const soundButton=document.getElementById("living-sound"),accessButton=document.getElementById("journey-access"),scene=surface.querySelector(".scene");
let keyboardGesture=false,previewPending=true,hoverPoint=null,frameTime=0,pressedAt=0,lastTouch=-1,gestureRipples=[];
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
let s=createModel(),lang="en",raf=0,last=0,acc=0,active=false,gesture="none",pointer=null,blocked=false,view={scale:1,x:0,y:0},shown=0,shownPhase=-1;
function dispatch(type,detail={}){document.dispatchEvent(new CustomEvent("sheerziste:frame-004:"+type,{detail:{frame:4,...detail}}))}
function updateReadingOverflow(){
 const overflow=s.revealed>0&&poemPanel.scrollHeight>poemPanel.clientHeight+1;
 poemPanel.dataset.overflow=String(overflow);
 if(overflow)poemPanel.tabIndex=0;else poemPanel.removeAttribute("tabindex");
}
function syncText(){
 poemLines.setAttribute("lang",lang);
 poemLines.setAttribute("dir",lang==="fa"?"rtl":"ltr");
 poemPanel.dataset.progress=String(s.revealed);
 surface.classList.toggle("poem-complete",s.revealed===2);
 for(let i=0;i<2;i++){
  const el=verses[i],text=poem[i][lang==="fa"?1:0];
  if(el.textContent!==text)el.textContent=text;
  if(i<s.revealed){if(el.hidden){el.hidden=false;el.classList.add("verse-arrives")}}
  else{el.hidden=true;el.classList.remove("verse-arrives")}
 }
 hint.textContent=invitation[s.phase][lang==="fa"?1:0];
 surface.dataset.journeyPhase=String(s.phase);
 soundButton.setAttribute("aria-label",lang==="fa"?"صدای چشمه":"Spring sound");
 soundButton.title=lang==="fa"?"صدای چشمه":"Spring sound";
 shown=s.revealed;shownPhase=s.phase;
 updateReadingOverflow();
}
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
function createSpringOptics2D(W,H,outlets){
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  function rnd(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  const rand=rnd(404197), table=new Float32Array(512*512);for(let i=0;i<table.length;i++)table[i]=rand();
  function n(x,y){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),k=(i&511),l=(j&511);return mix(mix(table[l*512+k],table[l*512+((k+1)&511)],u),mix(table[((l+1)&511)*512+k],table[((l+1)&511)*512+((k+1)&511)],u),v)}
  function f(x,y){return .51*n(x,y)+.26*n(x*2.08+32,y*2.08+19)+.15*n(x*4.3+7,y*4.3+11)+.08*n(x*8.7,y*8.7)}
  const floor=make(W,H),fc=floor.getContext('2d'),rock=make(680,510),rc=rock.getContext('2d'),bank=make(W,H),bc=bank.getContext('2d');
  const ox=675,oy=205;
  // Orthographic macro relief in world pixels. Faults remove rock before
  // normals, horizon occlusion and wetness are evaluated. The same geometry
  // feeds the depth mesh and the independent Canvas plate.
  const rw=rock.width,rh=rock.height,len=rw*rh;
  const heights=new Float32Array(len),edges=new Float32Array(len),veins=new Float32Array(len);
  const local=new Float32Array(len),seepage=new Float32Array(len);
  const cracks=[[[955,350],[972,417],[959,454],[994,502],[1004,543],[1015,566]],
    [[1100,316],[1087,384],[1109,424],[1086,477],[1096,529],[1081,590]],
    [[1197,403],[1153,446],[1165,488],[1136,535],[1131,605]],
    [[833,298],[888,337],[913,374],[965,398],[986,417]],
    [[971,360],[1035,389],[1091,424],[1114,439],[1139,468],[1162,479]],
    [[1089,471],[1054,513],[1042,560],[1025,589],[1032,640]]];
  const distance=(x,y,a,b)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));
    const u=x-a[0]-t*dx,v=y-a[1]-t*dy;
    return Math.sqrt(u*u+v*v);
  };
  for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
    const i=y*rw+x,X=x+ox,Y=y+oy;
    const block=f(X*.0102,Y*.0125)-.5,fracture=f(X*.049,Y*.053)-.5;
    const grit=n(X*.37,Y*.45)-.5,offset=block*64+fracture*18+grit*1.7;
    const a=X-1014,b=Y-456;
    const e=edges[i]=Math.min(295-Math.abs(a+.104*b),212-Math.abs(b-.091*a),
      287-.46*a+.96*b,271+.76*a+.615*b,287-.86*a-.68*b,287+.47*a-.994*b,
      259+.64*b-.61*a,269+.47*a+.87*b)+offset+11*Math.sin(X*.022+Y*.018);
    if(e< -3)continue;
    const px=X+fracture*10+grit*2.7,py=Y+7*(n(X*.073,Y*.057)-.5);
    let distanceToCrack=120;
    for(const c of cracks)for(let k=1;k<c.length;k++){
      if(py>c[k][1]+distanceToCrack||py<c[k-1][1]-distanceToCrack)continue;
      distanceToCrack=Math.min(distanceToCrack,distance(px,py,c[k-1],c[k]));
    }
    const aperture=1.1+2.39*n(X/27,Y/24);
    const q=distanceToCrack/aperture;
    seepage[i]=q;
    const strata=Y+X*.42+8*block+9*fracture+.75*grit;
    const fault=Math.abs(n(X*.014,strata*.037)-.47);
    const bed=n(X*.006,strata*.091);
    const seam=Math.abs(strata-902+19*Math.sin(X*.022)+.18*(X-1000));
    const quartz=Math.max(1-smooth(.2,5.9,seam),.64*(1-smooth(.08,1.18,Math.abs(seam-14+fracture*22))));
    const pits=smooth(.79,.98,grit+.5);
    const slope=Math.min(123+a*.24+b*.044,127-a*.26+b*.067,102-b*.33,126+.42*b);
    const cut=15*Math.exp(-q*.85)+5*(1-smooth(.17,1.2,q));
    const z=slope+block*39+fracture*13+2.42*bed+.84*grit+quartz*1.71
      -cut-4.9*Math.exp(-fault*62)-pits*1.56;
    heights[i]=Math.max(0,z)*smooth(-4,30,e);
    local[i]=bed*.4+fracture*.8+block*.7;
    veins[i]=quartz;
  }
  const ri=rc.createImageData(rw,rh),rp=ri.data;
  const hydration=new Uint8Array(len);
  for(let y=1;y<rh-1;y++)for(let x=1;x<rw-1;x++){
    const i=y*rw+x,e=edges[i];if(e< -1.14)continue;
    const X=x+ox,Y=y+oy,z=heights[i];
    const dx=(heights[i+1]-heights[i-1])*.395,dy=(heights[i+rw]-heights[i-rw])*.395;
    const norm=1/Math.sqrt(1+dx*dx+dy*dy),light=clamp((.56*dx+.64*dy+.69)*norm);
    const fine=n(X*.61,Y*.55),mineral=f((X-Y*.56)/14,Y/18);
    const wet=clamp(.24+Math.exp(-seepage[i]*.139)*.73+smooth(525,658,Y)*.61+.28*(mineral-.6));
    hydration[i]=wet*255;
    const moss=smooth(.46,.79,f(X/56+27,Y/43)+fine*.18)*smooth(534,285,Y);
    const lichen=smooth(.69,.85,n(X*.061+18,Y*.057)*.47+mineral*.52+fine*.22);
    let occlusion=0;
    for(const h of [2,6,16]){
      if(x<h||y<h||x+h>=rw||y+h>=rh)continue;
      const over=(heights[i-h]+heights[i+h]+heights[i-rw*h]+heights[i+rw*h])*.25-z;
      occlusion+=clamp(over/h)*.22;
    }
    const pore=smooth(.76,.91,fine);
    const ao=(1-occlusion)*(1-pore*.38)*(.53+.47*smooth(.28,1.46,seepage[i]));
    const shine=wet*41*Math.pow(clamp((.33*dx+.37*dy+.867)*norm),18+wet*17);
    const quartz=veins[i]*(51+mineral*52)+smooth(.69,.85,mineral)*42;
    const raw=79+quartz+mineral*58+local[i]*33+(fine-.5)*34;
    const illumination=(.41+light*.87)*ao*(1-wet*.31);
    const tone=raw*illumination+shine;
    rp[i*4]=mix(tone*(1.027+.072*local[i]),(48+fine*59)*illumination,moss)+lichen*28;
    rp[i*4+1]=mix(tone,(74+fine*62)*illumination,moss)+lichen*33;
    rp[i*4+2]=mix(tone*(.966-.092*local[i]),(21+fine*44)*illumination,moss)+lichen*18;
    rp[i*4+3]=255*smooth(-1.14,1.38,e);
  }
  rc.putImageData(ri,0,0);
  // Damp mineral lips at the fracture ends, with local relief and recesses.
  for(const o of outlets){const x=o.x-ox,y=o.y-oy;let g=rc.createRadialGradient(x-3,y-3,1,x,y,19);g.addColorStop(0,'rgba(9,24,22,.86)');g.addColorStop(.5,'rgba(11,38,32,.35)');g.addColorStop(1,'rgba(11,38,32,0)');rc.fillStyle=g;rc.fillRect(x-19,y-19,38,38);rc.beginPath();rc.ellipse(x,y-2,7,3,-.25,0,Math.PI*2);rc.fillStyle='#192e29';rc.fill();rc.beginPath();rc.moveTo(x-7,y+1);rc.quadraticCurveTo(x,y+5,x+7,y+1);rc.strokeStyle='rgba(194,218,191,.48)';rc.lineWidth=1.1;rc.stroke()}
  // A continuous riverbed: perspective-sized, irregular tessellated pebbles,
  // contact shadows, stone-specific colour, and a fine mineral aggregate.
  const fi=fc.createImageData(W,H),fp=fi.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,v=f(x/39,y/29),k=n(x*.42,y*.42);fp[i]=36+v*49+k*13;fp[i+1]=50+v*52+k*13;fp[i+2]=43+v*43+k*12;fp[i+3]=255}fc.putImageData(fi,0,0);
  const bed=mineralBed(40214,51,98),atlas=bed.stones;
  const r=rnd(1927);
  for(let i=0;i<6700;i++){
    const x=-20+r()*(W+40),y=338+r()*695;
    const size=(9+30*r()**2)*(1+Math.max(0,y-330)/610)*(.71+.53*n(x/171,y/107));
    fc.save();fc.translate(x,y);fc.rotate((r()-.5)*1.3);
    bed.put(fc,0,0,size,size*(.43+.4*r()),Math.floor(r()*atlas.length));fc.restore();
  }
  // Distant bank has a separate visual depth, organic strata and moss.
  const bi=bc.createImageData(W,H),bp=bi.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,v=f(x/94,y/73),m=smooth(.42,.73,f(x/37+30,y/26)),g=n(x*.24,y*.27),rel=f((x+y*.6)/28,y/13),haze=Math.exp(-y/170);const z=23+v*63+rel*31+g*11;bp[i]=z*(1-m*.3)+haze*23;bp[i+1]=z*(1+m*.14)+haze*25;bp[i+2]=z*(.84-m*.22)+haze*19;bp[i+3]=255}bc.putImageData(bi,0,0);
  // Overlapping textured rock sprites and foliage, softened by distance.
  const br=rnd(614);for(let i=0;i<165;i++){const x=br()*W,y=35+br()*380,sz=13+br()*86,hh=sz*(.45+br()*.28);bc.save();bc.translate(x,y);bc.rotate((br()-.5)*.9);bc.globalAlpha=.34+br()*.42;bc.filter='blur('+Math.max(.4,2.4-y*.004)+'px)';bc.drawImage(atlas[Math.floor(br()*atlas.length)],-sz,-hh,2*sz,2*hh);bc.restore()}
  for(let i=0;i<1500;i++){const x=br()*W,y=br()*420;if(f(x/65,y/47)<.49)continue;const sz=1+br()*3.5;bc.fillStyle=br()>.5?'rgba(130,152,77,.18)':'rgba(24,56,30,.27)';bc.beginPath();bc.ellipse(x,y,sz,sz*.6,br()*3,0,Math.PI*2);bc.fill()}
  const shore=x=>400+.177*x+20*Math.sin(x*.004)-19*f(x*.008,3.4);
  function waterPath(ctx){ctx.beginPath();ctx.moveTo(0,shore(0));for(let x=12;x<=W;x+=12)ctx.lineTo(x,shore(x));ctx.lineTo(W,shore(W));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath()}
  // Growth follows the damp boundary. Cache the entire bank, including fronds
  // with paired leaflets, broken edges of moss and overhanging roots.
  const fern=rnd(179);
  const canopy=bc.createLinearGradient(0,0,0,630);
  canopy.addColorStop(0,"#071d1bc9");canopy.addColorStop(.7,"#0a1e1685");canopy.addColorStop(1,"#122620bf");
  bc.fillStyle=canopy;bc.fillRect(0,0,W,H);
  for(let i=0;i<4700;i++){
    const x=fern()*W,y=shore(x)-fern()**1.25*550;
    const r=2+fern()*16;
    bc.fillStyle=f(x/90,y/58)>.48?"#95ae4528":"#0b211f40";
    bc.beginPath();bc.ellipse(x,y,r,r*.44,fern()*3,0,Math.PI*2);bc.fill();
  }
  for(let i=0;i<77;i++){
    const x=fern()*W,y=shore(x)-4-fern()**1.8*420;
    const size=45+fern()*136;
    for(let k=0;k<6;k++){
      const extent=(fern()-.5)*size*2,rise=size*(.35+fern()*.88);
      const point=t=>[x+extent*t,y-rise*t*(1.55-t)];
      bc.strokeStyle="#70844e80";bc.lineWidth=1.2;bc.beginPath();bc.moveTo(x,y);
      bc.quadraticCurveTo(x+extent*.5,y-rise*.775,...point(1));bc.stroke();
      for(let j=2;j<19;j++){
        const t=j/19,[u,v]=point(t),l=rise*.103*Math.sin(t*3)**.64;
        for(const side of [-1,1]){
          const a=Math.atan2(rise*(2*t-1.55),extent)+side*(.8+fern()*.45);
          bc.save();bc.translate(u,v);bc.rotate(a);
          bc.fillStyle=["#3c5635","#233a29","#617438","#55682d","#7c893f"][Math.floor(fern()*5)];
          bc.beginPath();bc.moveTo(0,0);bc.quadraticCurveTo(l*.48,-l*.28,l,0);bc.quadraticCurveTo(l*.44,l*.32,0,0);bc.fill();
          bc.restore();
        }
      }
    }
  }
  // Shade the irregular foot of the boulder and soften its meeting with the pool.
  rc.save();rc.globalCompositeOperation="source-atop";
  const damp=rc.createLinearGradient(0,282,0,465);
  damp.addColorStop(0,"#09201b00");damp.addColorStop(.77,"#061f1b6b");damp.addColorStop(1,"#041815e0");
  rc.fillStyle=damp;rc.fillRect(0,282,rw,rh-282);rc.restore();
  // Broken, wet gravel interrupts the bank contour.
  const margin=make(W,H),mg=margin.getContext("2d");
  for(let i=0;i<1300;i++){
    const x=fern()*W,y=shore(x)+(fern()-.5)*68,r=2+fern()**3*29;
    mg.save();mg.translate(x,y);mg.rotate((fern()-.5)*1.3);
    mg.globalAlpha=.5+fern()*.42;
    bed.put(mg,0,0,r*2,r*1.26,i);mg.restore();
  }
  for(let i=0;i<146;i++){
    const side=fern()<.5?-1:1,dx=198+fern()**1.2*178;
    const x=1010+side*dx,y=626+(fern()-.5)*61+side*13;
    const r=10+fern()**3*77;
    mg.save();mg.translate(x,y);mg.rotate((fern()-.5)*1.1);bed.put(mg,0,0,r,r*(.5+.37*fern()),i);mg.restore();
  }
  // A recurved rachis with alternating pinnae. The small pinnules narrow
  // towards the tip and split into lobes on the mature side of each shoot.
  const sprays=[];
  for(let i=0;i<19;i++){
    const tile=make(258,348),g=tile.getContext("2d");
    const a=fern(),lean=(a-.5)*95;
    const point=t=>[129+lean*t*t,337-303*t+40*t*t*t];
    g.lineWidth=2;g.strokeStyle="#86975c";g.beginPath();g.moveTo(...point(.097));
    for(let k=6;k<=60;k++)g.lineTo(...point(k/60));g.stroke();
    for(let j=0;j<20;j++)for(const side of [-1,1]){
      const t=.112+.043*j+(side>0?.019:0),p=point(t);
      const length=(24+57*Math.sin(t*3.1)**.69)*(1-.66*t*t)*(.88+fern()*.22);
      const angle=-.24-.66*t+(fern()-.5)*.24;
      g.save();g.translate(...p);g.scale(side,1);g.rotate(angle);
      g.strokeStyle="#697f43";g.lineWidth=.85;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(length*.51,-4,length,0);g.stroke();
      for(let m=0;m<13;m++)for(let e=-1;e<=1;e+=2){
        if(fern()<.044)continue;
        const q=(m+(e===1?.4:0))/13,u=length*q,v=-8*q*(1-q);
        const size=(1-q*.58)*(length*.109+3)*(.64+fern()*.58);
        const hue=66+fern()*18,sat=26+fern()*24;
        g.fillStyle="hsl("+hue+" "+sat+"% "+(12+14*a+fern()*7+(e<0?6:0))+"%)";
        g.beginPath();g.moveTo(u,v);
        g.quadraticCurveTo(u-.29*size,v+e*.57*size,u+size*.43,v+e*size);
        g.lineTo(u+size*.49,v+e*.77*size);g.lineTo(u+size*.67,v+e*.7*size);
        g.quadraticCurveTo(u+size*.44,v+e*.14*size,u+length*.094,v);g.fill();
      }
      g.restore();
    }
    const group=i%4,side=group%2?1:-1;
    const x=[686,1260,193,1570][group]+fern()*8,y=[412,538,216,277][group]+fern()*12;
    sprays.push({tile,x,y,angle:side*(.38+fern()*1.71),scale:.46+fern()*.75,phase:fern()*6.28});
  }
  function fronds(c,t){
    for(const o of sprays){
      const sway=(n(o.phase,t*.41)-.5)*.046;
      c.save();c.translate(o.x,o.y);c.rotate(o.angle+sway);c.scale(o.scale,o.scale);
      c.transform(1,0,sway*.9,1,0,0);
      c.drawImage(o.tile,-129,-337);c.restore();
    }
  }

  const reflection=make(W,H),ref=reflection.getContext('2d');ref.save();ref.translate(0,1132);ref.scale(1,-.72);ref.filter='blur(3px)';ref.drawImage(rock,ox,oy);ref.restore();ref.globalCompositeOperation='destination-in';const fade=ref.createLinearGradient(0,665,0,1000);fade.addColorStop(0,'rgba(0,0,0,.92)');fade.addColorStop(1,'rgba(0,0,0,0)');ref.fillStyle=fade;ref.fillRect(0,0,W,H);ref.globalCompositeOperation='source-over';
  // Cache a small, irregular caustic atlas. Two differently scaled, drifting
  // layers suggest the focusing of sunlight by the moving surface.
  const caustic=make(384,256),cc=caustic.getContext("2d"),ci=cc.createImageData(384,256);
  for(let y=0;y<256;y++)for(let x=0;x<384;x++){
    const u=x/384*2*Math.PI,v=y/256*2*Math.PI;
    const a=Math.sin(5*u+1.6*Math.sin(3*v)+.55*Math.cos(7*v)),b=Math.sin(4*v+1.7*Math.cos(2*u)+.48*Math.sin(8*u));
    const k=Math.pow(Math.max(0,1-Math.abs(a*b)),10)*(.40+.60*Math.sin(3*u+2*v)**2),i=(y*384+x)*4;
    ci.data[i]=230;ci.data[i+1]=244;ci.data[i+2]=204;ci.data[i+3]=Math.round(75*k);
  }cc.putImageData(ci,0,0);
  const glint=rnd(667),highlights=Array.from({length:190},()=>[glint()*W,glint(),glint(),glint()*Math.PI*2]);
  function draw(ctx,t,pressure,reservoir){
    ctx.drawImage(bank,0,0);ctx.save();waterPath(ctx);ctx.clip();
    // Refract the visible bed in narrow, overlapping strips. Motion only
    // changes optical displacement; the actual stones never move.
    for(let y=360;y<H;y+=8){const depth=smooth(370,1000,y),shift=(Math.sin(y*.055+t*1.3)+.45*Math.sin(y*.13-t*.9))*mix(1.7,5.3,depth);ctx.drawImage(floor,0,y,W,Math.min(10,H-y),shift,y,W,Math.min(10,H-y));if(shift>0)ctx.drawImage(floor,0,y,8,Math.min(10,H-y),0,y,shift+1,Math.min(10,H-y));if(shift<0)ctx.drawImage(floor,W-8,y,8,Math.min(10,H-y),W+shift-1,y,-shift+1,Math.min(10,H-y))}
    let g=ctx.createLinearGradient(0,385,0,H);g.addColorStop(0,'rgba(172,207,181,.25)');g.addColorStop(.45,'rgba(40,119,108,.22)');g.addColorStop(1,'rgba(9,53,60,.49)');ctx.fillStyle=g;ctx.fillRect(0,350,W,H-350);
    // Submerged caustics broaden toward the viewer and move more slowly
    // than the surface highlights. Broken, convergent lines replace the
    // perfectly parallel appearance of a generic animated water pattern.
    ctx.save();ctx.globalCompositeOperation="screen";
    for(let i=0;i<2;i++){
      const tw=384*(i?1.65:1.04),th=256*(i?.76:.53),dx=(t*(i?9:-6))%tw,dy=(t*(i?-3:2))%th;
      ctx.globalAlpha=i?.22:.34;
      for(let y=380-th+dy;y<H;y+=th)for(let x=-tw+dx;x<W;x+=tw)ctx.drawImage(caustic,x,y,tw,th);
    }ctx.restore();
    ctx.globalAlpha=.58;for(let y=630;y<H;y+=5){const shift=4*Math.sin(y*.068-t*1.25)+2*Math.sin(y*.13+t*.8);ctx.drawImage(reflection,0,y,W,Math.min(6,H-y),shift,y,W,Math.min(6,H-y))}ctx.globalAlpha=1;
    // Broken sky reflections and a continuous band of soft glancing light.
    const sky=ctx.createLinearGradient(0,420,0,960);sky.addColorStop(0,'rgba(203,225,199,.12)');sky.addColorStop(.35,'rgba(185,221,207,.03)');sky.addColorStop(.65,'rgba(216,231,211,.10)');sky.addColorStop(1,'rgba(6,23,29,.10)');ctx.fillStyle=sky;ctx.fillRect(0,360,W,H-360);
    const depthShade=ctx.createLinearGradient(0,500,0,H);
    depthShade.addColorStop(0,"#122e2899");depthShade.addColorStop(.47,"#11474343");depthShade.addColorStop(1,"#001c2e99");
    ctx.fillStyle=depthShade;ctx.fillRect(0,360,W,H-360);
    for(let i=0;i<36;i++){const y=450+i*15,x=90+Math.sin(i*.47+t*.34)*64+(i*83)%570,span=65+Math.sin(i*1.73)**2*180;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+span*.23,y-2,x+span*.7,y+3,x+span,y);ctx.lineWidth=1.5+Math.sin(i*.31)**2*2.7;ctx.strokeStyle='rgba(224,243,216,'+(.035+.07*Math.sin(i*.53+t*.46)**2)+')';ctx.stroke()}
    // Fine, broken glints with perspective-scaled lengths, two wave families,
    // and restrained moving caustic-like curves on the visible bed.
    for(const [x0,k,variation,p] of highlights){const y=390+k*610,x=(x0+t*(8+variation*20))%(W+120)-60,span=12+variation*75*k,amp=1.2+4*k,a=(.035+variation*.12)*(.62+.38*Math.sin(t*.85+p));ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+span*.43,y+Math.sin(p+t*.9)*amp,x+span,y+Math.cos(p+t*.6)*amp*.45);ctx.lineWidth=.65+k*.8;ctx.strokeStyle='rgba(217,243,216,'+a+')';ctx.stroke()}
    ctx.strokeStyle='rgba(216,235,207,.07)';ctx.lineWidth=.85;for(let j=0;j<23;j++){const y=430+j*19;ctx.beginPath();for(let x=0;x<=W;x+=24){const yy=y+Math.sin(x*.032+y*.041+t*.72)*5+Math.sin(x*.014-y*.07-t*.46)*3;x?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.stroke()}
    ctx.restore();
    // Moist, irregular waterline: thin reflected highlights next to bank.
    ctx.beginPath();for(let x=0;x<=W;x+=8){const y=shore(x)+1.5*Math.sin(x*.042+t*.8);x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.lineWidth=2.2;ctx.strokeStyle='rgba(12,39,33,.25)';ctx.stroke();ctx.translate(0,2);ctx.strokeStyle='rgba(176,216,190,.11)';ctx.lineWidth=1;ctx.stroke();ctx.translate(0,-2);
    // Contact shadows anchor the mass into the stream; an upstream crescent
    // reflects rising head and pressure without moving the obstruction.
    ctx.drawImage(margin,0,0);ctx.save();ctx.translate(1023,662);ctx.scale(1,.27);g=ctx.createRadialGradient(0,0,55,0,0,340);g.addColorStop(0,'rgba(7,22,22,.7)');g.addColorStop(1,'rgba(7,22,22,0)');ctx.fillStyle=g;ctx.fillRect(-340,-340,680,680);ctx.restore();
    ctx.drawImage(rock,ox,oy);
    // Seepage darkens mineral pores around each active spring lip.
    for(const o of outlets){
      const size=20+30*reservoir+38*pressure;
      const damp=ctx.createRadialGradient(o.x,o.y,1,o.x,o.y,size);
      damp.addColorStop(0,"#05262380");damp.addColorStop(1,"#11251a00");
      ctx.fillStyle=damp;ctx.fillRect(o.x-size,o.y-size,2*size,2*size);
    }
    // Filtered light, cast by small swaying clusters above the spring.
    for(let i=0;i<22;i++){
      const x=723+563*n(i,17)+18*Math.sin(t*.46+i),y=238+397*n(13,i)+7*Math.cos(t*.68+i);
      const r=31+n(3,i)*93;
      const shade=ctx.createRadialGradient(x,y,0,x,y,r);
      shade.addColorStop(0,"#08190839");shade.addColorStop(1,"#08190800");
      ctx.fillStyle=shade;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    // Wet contact: the lower edge vanishes under the rippled surface.
    ctx.save();ctx.beginPath();
    for(let x=704;x<=1344;x+=4){
      const y=644+.00027*(x-1010)**2+Math.sin(x*.07+t*1.6)*2+Math.sin(x*.14-t)*1.8;
      if(x===704)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.lineTo(1344,970);ctx.lineTo(704,970);ctx.closePath();ctx.clip();
    ctx.translate(1010,646);ctx.scale(1,.285);const pool=ctx.createRadialGradient(0,0,45,0,0,310);
    pool.addColorStop(0,"#102d2c");pool.addColorStop(.58,"#123533d9");pool.addColorStop(1,"#12353300");
    ctx.fillStyle=pool;ctx.fillRect(-314,-88,628,410);ctx.scale(1,1/.285);ctx.translate(-1010,-646);
    for(let j=0;j<68;j++){
      const x=790+n(j*1.7,7)*410,y=643+n(4,j*3.2)*55+2*Math.sin(t*1.6+j);
      ctx.strokeStyle=j%3?"#a1cfbf47":"#071c20a1";ctx.lineWidth=.6+j%4*.34;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+13,y+2,x+19+j%35,y-1);ctx.stroke();
    }
    ctx.restore();
    // Meniscus and nearby stones at the two margins of the obstruction.
    for(let i=0;i<40;i++){
      const side=i%2?1:-1,k=n(i*4.4,11)*53;
      const x=1010+side*(181+k*2.6),y=637+n(17,i*3.1)*34+side*12;
      const r=7+(i*19)%28;
      ctx.drawImage(atlas[i%atlas.length],x-r,y-r*.54,r*2,r*1.08);
    }
    const level=clamp(reservoir||.37);for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(743-i*9,594+i*16,22+i*12,8+i*4,-.54,-1.7,1.35);ctx.strokeStyle='rgba(194,232,210,'+(.035+level*.1+pressure*.12)+')';ctx.lineWidth=1.1;ctx.stroke()}
    g=ctx.createRadialGradient(260,105,20,260,105,800);g.addColorStop(0,'rgba(236,212,159,.14)');g.addColorStop(1,'rgba(236,212,159,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  return {draw,fronds,glass:springGlass({bank,floor,margin,rock,heights,hydration,shore,outlets})};
}

function createFallback(){
const optics=createSpringOptics2D(W,H,outlets);
// Reference-inspired limestone spring: mineral relief, fractured bedding,
// a recessed outlet and shallow water. The geological plate is baked once.
const ledge=makeCanvas(W,H),lg=ledge.getContext("2d"),grain=rng(40418);
const rx=485,ry=105,rw=1080,rh=600,relief=new Float32Array(rw*rh),mask=new Float32Array(rw*rh);
const lo=(v,a,b)=>clamp((v-a)/(b-a),0,1);
function lip(x){
 const u=x-1065;
 return 651-.00031*u*u-49*Math.exp(-((u/106)**2))+20*Math.sin(x*.012)+12*(noise(x*.027,7)-.5)+8*(noise(x*.075,19)-.5);
}
function topRock(x){return 157+32*Math.sin(x*.006)+26*(noise(x*.011,3)-.5)+8*(noise(x*.061,2)-.5)}
function rockNoise(x,y){return .54*noise(x,y)+.26*noise(x*2.03+8,y*2.03)+.13*noise(x*4.21,y*4.21+23)+.07*noise(x*9.1,y*9.1)}
function bedding(x,y){return y+.135*(x-1000)+17*(noise(x*.006,y*.011)-.5)+8*(noise(x*.023,y*.022)-.5)}
function fault(x,y){const a=Math.abs(Math.sin((x+.48*y+24*noise(x*.014,y*.017))*.021));return Math.pow(1-a,28)}
const plate=lg.createImageData(rw,rh);
for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
 const X=x+rx,Y=y+ry,i=y*rw+x;
 const edge=Math.min(Y-topRock(X),lip(X)-Y, X-515+34*noise(X*.018,Y*.018),1510-X+34*noise(X*.019,Y*.018));
 if(edge<-2)continue;
 mask[i]=lo(edge,-2,3);
 const bed=bedding(X,Y),layer=Math.sin(bed*.125),fine=Math.sin(bed*.44+2*noise(X*.035,Y*.03));
 const seam=Math.pow(Math.max(0,Math.cos(bed*.125)),22);
 const broad=rockNoise(X*.009,Y*.012),medium=rockNoise(X*.042,Y*.047);
 relief[i]=64*broad+16*medium+4*noise(X*.23,Y*.24)+5*layer+1.6*fine-15*seam-11*fault(X,Y)+8*lo(edge,0,22);
}
for(let y=1;y<rh-1;y++)for(let x=1;x<rw-1;x++){
 const i=y*rw+x;if(!mask[i])continue;
 const X=x+rx,Y=y+ry,k=i*4;
 const z=relief[i],dx=(relief[i+1]-relief[i-1])*.42,dy=(relief[i+rw]-relief[i-rw])*.42;
 const normal=Math.sqrt(dx*dx+dy*dy+1);
 const light=Math.max(0,(-dx*-.51-dy*-.58+.64)/normal);
 const shadow=lo(lip(X)-Y,0,105),edgeShade=.39+.61*shadow;
 const mineral=rockNoise(X*.025,Y*.038),ochre=noise(X*.013+34,Y*.018);
 const lamina=Math.pow(Math.max(0,Math.cos(bedding(X,Y)*.125)),14);
 const pit=Math.pow(noise(X*.29,Y*.27),12),wet=(1-shadow)*.65;
 const v=(.40+.69*light)*edgeShade*(.82+.30*mineral)*(1-.28*lamina-.29*pit);
 plate.data[k]=clamp((186+34*ochre+z*.12)*v*(1-wet*.31),0,255);
 plate.data[k+1]=clamp((174+13*ochre+z*.11)*v*(1-wet*.13),0,255);
 plate.data[k+2]=clamp((150-13*ochre+z*.08)*v*(1-wet*.05),0,255);
 plate.data[k+3]=Math.round(255*mask[i]);
}
lg.putImageData(plate,rx,ry);
// Deep, irregular cavity beneath the rock: dark wet sediment, reflected
// light from the pool and a broken edge, not a painted black hole.
lg.save();lg.translate(1060,649);lg.scale(1,.29);
let shade=lg.createRadialGradient(0,-18,8,0,0,295);shade.addColorStop(0,"#071513f5");shade.addColorStop(.52,"#0b211ce5");shade.addColorStop(1,"#11271d00");lg.fillStyle=shade;lg.fillRect(-295,-295,590,590);lg.restore();
// Scattered moss grains and mineral stains at damp ledges; no regular bands.
for(let j=0;j<3100;j++){
 const x=550+grain()*930,y=150+grain()*500,i=Math.round(y-ry)*rw+Math.round(x-rx);
 if(!mask[i]||noise(x*.012+36,y*.025)<.64||grain()>.35)continue;
 lg.fillStyle=["#4f603a88","#67744388","#293f2d85","#8a8a5480"][j%4];
 lg.beginPath();lg.ellipse(x,y,1+grain()*5,.5+grain()*2.2,grain()*Math.PI,0,Math.PI*2);lg.fill();
}
// Clear spring water: a coherent translucent sheet and perspective-scaled
// glints rather than uniform blue ribbons. A release pulse alters velocity.
const sparks=Array.from({length:130},()=>[grain(),grain(),grain(),grain()]);
function livingSource(){
 const t=reduce.matches?0:s.t,release=s.phase===4?Math.exp(-s.phaseTime*.75):0;
 const strength=.72+release*.55-s.pressure*1.7;
 ctx.drawImage(ledge,0,0);
 const left=1003,right=1125,base=lip(1060)+11,impact=754;
 ctx.save();
 ctx.beginPath();ctx.moveTo(left,lip(left)+6);
 ctx.bezierCurveTo(left+4,660,left-14,720,left+20,impact);
 ctx.quadraticCurveTo(1083,impact+9,right+29,impact+4);
 ctx.bezierCurveTo(right+18,717,right+9,655,right,lip(right)+6);
 for(let x=right;x>=left;x-=5)ctx.lineTo(x,lip(x)+6);
 ctx.closePath();ctx.clip();
 const water=ctx.createLinearGradient(0,base,0,impact+12);
 water.addColorStop(0,"rgba(7,28,26,.36)");water.addColorStop(.35,"rgba(113,169,157,.19)");
 water.addColorStop(.72,"rgba(184,217,208,.26)");water.addColorStop(1,"rgba(228,248,232,.44)");
 ctx.fillStyle=water;ctx.fillRect(left-20,base,right-left+75,impact-base+20);
 for(let j=0;j<83;j++){
  const f=j/82,x=left+f*(right-left),p=sparks[j],a=reduce.matches?0:Math.sin(t*3.3+p[0]*12)*3;
  const phase=reduce.matches?.5:(t*(.85+p[1]*.8)*strength+p[2])%1;
  const y0=lip(x)+4+(impact-lip(x)-5)*phase,y1=Math.min(impact+4,y0+12+p[3]*47);
  const xAt=y=>x+20*((y-lip(x))/(impact-lip(x)))**2+a;
  ctx.beginPath();ctx.moveTo(xAt(y0),y0);ctx.quadraticCurveTo(xAt((y0+y1)/2)+1,(y0+y1)/2,xAt(y1),y1);
  ctx.strokeStyle=j%5===0?"rgba(243,252,239,"+(.24+.27*p[0])+ ")":"rgba(138,196,190,"+(.09+.2*p[0])+")";
  ctx.lineWidth=.55+p[1]*1.45;ctx.stroke();
 }
 ctx.restore();
 // Foam and refracted, broken surface highlights at the contact point.
 for(let j=0;j<sparks.length;j++){
  const p=sparks[j],q=reduce.matches?p[1]:(p[1]+t*(.15+.28*p[2])*strength)%1;
  const x=1068+(p[0]-.5)*(86+q*190),y=impact+q*107+9*Math.sin(p[3]*9);
  const a=(1-q)*(.12+p[2]*.47)*strength;
  ctx.beginPath();ctx.ellipse(x,y,.5+p[3]*2.8+q*2,.4+p[2]*.8,0,0,Math.PI*2);
  ctx.fillStyle="rgba(226,245,232,"+Math.min(.9,a)+")";ctx.fill();
 }
 const gathering=s.pressure/.13;
 // Downstream wave trains spread and merge into the existing refracted bed.
 for(let j=0;j<9;j++){
  const q=reduce.matches?j/9:(j/9+t*.24*strength)%1,r=17+q*190+gathering*15;
  ctx.beginPath();ctx.ellipse(1080+q*15,impact+q*46,r,r*.18,0,.15,Math.PI-.15);
  ctx.lineWidth=.7+q*.5;ctx.strokeStyle="rgba(203,238,221,"+((1-q)*(.11+release*.14+gathering*.07))+")";ctx.stroke();
 }
 if(s.phase===0&&!blocked){
  const pulse=reduce.matches?.52:.43+.12*Math.sin(t*2);
  ctx.save();ctx.translate(1080,779);ctx.strokeStyle="rgba(246,224,174,"+pulse+")";ctx.lineWidth=1.6;
  for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(0,0,43+i*25,14+i*8,0,0,Math.PI*2);ctx.stroke()}ctx.restore();
 }
 for(const r of gestureRipples){const q=Math.max(0,1-(s.t-r.time)/1.8);if(!q)continue;const rad=8+(1-q)*120;ctx.beginPath();ctx.ellipse(r.x,r.y,rad,rad*.30,0,0,Math.PI*2);ctx.strokeStyle="rgba(222,248,234,"+(q*.63)+")";ctx.lineWidth=1.5;ctx.stroke()}
}
return {optics,livingSource};
}
let fallback=null,photoReady=false,photoFailed=false;
let PW=750;const PH=1000,WX=675;let cinematic=true,fullArtwork=true;
const photo=new Image(),plate=makeCanvas(1500,2000),pc=plate.getContext("2d");
const backdrop=makeCanvas(300,400),bgc=backdrop.getContext("2d");
const waterLayer=makeCanvas(PW,PH),wc=waterLayer.getContext("2d");
const mask=makeCanvas(PW,PH),mc=mask.getContext("2d",{willReadFrequently:true});
let waterOutline,maskData,liveWater=null,cpuWater=null,fallFilm=null,artworkSource=null;
const sheetMask=makeCanvas(PW,PH),sc=sheetMask.getContext("2d");
let flowClock=0;
// The motion atlas contains 144 frames of a real waterfall, with the
// stationary surroundings removed. It is local and requires no autoplay.
let filmedFlow=null;
const flowImage=new Image();
flowImage.onload=()=>{
 try{
  if(flowImage.naturalWidth!==1152||flowImage.naturalHeight!==2304)return;
  const atlas=makeCanvas(1152,2304),ac=atlas.getContext("2d",{willReadFrequently:true});
  ac.drawImage(flowImage,0,0);
  const rgba=ac.getImageData(0,0,1152,2304).data;
  filmedFlow=new Uint8Array(1152*2304);
  for(let i=0;i<filmedFlow.length;i++)filmedFlow[i]=rgba[i*4];
 }catch{}
};
flowImage.src="frame-004-flow-film.webp";

function configureWater(){
 PW=cinematic?941/1672*PH:750;
 // Integer texture dimensions; all interaction geometry uses the same space.
 PW=Math.round(PW);plate.width=PW*2;plate.height=PH*2;
 waterLayer.width=mask.width=sheetMask.width=PW;waterLayer.height=mask.height=sheetMask.height=PH;
 if(cinematic){
  // Calibrated against the approved 941 × 1672 portrait composition.
  waterOutline=new Path2D();
  const p=(x,y)=>[x*PW/941,y*PH/1672];
  waterOutline.moveTo(...p(402,772));
  waterOutline.bezierCurveTo(...p(432,764),...p(479,780),...p(506,835));
  waterOutline.bezierCurveTo(...p(529,868),...p(547,894),...p(600,907));
  waterOutline.bezierCurveTo(...p(715,904),...p(847,885),...p(941,924));
  waterOutline.lineTo(...p(941,fullArtwork?1672:1335));
  if(fullArtwork){waterOutline.lineTo(...p(380,1672));waterOutline.bezierCurveTo(...p(365,1510),...p(590,1420),...p(590,1290));}
  else
  waterOutline.bezierCurveTo(...p(810,1355),...p(685,1343),...p(590,1290));
  waterOutline.bezierCurveTo(...p(547,1200),...p(486,1158),...p(354,1110));
  waterOutline.bezierCurveTo(...p(274,1056),...p(230,982),...p(181,937));
  waterOutline.bezierCurveTo(...p(220,916),...p(316,922),...p(389,896));
  waterOutline.bezierCurveTo(...p(419,861),...p(421,817),...p(402,772));waterOutline.closePath();
  if(fullArtwork){
   waterOutline=new Path2D();
   waterOutline.moveTo(...p(402,770));
   waterOutline.bezierCurveTo(...p(439,761),...p(479,790),...p(503,847));
   waterOutline.bezierCurveTo(...p(517,889),...p(523,907),...p(566,917));
   waterOutline.bezierCurveTo(...p(662,926),...p(735,907),...p(782,918));
   waterOutline.bezierCurveTo(...p(847,928),...p(903,925),...p(941,919));
   waterOutline.lineTo(...p(941,1672));waterOutline.lineTo(...p(347,1672));
   waterOutline.bezierCurveTo(...p(363,1617),...p(379,1550),...p(355,1474));
   waterOutline.bezierCurveTo(...p(350,1412),...p(395,1380),...p(450,1361));
   waterOutline.bezierCurveTo(...p(463,1317),...p(431,1278),...p(390,1249));
   waterOutline.bezierCurveTo(...p(344,1217),...p(304,1158),...p(269,1119));
   waterOutline.bezierCurveTo(...p(228,1079),...p(228,1039),...p(189,1012));
   waterOutline.bezierCurveTo(...p(153,987),...p(127,963),...p(131,948));
   waterOutline.bezierCurveTo(...p(218,935),...p(287,932),...p(362,913));
   waterOutline.bezierCurveTo(...p(411,895),...p(424,843),...p(402,770));waterOutline.closePath();
  }
  mc.filter="blur(3px)";mc.fillStyle="#fff";mc.fill(waterOutline);mc.filter="none";
  if(fullArtwork){
   const fall=new Path2D();
   fall.moveTo(...p(402,770));fall.bezierCurveTo(...p(441,767),...p(476,803),...p(495,850));
   fall.bezierCurveTo(...p(512,887),...p(519,903),...p(541,927));
   fall.quadraticCurveTo(...p(489,945),...p(441,926));
   fall.bezierCurveTo(...p(429,897),...p(442,856),...p(425,817));
   fall.closePath();sc.filter="blur(4px)";sc.fillStyle="#fff";sc.fill(fall);sc.filter="none";
  }
  maskData=mc.getImageData(0,0,PW,PH).data;
 }else{
waterOutline=new Path2D();
waterOutline.moveTo(306,511);waterOutline.bezierCurveTo(348,500,384,507,398,528);
waterOutline.bezierCurveTo(422,548,438,557,430,585);
waterOutline.bezierCurveTo(419,630,437,644,472,684);
waterOutline.bezierCurveTo(506,716,562,731,623,749);
waterOutline.bezierCurveTo(670,765,706,756,750,749);
waterOutline.lineTo(750,1000);waterOutline.lineTo(0,1000);waterOutline.lineTo(0,787);
waterOutline.bezierCurveTo(75,715,111,673,160,623);
waterOutline.bezierCurveTo(196,580,207,558,253,540);
waterOutline.bezierCurveTo(278,531,287,515,306,511);waterOutline.closePath();
// Still water under the overhang, behind the foreground boulder.
waterOutline.moveTo(510,488);waterOutline.quadraticCurveTo(569,477,620,477);
waterOutline.lineTo(667,472);waterOutline.lineTo(650,490);waterOutline.lineTo(525,511);
waterOutline.closePath();
mc.filter="blur(7px)";mc.fillStyle="#fff";mc.fill(waterOutline);mc.filter="none";
maskData=mc.getImageData(0,0,PW,PH).data;

 }
}
configureWater();
function waterAt(x,y){x=Math.floor(x);y=Math.floor(y);return x>=0&&x<PW&&y>=0&&y<PH&&maskData[(y*PW+x)*4+3]>100}
const prng=rng(404911),glints=Array.from({length:180},()=>[prng(),prng(),prng(),prng()]);
/* Remove the three decorative gold interaction ellipses embedded in the
   approved still. This is a local, non-destructive reconstruction: sample
   nearby water along each ellipse's normal, preserving the waterfall, rocks
   and all other original pixels. It is performed once, not every frame. */
function removeArtworkGuides(source){
 const w=source.naturalWidth,h=source.naturalHeight,clean=makeCanvas(w,h),cx=clean.getContext("2d",{willReadFrequently:true});
 cx.drawImage(source,0,0);
 const image=cx.getImageData(0,0,w,h),d=image.data,original=new Uint8ClampedArray(d);
 const fx=w/941,fy=h/1672;
 const rings=[[505,935.5,179,43],[503,938,202,54],[511,944,246,65]];
 function channel(x,y,k){
  x=clamp(x,0,w-2);y=clamp(y,0,h-2);
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=(b*w+a)*4+k;
  return mix(mix(original[i],original[i+4],u),mix(original[i+w*4],original[i+w*4+4],u),v);
 }
 for(let y=Math.ceil(870*fy);y<Math.floor(1018*fy);y++)for(let x=Math.ceil(245*fx);x<Math.floor(780*fx);x++){
  const px=x/fx,py=y/fy;
  // Protect the real falling sheet and white water directly under it.
  if(px>370&&px<640&&py<945)continue;
  let dist=Infinity,nx=0,ny=0;
  for(const [a,b,rx,ry] of rings){
   const u=(px-a)/rx,v=(py-b)/ry,gx=u/rx,gy=v/ry,n=Math.hypot(gx,gy);
   if(n<.00001)continue;
   const q=Math.abs(u*u+v*v-1)/(2*n);
   if(q<dist){dist=q;nx=gx/n;ny=gy/n;}
  }
  if(dist>=7)continue;
  const amount=clamp((7-dist)/3.5,0,1),i=(y*w+x)*4;
  for(let k=0;k<3;k++){
   const values=[-7,-5,5,7].map(o=>channel(x+nx*o*fx,y+ny*o*fy,k)).sort((a,b)=>a-b);
   d[i+k]=mix(original[i+k],(values[1]+values[2])*.5,amount);
  }
 }
 cx.putImageData(image,0,0);return clean;
}
photo.onload=()=>{
 try{
  configureWater();
  artworkSource=fullArtwork?removeArtworkGuides(photo):photo;
  pc.drawImage(artworkSource,0,0,plate.width,plate.height);
  // Preserve the actual geological surface and natural colors; only subtle
  // color grading integrates this scene with the rest of the exhibition.
  if(!cinematic){const pixels=pc.getImageData(0,0,plate.width,plate.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,l=.2126*r+.7152*g+.0722*b;
   const green=clamp((g-Math.max(r,b))*.95,0,.26),sat=.91-green*.55;
   const tone=l<.5?l*.94+.018:.488+(l-.5)*.88;
   const shadow=(1-l)**2,light=Math.max(0,l-.38);
   d[i]=255*clamp(tone+(r-l)*sat+light*.055-shadow*.025,0,1);
   d[i+1]=255*clamp(tone+(g-l)*sat+shadow*.025-green*.08,0,1);
   d[i+2]=255*clamp(tone+(b-l)*sat+shadow*.048-light*.016,0,1);
  }
  pc.putImageData(pixels,0,0);}
  bgc.filter="blur(12px)";bgc.drawImage(plate,-16,-16,332,432);bgc.filter="none";
  bgc.fillStyle="rgba(9,24,24,.34)";bgc.fillRect(0,0,300,400);
  if(fullArtwork){
   fallFilm=createFallFilm(artworkSource);
   if(typeof studioGL==="function")liveWater=createLiveWater(artworkSource,mask,sheetMask);
  }
  photoReady=true;previewPending=true;if(!active)render();
 }catch{photoFailed=true;if(!active)render()}
};
photo.onerror=()=>{
 if(fullArtwork){fullArtwork=false;photo.src="frame-004-cinematic.webp";return}
 if(cinematic){cinematic=false;photo.src="frame-004-spring.jpg";return}
 photoFailed=true;previewPending=true;if(!active)render();
};
// Use the approved mockup's clean scenery when supplied; never show an
// empty canvas or break the existing artwork if that asset is missing.
photo.src="frame-004-fullscreen.webp";

/* Continuous image-based water optics: a live height field produces normals,
   refraction, specular highlights and waves. Separate masks protect the banks. */
function createLiveWater(source,waterMask,fallMask){
 const vert=`
 void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}
 `;
 const frag=`
 uniform sampler2D sceneTex, waterTex, fallTex;
 uniform vec2 res, origin, extent;
 uniform float time, flow, pressure, release, motion;
 uniform vec4 waves[8];
 out vec4 outColor;
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 vec3 base(vec2 uv){return texture(sceneTex,clamp(uv,vec2(.001),vec2(.999))).rgb;}
 void main(){
  vec2 screen=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  vec2 uv=clamp((screen-origin)/extent,vec2(0.),vec2(1.));
  vec3 original=base(uv);
  float mask=texture(waterTex,uv).a;
  if(mask<.005||motion<.5){outColor=vec4(original,1.);return;}
  float sheet=texture(fallTex,uv).a;
  float pool=mask*(1.-sheet);
  float depth=sat((uv.y-.54)/.46);
  vec2 p=vec2((uv.x-.52)*10./(.65+depth),log(1.+max(0.,uv.y-.52)*8.)*4.4);
  float a=dot(p,vec2(4.4,6.1))-flow*3.4;
  float b=dot(p,vec2(-7.3,4.1))-flow*2.7;
  float c=dot(p,vec2(12.1,13.7))-flow*5.2+sin(p.x*3.5+time*.6);
  float d=dot(p,vec2(-18.3,7.8))-flow*4.8;
  vec2 slope=vec2(4.4,6.1)*cos(a)*.075+vec2(-7.3,4.1)*cos(b)*.045+
             vec2(12.1,13.7)*cos(c)*.012+vec2(-18.3,7.8)*cos(d)*.008;
  vec2 q=(uv-vec2(.53,.558))*vec2(1.,2.8);
  float r=max(length(q),.001),k=75.*r-flow*10.;
  float sourceWave=exp(-r*4.8)*smoothstep(.012,.06,r);
  slope+=q/r*cos(k)*sourceWave*(.18+.32*release);
  for(int j=0;j<8;j++){
    vec4 wave=waves[j];if(wave.w<.5)continue;
    vec2 delta=(uv-wave.xy)*vec2(1.,2.8);float dist=max(length(delta),.001);
    float front=dist-wave.z*.17;
    float envelope=exp(-front*front*800.)*exp(-wave.z*1.7);
    slope+=delta/dist*cos(front*126.)*envelope*.85;
  }
  vec2 nrm=slope*(.0028+.0037*depth)*(1.+release*.65-pressure*.22);
  vec2 displaced=uv+nrm*vec2(1.,.52);
  float inside=texture(waterTex,displaced).a;
  vec3 water=mix(original,base(displaced),inside);
  vec3 normal=normalize(vec3(-slope.x*.40,-slope.y*.36,1.));
  vec3 light=normalize(vec3(-.34,.42,1.));
  float spec=pow(max(0.,dot(normal,light)),35.);
  float fresnel=pow(1.-clamp(normal.z,.0,1.),2.);
  float caustic=pow(1.-abs(sin(a+.52*sin(b))),12.)*pow(1.-abs(sin(b*.84+.30*sin(c))),5.);
  float focus=caustic*(.025+.075*depth);
  water*=.96+.07*sin(a)*sin(b)+focus;
  water+=vec3(.95,.88,.62)*focus*.55+vec3(.78,.93,.97)*(spec*.064+fresnel*.14);
  float fy=sat((uv.y-.46)/.10),speed=.55+fy*.80;
  float streak=noise(vec2(uv.x*260.+sin(fy*7.)*1.4,uv.y*95.-flow*15.*speed));
  float fine=noise(vec2(uv.x*470.,uv.y*170.-flow*29.));
  float film=sin(uv.x*185.+sin(uv.y*45.-flow*5.)*1.7);
  vec2 waterfallUV=uv+vec2(film*.0018,(streak-.5)*.014+sin(uv.y*86.-flow*13.)*.003);
  vec3 cascade=mix(original,base(waterfallUV),texture(fallTex,waterfallUV).a*.87);
  float shimmer=smoothstep(.57,.93,streak*.65+fine*.35);
  cascade+=vec3(.64,.85,.98)*shimmer*(.10+.15*fy)*(1.+release*.45);
  cascade*=.90+.17*streak-pressure*.13;
  vec2 splash=(uv-vec2(.535,.558))/vec2(.113,.025);
  float foam=exp(-dot(splash,splash)*1.8);
  float bubbles=smoothstep(.63,.91,noise(uv*vec2(620.,950.)-vec2(flow*2.,flow*16.)));
  water+=vec3(.72,.88,.91)*foam*bubbles*(.16+.30*release);
  vec3 result=mix(original,water,pool);
  result=mix(result,cascade,sheet*mask);
  outColor=vec4(clamp(result,0.,1.),1.);
 }
 `;
 return studioGL(({gl,surface,program,vao,texture,software})=>{
  const shader=program(vert,frag),u=shader.u,quad=vao();
  const sceneT=texture(0,source,false,false),waterT=texture(1,waterMask,false,false),fallT=texture(2,fallMask,false,false);
  const recent=new Float32Array(32);
  return {draw(w,h,ox,oy,dw,dh,t,clock,pulse,release,motion,ripples){
   const quality=software?Math.min(1,Math.sqrt(1050000/(w*h))):1;
   const rw=Math.max(1,Math.round(w*quality)),rh=Math.max(1,Math.round(h*quality));
   if(surface.width!==rw||surface.height!==rh){surface.width=rw;surface.height=rh}
   gl.viewport(0,0,rw,rh);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   gl.useProgram(shader.p);gl.bindVertexArray(quad);
   for(const [unit,tex] of [[0,sceneT],[1,waterT],[2,fallT]]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);}
   gl.uniform1i(u.sceneTex,0);gl.uniform1i(u.waterTex,1);gl.uniform1i(u.fallTex,2);
   gl.uniform2f(u.res,rw,rh);gl.uniform2f(u.origin,ox*rw/w,oy*rh/h);gl.uniform2f(u.extent,dw*rw/w,dh*rh/h);
   gl.uniform1f(u.time,t);gl.uniform1f(u.flow,clock);gl.uniform1f(u.pressure,pulse);gl.uniform1f(u.release,release);gl.uniform1f(u.motion,motion?1:0);
   recent.fill(0);const tail=ripples.slice(-8);
   for(let i=0;i<tail.length;i++){const r=tail[i];recent.set([(r.x-WX)/PW,r.y/PH,Math.max(0,t-r.time),1],i*4);}
   gl.uniform4fv(u.waves,recent);gl.drawArrays(gl.TRIANGLES,0,3);return surface;
  }};
 },{depth:false});
}

/* Same layered optics on devices where GPU rendering is unavailable.
   Cache source pixels and mask weights once. Only liquid pixels are shaded,
   at a bounded resolution and rate; the stationary photograph stays sharp. */
function createCPUWater(source,waterMask,fallMask){
 const w=336,h=Math.round(w*PH/PW),layer=makeCanvas(w,h),cx=layer.getContext("2d",{willReadFrequently:true});
 cx.drawImage(source,0,0,w,h);const src=cx.getImageData(0,0,w,h).data;
 cx.clearRect(0,0,w,h);cx.drawImage(waterMask,0,0,w,h);const wet=cx.getImageData(0,0,w,h).data;
 cx.clearRect(0,0,w,h);cx.drawImage(fallMask,0,0,w,h);const falling=cx.getImageData(0,0,w,h).data;
 const out=cx.createImageData(w,h),dst=out.data,sites=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=(y*w+x)*4,weight=wet[i+3]/255;
  if(weight<.02)continue;
  const u=x/w,v=y/h,depth=clamp((v-.54)/.46,0,1),px=(u-.52)*10/(.65+depth),py=Math.log(1+Math.max(0,v-.52)*8)*4.4;
  sites.push({i,x,y,weight,sheet:falling[i+3]/255,depth,a:4.4*px+6.1*py,b:-7.3*px+4.1*py,c:12.1*px+13.7*py});
 }
 let last=-Infinity;
 return {draw(time,clock,pressure,release,reduced){
  if(reduced)return null;
  if(time<last)last=-Infinity;
  if(time-last<1/28)return layer;
  last=time;
  for(const p of sites){
   const a=p.a-clock*3.4,b=p.b-clock*2.7,c=p.c-clock*5.2;
   let dx=.33*Math.cos(a)-.33*Math.cos(b)+.14*Math.cos(c);
   let dy=.46*Math.cos(a)+.19*Math.cos(b)+.17*Math.cos(c);
   const strength=(1+release*.65-pressure*.22),amp=(1.1+1.9*p.depth)*strength;
   let sx=p.x+dx*amp,sy=p.y+dy*amp*.85;
   if(p.sheet>.12){const f=Math.sin(p.x*1.1+Math.sin(p.y*.14-clock*5)*1.5);sx=p.x+f*.7;sy=p.y+Math.sin(p.y*.26-clock*15+p.x*.2)*4.1;}
   sx=clamp(sx,0,w-2);sy=clamp(sy,0,h-2);
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,j=(iy*w+ix)*4;
   const safe=wet[j+3]/255;
   const glow=p.sheet>.12?.05+.065*Math.sin(p.y*.43-clock*17+p.x*.51):.025*Math.cos(a)*Math.cos(b)+.055*Math.pow(Math.max(0,1-Math.abs(Math.sin(a+.5*Math.sin(b)))),10);
   for(let k=0;k<3;k++){
    const s0=mix(src[j+k],src[j+4+k],fx),s1=mix(src[j+w*4+k],src[j+w*4+4+k],fx);
    dst[p.i+k]=clamp(mix(src[p.i+k],mix(s0,s1,fy),safe)*(1+glow)+Math.max(0,glow)*[90,105,112][k],0,255);
   }
   dst[p.i+3]=Math.round(255*p.weight);
  }
  cx.putImageData(out,0,0);return layer;
 }};
}

/* High-resolution local waterfall compositor. A falling sheet is transported
   along its curved gravitational trajectory; the impact has its own moving
   foam field. Only this small region is recomputed each paint. */
function createFallFilm(source){
 const X=300,Y=748,WW=440,HH=310,quality=1.15;
 const w=Math.round(WW*quality),h=Math.round(HH*quality);
 const tex=makeCanvas(w,h),cx=tex.getContext("2d",{willReadFrequently:true});
 const sourceW=source.naturalWidth||source.width,sourceH=source.naturalHeight||source.height;
 cx.drawImage(source,X/941*sourceW,Y/1672*sourceH,WW/941*sourceW,HH/1672*sourceH,0,0,w,h);
 const original=cx.getImageData(0,0,w,h).data;
 const out=cx.createImageData(w,h),dst=out.data;
 const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
 // Fine, continuous 2-D noise tile. Moving through it gives coherent fluid
 // structures rather than independently flickering pixels.
 const N=256,table=new Float32Array(N*N),random=rng(41177);
 for(let j=0;j<table.length;j++)table[j]=random();
 function grain(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
  const a=iy&255,b=(iy+1)&255,l=ix&255,r=(ix+1)&255;
  return mix(mix(table[a*N+l],table[a*N+r],u),mix(table[b*N+l],table[b*N+r],u),v);
 }
 const pixels=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=X+x/quality,py=Y+y/quality;
  const t=clamp((py-775)/151,0,1);
  // Center follows the visible curved sheet, not a straight vertical stripe.
  const center=429+68*Math.pow(t,.83),width=24+13*t+7*t*t;
  const lateral=(px-center)/width;
  const stream=(1-smooth(.70,1.30,Math.abs(lateral)))*smooth(766,785,py)*(1-smooth(921,947,py));
  const ax=(px-503)/139,ay=(py-932)/36,rr=Math.hypot(ax,ay);
  const impact=(1-smooth(.47,1.02,rr))*smooth(893,910,py);
  if(stream<.008&&impact<.008)continue;
  const k=(y*w+x)*4;
  // Travel time from an accelerating fall; features pass every point only
  // once and reach the splash, with no sinusoidal up-and-down motion.
  const travel=(Math.sqrt(.34*.34+2*2.9*t)-.34)/2.9;
  const theta=Math.atan2(ay,ax);
  const filmX=clamp(Math.round((lateral*.42+.5)*95),0,95),filmY=clamp(Math.round(t*191),0,191);
  const foamX=clamp(Math.round((theta/Math.PI*.49+.5)*95),0,95),foamY=clamp(Math.round(rr*191),0,191);
  pixels.push({k,x,y,px,py,t,lateral,stream,impact,ax,ay,rr,travel,theta,filmX,filmY,foamX,foamY});
 }
 let previous=-Infinity;
 return {draw(time,clock,pressure,release){
  if(time<previous)previous=-Infinity;
  if(time-previous<1/30)return tex;
  previous=time;
  const strength=clamp(1+.55*release-.30*pressure,.65,1.65);
  const phase=((clock*24)%144+144)%144,frame=Math.floor(phase),next=(frame+1)%144,fraction=phase-frame;
  const offset=j=>Math.floor(j/12)*192*1152+(j%12)*96;
  const aa=offset(frame),bb=offset(next);
  const sampleFilm=(x,y)=>filmedFlow?(mix(filmedFlow[aa+y*1152+x],filmedFlow[bb+y*1152+x],fraction)-128)/127:0;
  for(const p of pixels){
   const {k,x,y,t,lateral,stream,impact,ax,ay,rr,travel}=p;
   // Advect stretched turbulence downstream in travel-time coordinates.
   const u=lateral*24+grain(lateral*8,travel*9-clock*3)*1.8;
   const v=travel*57-clock*49;
   const broad=grain(u,v),fine=grain(u*2.8+71,v*1.7),filament=grain(u*5.2+15,v*.72+53);
   const filmed=sampleFilm(p.filmX,p.filmY);
   const detail=clamp(.44*broad+.30*fine+.26*filament+filmed*.43,0,1);
   const bright=Math.pow(clamp((detail-.24)/.76,0,1),2.1);
   const ribbon=smooth(.37,.75,detail)*(.65+.35*grain(u*1.1,v*.42));
   const wobble=(grain(u*.37,v*.49)-.5)*5.5;
   // Bilinear sample along the falling arc; preserve original photographic
   // color and texture while replacing its frozen luminance distribution.
   const sy=clamp(y+(broad-.5)*(7+11*t),0,h-2),sx=clamp(x+wobble,0,w-2);
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,j=(iy*w+ix)*4;
   const shade=.34+.29*detail;
   const edge=ease(1-Math.abs(lateral)*.65);
   const glass=(.13+bright*.76+ribbon*.31)*(.80+.20*edge);
   // Impact foam is continuously born, spreads radially and dissolves.
   const theta=p.theta,radial=rr*20-clock*15;
   const foam1=grain(Math.cos(theta)*11+rr*3,radial);
   const foam2=grain(Math.sin(theta)*19+41,radial*1.8+22);
   const foam3=grain(ax*39-clock*1.6,ay*30-clock*11);
   const foam=smooth(.39,.79,.48*foam1+.32*foam2+.20*foam3+sampleFilm(p.foamX,p.foamY)*.18);
   const spread=(1-smooth(.35,1.,rr))*strength;
   const aeration=grain(ax*62+clock*2.7,ay*43-clock*13);
   const foamLight=clamp((.12+.76*foam+.12*aeration)*spread,0,.96);
   const blend=clamp(Math.max(stream,impact)*.92,0,1);
   for(let z=0;z<3;z++){
    const row0=mix(original[j+z],original[j+4+z],fx);
    const row1=mix(original[j+w*4+z],original[j+w*4+4+z],fx);
    const photo=mix(row0,row1,fy);
    // Shadowed water is translucent; specular filaments are silver-blue.
    const film=photo*shade+[166,210,231][z]*glass*strength;
    const pool=original[k+z]*(.63+.27*foam)+[190,220,224][z]*foamLight*.62;
    const component=mix(film,pool,impact/(stream+impact+.001));
    dst[k+z]=clamp(component,0,255);
   }
   dst[k+3]=Math.round(255*blend);
  }
  cx.putImageData(out,0,0);return tex;
 },paint(ctx,time,clock,pressure,release){
  const frame=this.draw(time,clock,pressure,release);
  ctx.drawImage(frame,X/941*PW,Y/1672*PH,WW/941*PW,HH/1672*PH);
 }};
}
const spraySeed=rng(404802),spray=Array.from({length:112},()=>Array.from({length:6},()=>spraySeed()));
function drawSpringSpray(t,release,pressure){
 if(!fullArtwork||reduce.matches)return;
 const x0=PW*.535,y0=PH*.558,energy=1+.8*release-.35*pressure,g=240;
 for(const p of spray){
  const dir=(p[1]-.5)*2,vx=dir*(12+p[2]*57)*energy,vy=-(17+p[3]*72)*energy;
  const flight=-2*vy/g,cycle=flight+.08+p[4]*.42;
  const age=(flowClock*(.82+p[5]*.28)+p[0]*23)%cycle;
  if(age>flight+.12)continue;
  const spawn=x0+(p[0]-.5)*37,rad=.18+p[2]*.74;
  if(age<=flight){
   const x=spawn+vx*age,y=y0+vy*age+.5*g*age*age;
   const fade=ease(age/.055)*ease((flight-age)/.07);
   const op=(.16+.44*p[3])*fade;
   const speed=Math.hypot(vx,vy+g*age);
   ctx.beginPath();ctx.ellipse(x,y,rad,rad*(1+speed*.008),-Math.atan2(vx,vy+g*age),0,Math.PI*2);
   ctx.fillStyle="rgba(215,240,240,"+clamp(op,0,.74)+")";ctx.fill();
   if(rad>.65){ctx.beginPath();ctx.arc(x-.18,y-.32,rad*.30,0,Math.PI*2);ctx.fillStyle="rgba(255,255,247,"+op*.72+")";ctx.fill();}
  }else{
   // A tiny transient contact glint where an individual drop returns.
   const q=(age-flight)/.12,x=spawn+vx*flight;
   ctx.beginPath();ctx.ellipse(x,y0,rad+q*1.6,(rad+q*1.6)*.28,0,0,Math.PI*2);
   ctx.strokeStyle="rgba(219,245,237,"+(.18*(1-q))+")";ctx.lineWidth=.4;ctx.stroke();
  }
 }
}

function drawPhoto(w,h){
 const t=reduce.matches?0:s.t;
 const release=s.phase===4?Math.exp(-s.phaseTime*.85):0;
 const pressure=s.pressure/.13,velocity=1+release*.55-pressure*.25;
 const scale=Math.max(h/PH,w/PW); // true edge-to-edge cover, without side bars
 const dw=PW*scale,dh=PH*scale;
 const ox=dw>w?clamp(w/2-(cinematic?PW*.5:374)*scale,w-dw,0):(w-dw)/2;
 const oy=clamp(h*.54-(cinematic?555:540)*scale,h-dh,0);
 view={scale,x:ox-WX*scale,y:oy};
 ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle="#182c2b";ctx.fillRect(0,0,w,h);
 if(dw<w){
  const k=Math.max(w/300,h/400);
  ctx.drawImage(backdrop,(w-300*k)/2,(h-400*k)/2,300*k,400*k);
 }
 const gpu=liveWater?.draw(w,h,ox,oy,dw,dh,t,flowClock,pressure,release,!reduce.matches,gestureRipples);
 if(gpu)ctx.drawImage(gpu,0,0,w,h);
 ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(!gpu)ctx.drawImage(cinematic?artworkSource:plate,0,0,PW,PH);
 // Masked displacement of real photographic water: the rock, plants and
 // protruding banks remain stationary. Each strip samples the original plate.
 if(!gpu&&fullArtwork&&!reduce.matches){
  if(!cpuWater)cpuWater=createCPUWater(artworkSource,mask,sheetMask);
  const layer=cpuWater.draw(t,flowClock,pressure,release,reduce.matches);
  if(layer)ctx.drawImage(layer,0,0,PW,PH);
 }else if(!gpu&&!reduce.matches){
  wc.clearRect(0,0,PW,PH);
  for(let y=463;y<PH;y+=8){
   const depth=clamp((y-463)/537,0,1),band=Math.min(10,PH-y);
   const shift=(.4+depth*1.8)*(Math.sin(y*.049+t*3.2*velocity)+.46*Math.sin(y*.12-t*2.1));
   const rise=(.25+depth*1.15)*Math.sin(y*.07-t*4.2*velocity);
   const sy=clamp(y+rise,0,PH-band);
   wc.drawImage(plate,0,sy*2,plate.width,band*2,shift,y,PW,band);
  }
  wc.globalCompositeOperation="destination-in";wc.drawImage(mask,0,0);wc.globalCompositeOperation="source-over";
  ctx.globalAlpha=.85;ctx.drawImage(waterLayer,0,0);ctx.globalAlpha=1;
 }
 ctx.save();ctx.clip(waterOutline);
 // Fine broken specular highlights travel out of the spring, conforming
 // to the photographed stream instead of drawing a synthetic waterfall.
 if(!gpu)for(const p of glints){
  const q=reduce.matches?p[1]:(p[1]+flowClock*(.105+p[2]*.07))%1;
  const y=505+q*505;
  const center=cinematic?PW*(.51+q*.13):315+q*39,spread=cinematic?PW*(.07+q*.32):44+q*275;
  const x=center+(p[0]-.5)*spread*2;
  if(!waterAt(x,y))continue;
  const length=2+p[3]*9+q*10,alpha=(.045+.11*p[2])*(.3+.7*Math.sin(q*Math.PI))*(.8+release*.2);
  ctx.beginPath();ctx.moveTo(x-length*.5,y);ctx.quadraticCurveTo(x,y-1.6-q*1.2,x+length*.5,y+.5);
  ctx.strokeStyle="rgba(239,249,230,"+alpha+")";ctx.lineWidth=.6+p[0]*.9;ctx.stroke();
 }
 // Touch waves use paired bright/dark arcs with perspective and breakup.
 for(const r of gestureRipples){
  const age=s.t-r.time,q=clamp(1-age/1.8,0,1);if(!q)continue;
  const x=r.x-WX,y=r.y,rad=6+age*73,flat=.19+.18*clamp((y-500)/500,0,1);
  for(let j=0;j<2;j++){
   const radius=rad-j*7;if(radius<2)continue;
   for(let a=0;a<5;a++){
    const angle=a*Math.PI*2/5+Math.sin(r.x*.06+a)*.13;
    ctx.beginPath();ctx.ellipse(x,y+age*8+j*.9,radius,radius*flat,0,angle,angle+.87);
    ctx.strokeStyle=j?"rgba(9,28,26,"+(q*.24)+")":"rgba(244,251,232,"+(q*.50)+")";ctx.lineWidth=j?1.5:1.2;ctx.stroke();
   }
  }
 }
 // No decorative or instructional rings. The pool moves continuously
 // and touch-generated waves above are the only explicit contact response.

 ctx.restore();
 if(fullArtwork&&fallFilm&&!reduce.matches){fallFilm.paint(ctx,t,flowClock,pressure,release);}
 drawSpringSpray(t,release,pressure);ctx.restore();
 ctx.setTransform(1,0,0,1,0,0);
 if(dw<w){
  const k=Math.max(w/300,h/400),bx=(w-300*k)/2,by=(h-400*k)/2,edge=Math.min(dw*.17,130*scale);
  for(const side of [0,1]){
   const x0=side?ox+dw-edge:ox;
   for(let j=0;j<20;j++){
    const u=j/20,xx=x0+j*edge/20;
    ctx.save();ctx.beginPath();ctx.rect(xx,0,edge/20+1,h);ctx.clip();
    ctx.globalAlpha=side?ease(u):ease(1-u);ctx.drawImage(backdrop,bx,by,300*k,400*k);ctx.restore();
   }
  }
 }
 // Restrained optical vignette keeps the poetry and controls readable while
 // leaving the real spring scene, especially its central outlet, unmasked.
 let g=ctx.createLinearGradient(0,0,0,h);
 g.addColorStop(0,"rgba(9,23,22,.82)");g.addColorStop(.16,"rgba(9,23,22,.60)");g.addColorStop(.32,"rgba(9,23,22,.22)");g.addColorStop(.43,"rgba(9,23,22,0)");g.addColorStop(.70,"rgba(9,23,22,0)");g.addColorStop(.88,"rgba(9,23,22,.55)");g.addColorStop(1,"rgba(9,23,22,.90)");
 if(!cinematic){ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 if(fullArtwork){const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,"rgba(4,17,17,.24)");shade.addColorStop(.27,"rgba(4,17,17,.08)");shade.addColorStop(.40,"rgba(4,17,17,0)");shade.addColorStop(.73,"rgba(4,17,17,0)");shade.addColorStop(1,"rgba(4,17,17,.74)");ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);}
 canvas.dataset.renderer="photographic-water";
 canvas.dataset.waterEngine=gpu?"webgl2-surface":fullArtwork?"canvas-surface":"canvas-optical";
 canvas.dataset.cascade=fallFilm&&!reduce.matches?"advected-film":"still";
 canvas.dataset.flowFootage=filmedFlow?"loaded":"procedural";
 canvas.dataset.guideRings="off";
 canvas.dataset.artworkCleanup=fullArtwork?"local-reconstruction":"none";
 canvas.dataset.filmTime=String(flowClock);
 canvas.dataset.photoView=JSON.stringify([ox,oy,dw,dh]);
 canvas.dataset.artwork=fullArtwork?"fullscreen-cinematic":cinematic?"approved-cinematic":"archival-spring";
 canvas.dataset.fit="cover";
}
function touchRipple(e){
 const p=world(e);if(p.x<0||p.x>W||p.y>H||s.t-lastTouch<.065)return;
 if(photoReady?!waterAt(p.x-WX,p.y):p.y<620)return;
 lastTouch=s.t;gestureRipples.push({x:p.x,y:p.y,time:s.t});if(gestureRipples.length>32)gestureRipples.shift();
}

const lens=makeCanvas(64,64),lc=lens.getContext('2d');
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const d=SheerzisteStudio.resolution*Math.min(devicePixelRatio||1,2.5,Math.sqrt(4200000/(w*h)));
 const nw=Math.max(1,Math.round(w*d)),nh=Math.max(1,Math.round(h*d));
 if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh;previewPending=true;}
 if(!active)render();
}
// Each drop samples the already rendered scene, then magnifies and inverts
// a small patch inside its surface. This produces a live optical lens rather
// than a solid painted bead. Shape and time remain owned by the model.
function droplet(x,y,r,stretch,attached){
 const h=r*stretch,px=view.x+x*view.scale,py=view.y+y*view.scale,sw=Math.max(2,r*view.scale*2.5),sh=Math.max(2,h*view.scale*2.5);
 lc.clearRect(0,0,64,64);lc.drawImage(canvas,px-sw/2,py-sh/2,sw,sh,0,0,64,64);
 ctx.save();ctx.translate(x,y);ctx.beginPath();
 if(attached){
   const neck=r*(.41-.37*ease((stretch-1)/.48));
   ctx.moveTo(-2,-h*1.18);
   ctx.bezierCurveTo(neck,-h*.82,-r,-h*.51,-r,h*.19);
   ctx.bezierCurveTo(-r,h*1.21,r,h*1.21,r,h*.19);
   ctx.bezierCurveTo(r,-h*.51,-neck,-h*.82,2,-h*1.18);
 }else ctx.ellipse(0,0,r,h,0,0,Math.PI*2);
 ctx.closePath();
 ctx.save();ctx.clip();ctx.rotate(Math.PI);ctx.drawImage(lens,-r,-h,2*r,2*h);ctx.restore();
 const g=ctx.createLinearGradient(-r,-h,r,h);g.addColorStop(0,"rgba(230,250,242,.5)");g.addColorStop(.24,"rgba(101,165,155,.16)");g.addColorStop(.55,"rgba(11,51,54,.11)");g.addColorStop(.87,"rgba(201,239,222,.38)");g.addColorStop(1,"rgba(245,255,247,.71)");ctx.fillStyle=g;ctx.fill();ctx.strokeStyle="rgba(215,244,232,.55)";ctx.lineWidth=.65;ctx.stroke();
 ctx.beginPath();ctx.ellipse(-r*.34,-h*.18,r*.16,h*.31,-.36,0,Math.PI*2);ctx.fillStyle="rgba(255,255,245,.87)";ctx.fill();
 ctx.beginPath();ctx.ellipse(r*.34,h*.49,r*.2,h*.11,.12,0,Math.PI*2);ctx.fillStyle="rgba(232,250,237,.56)";ctx.fill();ctx.restore();
}
function render(){
 if(!ctx||!canvas.width||!canvas.height)return;
 const w=canvas.width,h=canvas.height;
 if(photoReady){drawPhoto(w,h);return}
 if(!photoFailed){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#182c2b";ctx.fillRect(0,0,w,h);return}
 if(!fallback)fallback=createFallback();
 const {optics,livingSource}=fallback;
 view=springCamera(w,h,s.camera,s.t,reduce.matches);
 const {scale,x,y}=view;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#253c36";ctx.fillRect(0,0,w,h);
 // Crop the continuous bank and pool directly through the camera.
 ctx.setTransform(scale,0,0,scale,x,y);
 const gpu=optics.glass?.draw(w,h,view,s,reduce.matches);
 if(gpu){
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(gpu,0,0);ctx.restore();
   canvas.dataset.renderer="webgl2";
 }else{
   optics.draw(ctx,reduce.matches?0:s.t,s.pressure,s.reservoir);
   canvas.dataset.renderer="canvas";
 }
 livingSource();
 optics.fronds(ctx,reduce.matches?0:s.t);
 for(const r of s.ripples){
  if(reduce.matches&&r.age>1.3)continue;
  const a=1-r.age/3.6,rad=4+r.age*37;
  // A tiny transient crown at impact, then two capillary wavefronts.
  if(r.age<.47&&!reduce.matches){
    const q=r.age/.47;
    ctx.fillStyle="rgba(232,250,238,"+(.75*(1-q))+")";
    for(let j=0;j<11;j++){
      const u=j*2.4,speed=.6+.4*Math.sin(j*56+r.x)**2;
      ctx.beginPath();ctx.arc(r.x+Math.cos(u)*q*24,r.y+Math.sin(u)*q*8-57*q*(speed-q),.35+speed*.65,0,Math.PI*2);
      if(q<speed)ctx.fill();
    }
  }
  if(r.age<.26&&!reduce.matches){const q=r.age/.26,rr=2+q*12;ctx.save();ctx.globalAlpha=(1-q)*.63;ctx.strokeStyle="#d9efe0";ctx.lineWidth=.7;for(let k=0;k<6;k++){const angle=k*Math.PI/3,dx=Math.cos(angle)*rr,dy=Math.sin(angle)*rr*.3;ctx.beginPath();ctx.moveTo(r.x+dx*.5,r.y+dy*.5);ctx.quadraticCurveTo(r.x+dx*.9,r.y+dy-5*Math.sin(q*Math.PI),r.x+dx,r.y+dy);ctx.stroke()}ctx.restore()}

  if(gpu)continue;
  ctx.beginPath();ctx.ellipse(r.x,r.y,rad,rad*.28,0,0,Math.PI*2);ctx.strokeStyle="rgba(204,237,221,"+Math.max(0,a*.33)+")";ctx.lineWidth=1.1;ctx.stroke();
  ctx.beginPath();ctx.ellipse(r.x,r.y,rad*.78,rad*.22,0,0,Math.PI*2);ctx.strokeStyle="rgba(18,47,45,"+Math.max(0,a*.24)+")";ctx.stroke();
 }
 if(!gpu){
 for(let i=0;i<3;i++){const o=outlets[i],f=clamp(s.fracture[i]/s.threshold[i],0,1),r=11.25*Math.cbrt(s.fracture[i]/.04),a=1+f*.48;droplet(o.x,o.y+2+r*1.14,r/Math.sqrt(a),a**1.5,true)}
 for(const d of s.drops){const r=11.25*Math.cbrt(d.volume/.04),a=1+.25*Math.exp(-d.age*3.4)*Math.cos(d.age*28);droplet(d.x,d.y,r/Math.sqrt(a),a**1.5,false)}
 if(s.pressure>.005){const a=s.pressure*1.6;ctx.strokeStyle="rgba(196,228,209,"+a+")";for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(769,651,15+i*19+s.pressure*40,5+i*5,0,0,Math.PI*2);ctx.stroke()}}
 }
 ctx.setTransform(1,0,0,1,0,0);
}
function tick(now){
 if(!active||!SheerzisteStudio.active)return;
 const delta=last?Math.min(.2,(now-last)/1000):0;last=now;acc+=delta;
  if(SheerzisteStudio.budget(delta))resize();
 while(acc>=STEP){
  if((pointer!==null||keyboardGesture)&&s.phase===2)gesture="stone";
  update(s,STEP,gesture);acc-=STEP;
  if(!reduce.matches)flowClock+=STEP*(1+.55*(s.phase===4?Math.exp(-s.phaseTime*.85):0)-.25*s.pressure/.13);
  gestureRipples=gestureRipples.filter(r=>s.t-r.time<1.8);
  // Accessible single-activation equivalent of holding a poetic gesture.
  // Stop at the same model threshold as the original pointer interaction.
  if(keyboardGesture&&s.phase>=3){gesture="none";keyboardGesture=false}
 }
 for(const e of s.events.splice(0))dispatch(e.type,e);
 if(shown!==s.revealed||shownPhase!==s.phase)syncText();
 audioLevel();
 // Keep simulation at fixed steps; cap painting on very costly devices,
 // without letting rendering performance change the order of the verses.
 if(!frameTime||now-frameTime>=1000/60-1){render();frameTime=now;if(previewPending&&(photoReady||photoFailed)&&canvas.width>20&&canvas.height>20){previewPending=false;preview()}}
 raf=requestAnimationFrame(tick);
}
function world(e){const b=canvas.getBoundingClientRect();return {x:((e.clientX-b.left)*canvas.width/b.width-view.x)/view.scale,y:((e.clientY-b.top)*canvas.height/b.height-view.y)/view.scale}}
function classify(e){const b=canvas.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom?(s.phase===2?"stone":"water"):"none"}
function readingOrControl(e){return !!e.target?.closest?.("a,button,#emerging-poem[data-overflow='true']")}
function interrupt(){gesture="none";keyboardGesture=false;hoverPoint=null;if(pointer!==null){const id=pointer;pointer=null;try{if(surface.hasPointerCapture(id))surface.releasePointerCapture(id)}catch{}}}
surface.addEventListener("pointerdown",e=>{if(!active||blocked||pointer!==null||!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0)||readingOrControl(e))return;const kind=classify(e);if(kind==="none")return;keyboardGesture=false;pointer=e.pointerId;pressedAt=s.t;surface.setPointerCapture(pointer);gesture=s.phase<4?kind:"none";touchRipple(e);e.preventDefault()});
surface.addEventListener("pointermove",e=>{if(e.pointerId===pointer)touchRipple(e)});
surface.addEventListener("pointerup",e=>{if(e.pointerId!==pointer)return;const short=s.t-pressedAt<.3&&s.phase<3;interrupt();if(short){keyboardGesture=true;gesture=s.phase===2?"stone":"water"}});
for(const event of ["pointercancel","lostpointercapture"])surface.addEventListener(event,e=>{if(e.pointerId===pointer)interrupt()});
accessButton.addEventListener("click",()=>{if(!active||blocked)return;interrupt();if(s.phase<3){keyboardGesture=true;gesture=s.phase===2?"stone":"water"}});
accessButton.addEventListener("blur",()=>{if(keyboardGesture)interrupt()});
document.getElementById("living-reset").addEventListener("click",()=>{interrupt();s=createModel();flowClock=0;gestureRipples=[];lastTouch=-1;acc=0;last=0;frameTime=0;previewPending=true;syncText();render();dispatch("replay")});
// Local, quiet synthesized stream ambience. No recording or network resource.
let audio=null,audioGain=null,soundOn=false,waterFilter=null;
const AudioEngine=window.AudioContext||window.webkitAudioContext;
function audioLevel(){if(!audioGain||!audio)return;const value=soundOn&&active&&!blocked?.028*(1+s.pressure*2+(s.phase===4?.4*Math.exp(-s.phaseTime):0)):0;audioGain.gain.setTargetAtTime(value,audio.currentTime,.18)}
soundButton.addEventListener("click",async()=>{
 if(!AudioEngine)return;
 if(!audio){try{audio=new AudioEngine();const b=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),d=b.getChannelData(0),rand=rng(9941);let a=0;
 for(let i=0;i<d.length;i++){a=.92*a+.08*(rand()*2-1);d[i]=a*.9+(rand()*2-1)*.12}
 const source=audio.createBufferSource();source.buffer=b;source.loop=true;waterFilter=audio.createBiquadFilter();waterFilter.type="lowpass";waterFilter.frequency.value=1700;audioGain=audio.createGain();audioGain.gain.value=0;source.connect(waterFilter).connect(audioGain).connect(audio.destination);source.start();
 }catch{audio=null;return}}
 try{await audio.resume()}catch{return}soundOn=!soundOn;soundButton.setAttribute("aria-pressed",String(soundOn));audioLevel();
});
if(!AudioEngine){soundButton.setAttribute("aria-disabled","true");soundButton.disabled=true;}

const readingResize=new ResizeObserver(updateReadingOverflow);readingResize.observe(poemPanel);
const sceneResize=new ResizeObserver(resize);sceneResize.observe(scene);
document.fonts.ready.then(()=>{updateReadingOverflow();resize()});
window.addEventListener("resize",resize);reduce.addEventListener?.("change",()=>{if(!active)render()});
function preview(){const p=makeCanvas(440,440),c=p.getContext("2d");const k=Math.min(canvas.width,canvas.height);c.drawImage(canvas,(canvas.width-k)/2,(canvas.height-k)/2,k,k,0,0,440,440);SheerzisteStudio.publishPreview(p)}
resize();syncText();
SheerzisteStudio.register({
 open(){if(active)return;active=true;last=0;frameTime=0;previewPending=true;resize();dispatch("activation");raf=requestAnimationFrame(tick)},
 close(){active=false;audioLevel();cancelAnimationFrame(raf);raf=0;last=0;interrupt();dispatch("deactivation")},
 interrupt,
 setLanguage(value){lang=value==="fa"?"fa":"en";syncText();resize()},
 setObstructed(value){blocked=!!value;if(blocked)interrupt();audioLevel()},
 preview(){previewPending=true}
});
})();