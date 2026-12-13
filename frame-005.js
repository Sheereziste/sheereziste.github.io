// Frame 005 — The Last Farewell. Original procedural artwork; no network assets.
// World units are metres, simulation uses fixed 120 Hz steps; camera uses the same world.
(() => {
"use strict";
const $=id=>document.getElementById(id),stage=$("frame-stage"),canvas=$("ink"),ctx=canvas.getContext("2d",{alpha:false});
const poem=$("emerging-poem"),lines=$("poem-lines"),work=$("living-poem"),sound=$("living-sound");
const air=$("farewell-air"),first=$("farewell-first"),second=$("farewell-second"),invite=$("journey-hint"),replay=$("living-reset");
const words={en:["The earth awaits me; farewell, sky.","These were the last words of a leaf.","Feel the wind."],fa:["زمین در انتظار من است؛ آسمان خدانگهدار","این بود آخرین صحبت یک برگ","باد را احساس کن."]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},TAU=Math.PI*2;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const rand=rng(87005),range=(a,b)=>mix(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)];
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let W=1,H=1,f=1,camera=[0,4.6,1.8],target=[0,5.22,0],R,U,F,lang="en",active=false,blocked=false,raf=0,last=0,acc=0,lastPointer=null,gesture=0,pointerWind=0;
const anchor=[.08,5.46,0],height=.37,width=.22;
let S,camVelocity=[0,0,0],aimVelocity=[0,0,0],roll=0,rollVelocity=0,lens=1,lensVelocity=0,centerX=0,centerY=0,previewPending=true;
function emit(name){stage.dispatchEvent(new CustomEvent("sheerziste:frame005:"+name,{bubbles:true,detail:{phase:S.phase,time:S.t}}))}
function reset(){S={phase:"attached",t:0,phaseTime:0,p:[.08,5.275,0],v:[0,0,0],a:[.06,.10,-.12],omega:[0,0,0],revealed:[false,false],revealAt:[null,null],wind:0,between:false,settleFrom:null,bow:0,bowRate:0,twist:0,twistRate:0,wake:.24,wakeRate:.17};gesture=pointerWind=0;lastPointer=null;acc=0;camera=[.37,4.79,1.11];target=[.08,5.275,0];camVelocity=[0,0,0];aimVelocity=[0,0,0];roll=rollVelocity=lensVelocity=0;lens=1.205;for(const el of [first,second]){el.classList.remove("visible");el.style.opacity="0";el.hidden=true}invite.style.opacity="1";replay.hidden=false;poem.dataset.progress="0";work.classList.remove("poem-complete");setLanguage(lang)}
function setLanguage(l){lang=l==="fa"?"fa":"en";const w=words[lang];first.textContent=w[0];second.textContent=w[1];lines.setAttribute("lang",lang);lines.setAttribute("dir",lang==="fa"?"rtl":"ltr");invite.textContent=hint();air.setAttribute("aria-label",w[2]);sound.title=lang==="fa"?sound.dataset.labelFa:sound.dataset.labelEn;updateReadingOverflow();}
function hint(){const fa=lang==="fa";if(S.phase==="attached")return words[lang][2];if(S.phase==="rest")return fa?"اکنون شعر را بخوان.":"The poem is yours to read.";return fa?"برگ را همراهی کن.":"Accompany the leaf."}
function reveal(i){if(S.revealed[i])return;S.revealed[i]=true;S.revealAt[i]=S.t;poem.dataset.progress=String(i+1);if(i===1)work.classList.add("poem-complete");const el=i?second:first;el.hidden=false;el.style.opacity="0";el.classList.add("visible");updateReadingOverflow();emit(i?"final-verse":"first-verse")}
function phase(p){S.phase=p;S.phaseTime=0;invite.textContent=hint();}
function interact(strength=.65){if(!active||blocked)return;pointerWind=clamp(pointerWind+strength*.38,0,1);if(S.phase==="attached"){phase("approach");invite.style.opacity="1";emit("first-wind")} }
function interrupt(){lastPointer=null;gesture=0;pointerWind=0}
air.addEventListener("pointermove",e=>{if(!active||blocked)return;if(lastPointer){const d=Math.hypot(e.clientX-lastPointer[0],e.clientY-lastPointer[1]);gesture=clamp(gesture+d/Math.max(100,innerWidth),0,1);if(gesture>.055)interact(clamp(d/45,.08,.7))}lastPointer=[e.clientX,e.clientY]});
air.addEventListener("pointerdown",e=>{if(e.isPrimary && e.button===0)interact(.65)});
air.addEventListener("click",e=>{if(e.detail===0)interact(.5)});
air.addEventListener("pointerleave",()=>{lastPointer=null;gesture=0});air.addEventListener("pointercancel",interrupt);
replay.addEventListener("click",()=>{if(!active||blocked)return;reset();previewPending=true;emit("replay");air.focus({preventScroll:true})});
$("journey-access").addEventListener("click",()=>interact(.65));
function updateReadingOverflow(){const overflow=poem.dataset.progress!=="0"&&poem.scrollHeight>poem.clientHeight+1;poem.dataset.overflow=String(overflow);if(overflow)poem.tabIndex=0;else poem.removeAttribute("tabindex")}
new ResizeObserver(updateReadingOverflow).observe(poem);
document.fonts.ready.then(updateReadingOverflow);
function rot(v,a){const [x,y,z]=FarewellNature.axes(a);return x.map((n,i)=>n*v[0]+y[i]*v[1]+z[i]*v[2])}
// Smooth, advected gust field shared by blade, canopy and camera.
function gust(t){
 const i=Math.floor(t),hash=k=>Math.sin(k*57.17+Math.sin(k*813.7)*6);
 return mix(hash(i),hash(i+1),smooth(t-i));
}
function wind(t,x=0,z=0){
 const shear=.72+.28*gust(.28*t+z*.55);
 return .39*gust(t*.67+x*.62-z*.4)+shear*(.41*gust(t*.26+5+x*.34)+.24*gust(1.47*t+x-z)+.066*gust(4.6*t-z*2))+S.wind*.39;
}
// The petiole and the twig use the same deformation at the attachment point.
function bend(p){
 const strength=clamp((p[1]-3.2)/2.4,0,1)*clamp((p[0]+2.1)/2.3,.15,1);
 const w=wind(S.t,p[0],p[2])*strength*(reduced.matches?.18:1);
 return [p[0]+w*.055,p[1]+w*.021,p[2]+w*.032];
}
function flex(u,v){ // Canvas fallback uses the same bending and torsional loads.
 const b=FarewellNature.blade((u-.5)*2,v);
 return b[2]+S.bow*b[3]+S.twist*b[4];
}
function spring(key,goal,k,drag,dt){
 const speed=key+"Rate";
 S[speed]+=((goal-S[key])*k-drag*S[speed])*dt;
 S[key]+=S[speed]*dt;
}
function fall(dt,w){
 const {p,v,a,omega,t}=S;
 const n=FarewellNature.axes(a)[2];
 const shear=gust(.76*t+p[2]*1.6+p[0]*.37);
 const eddy=gust(2.42*t-p[1]*.83+2*p[2]);
 const thermal=Math.max(0,gust(.98*t+3.1+.51*p[0]-p[2]));
 const windY=(.084*eddy+.55*thermal**4)*smooth(p[1]/.62);
 const shelter=smooth((-p[0]-.78)/.7);
 const air=[.405*w+.56*shelter,windY,.158*shear+.052*eddy];
 v[1]-=9.81*dt;
 const relative=sub(v,air),vn=dot(relative,n),speed=Math.hypot(...relative);
 const incidence=Math.abs(vn)/(speed+.001),area=.13+.87*incidence;
 // Integrate quadratic pressure and skin drag implicitly. Keeping the two
 // directions separate allows the blade to sideslip under its own weight.
 const tangential=1/(1+dt*(19.4+16.2*area)*speed);
 const pressure=1/(1+dt*(50+42*area)*Math.abs(vn));
 const lift=.12*incidence*vn*dt*speed;
 for(let i=0;i<3;i++){
   v[i]=air[i]+relative[i]*tangential+n[i]*(pressure-tangential)*vn
     +lift*(relative[i]*vn/(speed*speed+.001)-n[i]);
   p[i]+=v[i]*dt;
 }
 // A wake oscillator couples the moving centre of pressure back to pitch.
 // The reduced frequency rises with relative speed, stalls break the rhythm.
 const freq=3.7+3.75*speed+.9*shear;
 S.wakeRate+=dt*(freq*((1.32-1.6*S.wake*S.wake)*S.wakeRate-freq*S.wake)
                +4*omega[0]+eddy*3.4);
 S.wake+=S.wakeRate*dt;
 const load=clamp(-vn*Math.abs(vn)*5,-1.7,1.7);
 const torque=[load*(-6.2*n[2]+1.4*eddy)+7.1*S.wake+4*w+2.6*shear,
               3.8*shear+1.23*S.wake+3.8*w+.78*omega[2],
               -4.1*load*n[0]+2.7*eddy+4.4*w-2.65*S.wake];
 for(let i=0;i<3;i++){
   const damping=(i===1?1.26:1.55)+.71*area+.14*Math.abs(omega[i]);
   omega[i]+=(torque[i]-omega[i]*damping)*dt;
   a[i]+=omega[i]*dt;
 }
 spring("bow",clamp(.65*load+.22*S.wake+.17*eddy,-1,1),116,10,dt);
 spring("twist",clamp(.44*S.wake-.19*omega[1]+.41*w,-1,1),161,12,dt);
 if(!S.between&&p[1]<2.65){S.between=true;emit("between-worlds")}
 if(p[1]>.33)return;
 const ground=FarewellNature.contact(p,a,S.bow,S.twist);
 if(p[1]>ground)return;
 p[1]=ground;
 v[1]=Math.abs(v[1])*.26;v[0]*=.33;v[2]*=.33;
 // Settle onto the local slope by rotating through the shortest arc.
 S.settleFrom=FarewellNature.axes(a);
 const normal=S.settleFrom[2],d=.075,h=FarewellNature.soil;
 const up=unit([h(p[0]-d,p[2])-h(p[0]+d,p[2]),2*d,h(p[0],p[2]-d)-h(p[0],p[2]+d)]);
 const side=dot(up,normal)>0?1:-1;
 S.axis=unit(cross(normal,mul(up,side)));
 S.turn=Math.acos(clamp(side*dot(up,normal),0,1));
 S.bowRate-=1.4*side;S.twistRate+=omega[1]*.42;
 phase("settling");emit("landing");
}
function settle(dt,q){
 const k=smooth(q/1.18),angle=k*S.turn+q*Math.exp(-q*6)*dot(S.omega,S.axis)*(1-k);
 const c=Math.cos(angle),s=Math.sin(angle),u=S.axis;
 S.a=S.settleFrom.map(v=>add(add(mul(v,c),mul(cross(u,v),s)),mul(u,(1-c)*dot(v,u))));
 for(let i=0;i<3;i++){
   S.v[i]=i===1?S.v[i]-9.81*dt:S.v[i]*Math.exp(-dt*5.7);
   S.p[i]+=dt*S.v[i];
 }
 spring("bow",0,153,9,dt);spring("twist",0,187,12,dt);
 const floor=FarewellNature.contact(S.p,S.a,S.bow,S.twist);
 if(S.p[1]<=floor){
   S.p[1]=floor;S.v[1]=S.v[1]<-.23?-S.v[1]*.17:0;
 }
 if(q>=2.5){phase("rest");reveal(1);replay.hidden=false}
}
function syncText(){const duration=reduced.matches?.25:3.2;for(let i=0;i<2;i++)if(S.revealed[i]){const el=i?second:first;el.style.opacity=String(smooth((S.t-S.revealAt[i])/duration))}}
function simulate(dt){
 S.t+=dt;S.phaseTime+=dt;pointerWind*=Math.exp(-dt*1.9);S.wind=mix(S.wind,pointerWind,1-Math.exp(-dt*2));
 const t=S.t,q=S.phaseTime,w=wind(t,S.p[0],S.p[2]);
 if(["attached","approach","farewell"].includes(S.phase)){
   const amp=(reduced.matches?.18:1)*(S.phase==="attached"?.8:1);
   const v=wind(t-.235,S.p[0],S.p[2]);
   const release=S.phase==="farewell"?smooth((q-3.85)/.75):0;
   spring("bow",amp*(.48*w+.12*v)+.26*release,83,10,dt);
   spring("twist",amp*(.38*v+.34*(w-v)),141,12,dt);
   const angles=[.08+amp*(.1*v+.064*gust(1.7*t))-.12*release,.16+amp*(.15*w+.11*v),-.18+amp*(.22*v+.085*gust(t*1.1))];
   for(let i=0;i<3;i++){S.omega[i]+=((angles[i]-S.a[i])*33-4.1*S.omega[i])*dt;S.a[i]+=S.omega[i]*dt}
   S.p=add(bend(anchor),rot([0,-height/2,0],S.a));
   if(S.phase==="approach"&&q>=4.2){phase("farewell");emit("begin-farewell");reveal(0)}
   else if(S.phase==="farewell"&&q>=4.6){phase("descent");S.v=[w*.16,-.035,.04];S.omega[0]-=.36;S.omega[1]+=.21;emit("detachment");emit("begin-descent")}
 }else if(S.phase==="descent"){
   fall(dt,w);
 }else if(S.phase==="settling"){
   settle(dt,q);
 }else if(S.phase==="rest"&&q>=3.3&&!S.done){S.done=true;emit("poem-completion")}
 // Cinematographer: damped shoulder drift, inertial pan, slow arc and lens pull.
 const h=smooth((5.28-S.p[1])/5.23),ground=smooth((1.4-S.p[1])/1.35),portrait=W<=H*.95;
 const inFlight=S.phase==="descent",settled=S.phase==="rest",calm=reduced.matches?0:settled?.24:1;
 const breath=(gust(t*.65)+.26*gust(t*1.21+1.4))*.023*calm;
 const drift=(gust(t*.42)+.45*gust(t*.21+1.2)+.17*gust(t*.91))*.074*calm;
 const arc=mix(.29,.43,h)+Math.sin(Math.PI*h)*.42;
 const distance=mix(portrait?.942:1.106,portrait?.64:.73,h)+Math.sin(Math.PI*h)*.42;
 const cp=add(S.p,[arc+drift,mix(-.489,.465,h)+ground*.23+breath,distance+breath*.6]);
 const aim=add(S.p,[inFlight?S.v[0]*.15:0,inFlight?S.v[1]*.11:0,0]);
 function damp(x,v,d,k){const a=(d-x)*k*k-2*k*v;v+=a*dt;return [x+v*dt,v]}
 const stiffness=reduced.matches?3.5:inFlight?4.4:3.0;
 for(let i=0;i<3;i++){[camera[i],camVelocity[i]]=damp(camera[i],camVelocity[i],cp[i],stiffness);[target[i],aimVelocity[i]]=damp(target[i],aimVelocity[i],aim[i],stiffness*1.25)}
 const wantedRoll=calm*(.012*gust(t*.81)+.005*gust(t*1.79+.8)+clamp(camVelocity[0]*.018,-.015,.015));
 [roll,rollVelocity]=damp(roll,rollVelocity,wantedRoll,2.4);
 const macro=mix(1.205,1.275,h)-.21*Math.sin(Math.PI*h);
 [lens,lensVelocity]=damp(lens,lensVelocity,macro,2.0);
}
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
let bounds=null;
new ResizeObserver(()=>{bounds=null}).observe(canvas);
function resize(){const r=bounds??=canvas.getBoundingClientRect(),d=SheerzisteStudio.resolution*Math.min(devicePixelRatio||1,1.6,Math.sqrt(2200000/Math.max(1,r.width*r.height)));W=Math.max(1,Math.round(r.width*d));H=Math.max(1,Math.round(r.height*d));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}const portrait=r.width<=820&&r.height>r.width;centerX=W*(portrait?.50:lang==="fa"?.34:.66);centerY=H*(portrait?.58:.48);f=Math.min(W*(portrait?1.32:.93),H*.96)*lens}
function basis(){F=unit(sub(target,camera));const r=unit(cross(F,[0,1,0])),u=cross(r,F);R=add(mul(r,Math.cos(roll)),mul(u,Math.sin(roll)));U=add(mul(u,Math.cos(roll)),mul(r,-Math.sin(roll)))}
function proj(p){const v=sub(p,camera),z=dot(v,F);if(z<.065)return null;return [centerX+dot(v,R)*f/z,centerY-dot(v,U)*f/z,z]}
function visible(p,r=0){return p&&p[0]>-r&&p[0]<W+r&&p[1]>-r&&p[1]<H+r}

// Canvas remains independent of GL allocation, including during context loss.
function canvasWoodland(){
function leafTexture(seed,palette){
 const c=makeCanvas(300,480),g=c.getContext("2d"),r=rng(seed);
 // Beech: ovate, asymmetric, subtly serrated margin, narrowed petiole and pointed apex.
 const edge=new Path2D();edge.moveTo(150,45);
 for(let i=1;i<=38;i++){const t=i/38,y=45+t*417,ww=Math.pow(Math.sin(Math.PI*t),.83)*126*(1-.23*t),j=(i%2?1:-1)*2.7;edge.lineTo(150-ww-j+5*Math.sin(t*7),y)}
 for(let i=37;i>=0;i--){const t=i/38,y=45+t*417,ww=Math.pow(Math.sin(Math.PI*t),.90)*118*(1-.16*t),j=(i%2?1:-1)*2.6;edge.lineTo(150+ww+j+5*Math.sin(t*8+1),y)}
 edge.closePath();g.save();g.clip(edge);
 let fill=g.createLinearGradient(36,100,258,380);fill.addColorStop(0,palette[0]);fill.addColorStop(.46,palette[1]);fill.addColorStop(1,palette[2]);g.fillStyle=fill;g.fillRect(0,0,300,480);
 for(let i=0;i<470;i++){const x=r()*300,y=r()*480,rad=3+r()*36;let m=g.createRadialGradient(x,y,0,x,y,rad);m.addColorStop(0,i%3===0?"rgba(75,38,15,.16)":i%3===1?"rgba(240,198,103,.15)":"rgba(108,105,47,.11)");m.addColorStop(1,"rgba(100,75,30,0)");g.fillStyle=m;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
 const im=g.getImageData(0,0,300,480),d=im.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const n=(r()-.5)*23;d[i]+=n;d[i+1]+=n*.8;d[i+2]+=n*.55}g.putImageData(im,0,0);
 g.lineCap="round";
 function line(points,color,w){g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.strokeStyle=color;g.lineWidth=w;g.stroke()}
 for(const side of [-1,1])for(let i=0;i<13;i++){const t=.10+i*.064,y=45+t*417,x=150+4*Math.sin(t*7),span=Math.pow(Math.sin(Math.PI*t),.86)*117*(1-.18*t),ey=y+25+9*r();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+side*span*.52,y+4,x+side*span,ey);g.strokeStyle="rgba(79,45,19,.58)";g.lineWidth=1.6-i*.052;g.stroke();g.beginPath();g.moveTo(x+1,y-1);g.quadraticCurveTo(x+side*span*.52,y+2,x+side*span,ey-1);g.strokeStyle="rgba(250,214,129,.30)";g.lineWidth=.8;g.stroke();for(let j=1;j<=6;j++){const v=j/7,xx=x+side*span*v,yy=y+v*v*(ey-y);line([[xx,yy],[xx+side*(1-v)*20,yy-9],[xx+side*(1-v)*33,yy-17]],"rgba(93,56,28,.25)",.65);line([[xx,yy],[xx+side*(1-v)*17,yy+11]],"rgba(102,61,23,.20)",.55)}}
 g.beginPath();g.moveTo(150,45);g.bezierCurveTo(158,174,144,335,150,463);g.strokeStyle="rgba(91,48,20,.75)";g.lineWidth=3.5;g.stroke();g.translate(-1,0);g.strokeStyle="rgba(246,205,126,.64)";g.lineWidth=1.4;g.stroke();g.translate(1,0);
 for(let i=0;i<290;i++){g.fillStyle=i%2?"rgba(66,33,12,.24)":"rgba(249,217,147,.20)";g.beginPath();g.ellipse(r()*300,r()*480,.6+r()*2.2,.35+r()*1.7,r()*6,0,TAU);g.fill()}
 // Translucent lamina, alternating light and shade along the central fold.
 const fold=g.createLinearGradient(36,0,262,0);
 for(const [x,c] of [[0,"#fff19865"],[.38,"#ffcf5511"],[.49,"#6933095c"],[.51,"#fff0a35a"],[.84,"#8a401518"],[1,"#49250e76"]])fold.addColorStop(x,c);
 g.fillStyle=fold;g.fillRect(0,0,300,480);
 g.strokeStyle="#65260759";g.lineWidth=7;g.stroke(edge);
 // Marginal insect damage with dry oxidised rims.
 for(let j=0;j<21;j++){
   const v=.12+r()*.73,side=j%2?1:-1;
   const x=150+side*(.66+r()*.37)*112*Math.sin(Math.PI*v)**.87;
   g.beginPath();g.ellipse(x,45+417*v,1+r()*4,1+r()**3*9,r()*3,0,TAU);
   g.strokeStyle="#652c0c90";g.lineWidth=2;g.stroke();
   g.globalCompositeOperation="destination-out";g.fill();g.globalCompositeOperation="source-over";
 }
 g.restore();g.strokeStyle="rgba(83,48,24,.75)";g.lineWidth=1.3;g.stroke(edge);
 g.beginPath();g.moveTo(146,3);g.quadraticCurveTo(153,27,150,47);g.strokeStyle="#765238";g.lineWidth=4;g.stroke();g.strokeStyle="#c7a46d";g.lineWidth=1.2;g.stroke();
 return c
}
const hero=leafTexture(422,["#ffdc75","#d77a22","#773315"]),textures=[hero,leafTexture(27,["#c6a65c","#936a39","#624728"]),leafTexture(34,["#b9ab62","#827a43","#5d5731"]),leafTexture(42,["#c68b50","#92512e","#563625"]),leafTexture(56,["#d7c083","#b59950","#80623a"])];
// Fixed world geometry: trunk, tapering branches, leaf clusters, earth litter.
const branches=[],foliage=[],trees=[],litter=[];
function branch(a,b,r,depth){branches.push({a,b,r});if(depth<=0){for(let j=0;j<7;j++){const k=range(.30,1),p=add(lerp(a,b,k),[range(-.17,.17),range(-.20,.12),range(-.19,.19)]);foliage.push({p,stem:lerp(a,b,k),size:range(.12,.27),a:range(-Math.PI,Math.PI),tex:pick(textures),phase:range(0,TAU)})}return}
 for(let i=0;i<3;i++){const p=lerp(a,b,range(.50,.94)),d=sub(b,a),end=add(p,[d[0]*.43+range(-.76,.76),d[1]*.45+range(-.35,.67),d[2]*.42+range(-.67,.67)]);branch(p,end,r*.45,depth-1)}
}
const trunk=[[-2.2,0,-.8],[-2.13,1.5,-.83],[-2.25,3.1,-.76],[-2.05,4.55,-.84],[-1.88,5.9,-.9],[-1.53,7.35,-1.03],[-1.12,8.35,-1.2]];
for(let i=0;i<trunk.length-1;i++){branches.push({a:trunk[i],b:trunk[i+1],r:mix(.39,.075,i/6)});if(i>1){for(let j=0;j<3;j++){const a=lerp(trunk[i],trunk[i+1],range(.2,.8)),side=j%2?1:-1;branch(a,add(a,[side*range(.8,2.1),range(.18,1.25),range(-1.5,1.1)]),range(.06,.12),2)}}}
const heroBranch=[[-2.04,4.96,-.84],[-1.42,5.45,-.58],[-.81,5.58,-.32],[-.28,5.54,-.14],anchor];
for(let i=0;i<heroBranch.length-1;i++){branches.push({a:heroBranch[i],b:heroBranch[i+1],r:mix(.09,.009,i/3)});if(i<3)branch(heroBranch[i+1],add(heroBranch[i+1],[range(-.4,.4),range(.25,.55),range(-.4,-.14)]),.024,1)}
for(let i=0;i<60;i++){let x=range(-40,40),z=range(-58,-7),h=range(5,16);trees.push({p:[x,0,z],h,r:range(.85,2.6),tone:range(0,1),lobes:Array.from({length:9},()=>[range(-1,1),range(-.6,.6),range(.65,1.25)])})}
for(let i=0;i<2300;i++){const x=range(-14,14),z=range(-21,9);litter.push({p:[x,range(.004,.035),z],size:range(.024,.20),a:range(0,TAU),type:rand()<.42?"leaf":rand()<.33?"stone":"soil",tex:pick(textures),shade:range(0,1)})}
for(let i=0;i<780;i++){const x=range(-5,5),z=range(-5,4);litter.push({p:[x,range(.006,.04),z],size:range(.015,.14),a:range(0,TAU),type:rand()<.48?"leaf":"soil",tex:pick(textures),shade:range(0,1)})}
// Flared roots grow out of the trunk and taper below the soil.
const rootRandom=rng(286);
for(let i=0;i<10;i++){
 const a=i*TAU/10,l=.7+rootRandom()*.56;
 const root=(r,y)=>add(trunk[0],[Math.cos(a)*r,y,Math.sin(a)*r]);
 const knee=root(.41,.055);
 branches.push({a:root(.04,.22),b:knee,r:.123},{a:knee,b:root(l,-.05),r:.099,tip:true});
}
const cloud=makeCanvas(760,250),cg=cloud.getContext("2d"),cr=rng(831);
for(let i=0;i<170;i++){const x=105+cr()*550,y=90+cr()*70,r=20+cr()*80;const g=cg.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(242,236,215,.065)");g.addColorStop(1,"rgba(242,236,215,0)");cg.fillStyle=g;cg.save();cg.translate(x,y);cg.scale(1,.38);cg.translate(-x,-y);cg.fillRect(x-r,y-r,2*r,2*r);cg.restore()}
// Irregular, layered crowns. Each atlas tile is a branching tree with gaps for sky.
const crowns=Array.from({length:7},(_,i)=>{
 const tile=makeCanvas(524,400),g=tile.getContext("2d"),random=rng(900+i);
 function limb(x,y,a,l,d){
   const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
   g.strokeStyle="#392e24";g.lineWidth=.6+d*d*.28;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)/2+random()*5,(y+Y)/2,X,Y);g.stroke();
   if(d){
     for(const side of [-1,0,1])limb(X,Y,a*.74+side*(.31+random()*.59)+(random()-.5)*.41,l*(.52+random()*.23),d-1);
   }else{
     for(let j=0;j<52;j++){
       const angle=random()*TAU,r=random()**.7*24;
       const u=X+r*Math.cos(angle),v=Y+r*Math.sin(angle);
       g.fillStyle=v<Y-6?["#c79846b0","#d8ac5a93","#979042ab"][i%3]:v>Y+4?"#393c20b0":"#795627b0";
       g.beginPath();g.ellipse(u,v,1+random()*4,1+random()*2,angle,0,TAU);g.fill();
     }
   }
 }
 limb(262,398,(random()-.5)*.24,75+random()*15,5);
 return tile;
});
const grain=makeCanvas(128,128),gc=grain.getContext("2d"),gi=gc.createImageData(128,128),gr=rng(65);for(let i=0;i<gi.data.length;i+=4){const v=gr()*255;gi.data[i]=gi.data[i+1]=gi.data[i+2]=v;gi.data[i+3]=22}gc.putImageData(gi,0,0);
// The lens moves every tick, but layout is only needed when the viewport changes.
function ellipse(x,y,rx,ry,col,angle=0){if(rx<=0||ry<=0)return;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);ctx.fillStyle=col;ctx.fill()}
function segment(a,b,r,col){if(!a||!b)return;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=Math.max(.4,r);ctx.lineCap="round";ctx.strokeStyle=col;ctx.stroke()}
// Ground texture in metres, with prefiltered levels for receding detail.
const soil=makeCanvas(1024,1024),earth=soil.getContext("2d"),sr=rng(9301);
earth.fillStyle="#564532";earth.fillRect(0,0,1024,1024);
for(let i=0;i<2200;i++){
 const x=sr()*1024,y=sr()*1024,r=4+sr()**2*88;
 const g=earth.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,["#1b140da0","#b5864970","#343b1590","#251a10a0"][i%4]);
 g.addColorStop(1,"#30210f00");earth.fillStyle=g;earth.fillRect(x-r,y-r,r*2,r*2);
}
for(let i=0;i<28000;i++){
 const x=sr()*1024,y=sr()*1024,r=.4+sr()**4*4,a=sr()*TAU;
 earth.fillStyle=["#17120ec0","#8e723db0","#311f18bb","#d9a45169","#77733277"][i%5];
 earth.beginPath();earth.ellipse(x,y,r*1.35,r*.55,a,0,TAU);earth.fill();
 if(i%36===0){
   earth.save();earth.translate(x,y);earth.rotate(a);
   earth.strokeStyle="#23170ed9";earth.lineWidth=.6+sr()*2;
   earth.beginPath();earth.moveTo(0,0);earth.lineTo(r*4,2);earth.lineTo(r*11,-2);earth.stroke();
   earth.globalAlpha=.6;earth.drawImage(textures[1+i%4],-r*3,0,r*7,r*12);earth.restore();
 }
}
const levels=[1024,512,256,128,64].map(size=>{
 const tile=makeCanvas(size,size),g=tile.getContext("2d");
 g.drawImage(soil,0,0,size,size);
 return {size,data:g.getImageData(0,0,size,size).data};
});
const field=makeCanvas(1,1),fieldCtx=field.getContext("2d");
let bed=null;
function soilPlane(){
 const ratio=Math.min(1,640/W,416/H),w=Math.ceil(W*ratio),h=Math.ceil(H*ratio);
 if(!bed||w!==field.width||h!==field.height){
   field.width=w;field.height=h;bed=fieldCtx.createImageData(w,h);
 }
 const pixels=bed.data,gustPhase=reduced.matches?0:gust(S.t*.35);
 for(let j=0,k=0;j<h;j++){
   const v=(centerY-(j+.5)*H/h)/f;
   const baseY=F[1]+v*U[1],baseX=F[0]+v*U[0],baseZ=F[2]+v*U[2];
   for(let i=0;i<w;i++,k+=4){
     const u=((i+.5)*W/w-centerX)/f,dy=baseY+u*R[1];
     if(dy>=-.0001){pixels[k+3]=0;continue}
     const z=-camera[1]/dy;
     if(z>=40){pixels[k+3]=0;continue}
     const x=camera[0]+z*(baseX+u*R[0]),y=camera[2]+z*(baseZ+u*R[2]);
     const level=z<2?0:z<4?1:z<8?2:z<15?3:4;
     const {size,data}=levels[level],a=x*size*.30,b=y*size*.30;
     const X=Math.floor(a),Y=Math.floor(b),mask=size-1;
     const ix=X&mask,iy=Y&mask,next=(X+1)&mask,row=(Y+1)&mask;
     const t=a-X,s=b-Y;
     const shade=.94+.15*Math.sin(x*3+y*4+gustPhase)*Math.cos(y*7-x*4)-.65/(1+((x+2.2)**2+(y+.8)**2)*1.8);
     for(let c=0;c<3;c++){
       const top=mix(data[4*(iy*size+ix)+c],data[4*(iy*size+next)+c],t);
       const low=mix(data[4*(row*size+ix)+c],data[4*(row*size+next)+c],t);
       pixels[k+c]=mix(top,low,s)*shade;
     }
     pixels[k+3]=255*(1-smooth(z/40));
   }
 }
 fieldCtx.putImageData(bed,0,0);ctx.drawImage(field,0,0,W,H);
}
function sky(){
 const horizon=centerY+f*F[1]/Math.max(.15,U[1]);const tilt=R[1]/Math.max(.15,U[1]);
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#718b98");g.addColorStop(.52,"#a4b3b3");g.addColorStop(1,"#d4cbb0");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const sun=proj(add(camera,[-18,25,-40]));if(sun){const rad=Math.max(W,H)*.60;let glow=ctx.createRadialGradient(sun[0],sun[1],0,sun[0],sun[1],rad);glow.addColorStop(0,"rgba(255,244,204,.65)");glow.addColorStop(.2,"rgba(246,225,182,.18)");glow.addColorStop(1,"rgba(239,227,201,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)}
 for(let i=0;i<5;i++){const p=proj([i*15-31+S.t*.028,12+i%2*4,-35-i*4]);if(p){const k=f/p[2];ctx.globalAlpha=.66;ctx.drawImage(cloud,p[0]-k*13,p[1]-k*3,k*26,k*7);ctx.globalAlpha=1}}
 if(horizon-Math.abs(tilt)*W<H){let y=clamp(horizon,0,H-1);g=ctx.createLinearGradient(0,y,0,H);g.addColorStop(0,"#aba58b");g.addColorStop(.21,"#81745a");g.addColorStop(.65,"#67523b");g.addColorStop(1,"#4c3a2b");ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,horizon+tilt*(0-centerX));ctx.lineTo(W,horizon+tilt*(W-centerX));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill()}
 if(horizon-Math.abs(tilt)*W<H)soilPlane();
 // The distant canopy straddles the horizon, behind the nearer boles.
 for(let i=0;i<84;i++){
   const p=proj([(i%42-20)*3.8,0,-68+(i%7)*2+Math.floor(i/42)*21]);
   if(!p)continue;
   const h=f*(9+8*(.5+.5*gust(i*17)))/p[2];
   if(!visible(p,h))continue;
   ctx.globalAlpha=.28+.13*Math.cos(i*13.4);
   ctx.drawImage(crowns[i%7],p[0]-h*.63,p[1]-h,h*1.26,h);
 }
 ctx.globalAlpha=1;
 // Atmospheric tree silhouettes, individual crown masses, distant branches.
 for(let i=0;i<trees.length;i++){
   const tr=trees[i],p=proj(tr.p),top=proj(add(tr.p,[0,tr.h,0]));
   if(!p||!top)continue;
   const h=Math.abs(top[1]-p[1]),w=h*(.47+.61*tr.tone);
   if(!visible(top,h))continue;
   ctx.globalAlpha=.78*Math.exp(-p[2]*.031);
   ctx.drawImage(crowns[i%crowns.length],p[0]-w*.87,p[1]-h*1.11,w*1.74,h*1.11);
 }
 ctx.globalAlpha=1;
}
function ground(){
 // Sorted, depth-scaled local detail, including real leaf textures and stone highlights.
 const items=[];for(const o of litter){const p=proj(o.p);if(o.type!=="soil"&&p&&visible(p,35)&&o.size*f/p[2]>2.7)items.push([o,p])}items.sort((a,b)=>b[1][2]-a[1][2]);
 for(const [o,p] of items){const k=f/p[2],r=Math.min(W*.28,o.size*k),flat=clamp(camera[1]/p[2],.13,.85);
   ctx.save();ctx.translate(p[0],p[1]);ctx.scale(1,flat);ctx.rotate(o.a);
   if(o.type==="stone"){
     ellipse(0,r*.12,r*.39,r*.27,"#190e0799");
     ellipse(0,0,r*.37,r*.25,o.shade>.5?"#5e5040":"#47392c");
     ellipse(-r*.09,-r*.09,r*.19,r*.08,"#bdac8566");
     ctx.restore();continue;
   }
   ellipse(r*.035,r*.12,r*.46,r*.89,"#160d0675");
   ctx.globalAlpha=.83;ctx.drawImage(o.tex,-r*.60,-r,r*1.2,r*2);ctx.restore();
 }
}
// Local bark microtexture mapped onto tapered branches.
const bark=makeCanvas(160,512),bc=bark.getContext("2d"),br=rng(509);
const bg=bc.createLinearGradient(0,0,160,0);bg.addColorStop(0,"#302b25");bg.addColorStop(.22,"#87765d");bg.addColorStop(.45,"#77644e");bg.addColorStop(.76,"#514436");bg.addColorStop(1,"#332c25");bc.fillStyle=bg;bc.fillRect(0,0,160,512);
for(let i=0;i<1100;i++){const x=br()*160,y=br()*512,l=3+br()*58;bc.beginPath();bc.moveTo(x,y);bc.bezierCurveTo(x+(br()-.5)*8,y+l*.32,x+(br()-.5)*5,y+l*.7,x+(br()-.5)*9,y+l);bc.strokeStyle=i%3?"rgba(29,23,19,.25)":"rgba(188,163,120,.21)";bc.lineWidth=.25+br()*1.8;bc.stroke()}
for(let i=0;i<1900;i++){bc.fillStyle=i%2?"#29251c24":"#d4c29a20";bc.fillRect(br()*160,br()*512,1+br()*2,1+br()*4)}
function drawBranch(o){
 const a=proj(bend(o.a)),b=proj(bend(o.b));if(!a||!b)return;
 const r=o.r*f/a[2],end=o.r*f/b[2]*(o.tip?.045:o.r>.14?.86:.61);
 const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
 if(l<.5||(!visible(a,r+l)&&!visible(b,end+l)))return;
 if(r<1.6){segment(a,b,r*1.6,"#392f24");return}
 const bow=Math.sin(o.a[1]*9+o.b[2]*8)*Math.min(l*.084,r*.72);
 ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(Math.atan2(dy,dx)-Math.PI/2);
 ctx.beginPath();ctx.moveTo(-r,0);
 // Irregular cambium and a flared collar where a limb meets its parent.
 function edge(side,j){
   const t=j/16,rad=mix(r,end,t),knot=gust(o.a[1]*8+t*7+side);
   const flare=.23*(1-t)**9+.087*knot*Math.sin(t*Math.PI);
   ctx.lineTo(side*rad*(1+flare)+2*bow*t*(1-t),l*t);
 }
 for(let j=1;j<=16;j++)edge(-1,j);
 ctx.bezierCurveTo(-end,l+end,end,l+end,end,l);
 for(let j=15;j>=0;j--)edge(1,j);
 ctx.bezierCurveTo(r,-r,-r,-r,-r,0);ctx.clip();
 const span=Math.max(r,end)+Math.abs(bow);
 if(o.a[1]<.5){
   // Fade the root collar into the trunk and bury its outer tip.
   const fade=ctx.createLinearGradient(0,-r,0,l+end);
   fade.addColorStop(0,"#26191100");fade.addColorStop(.46,"#392618");
   fade.addColorStop(1,o.tip?"#24160700":"#392618");
   ctx.fillStyle=fade;ctx.fillRect(-span,-r,2*span,l+r+end);
   ctx.globalAlpha=.36;
 }
 ctx.drawImage(bark,-span,-r,span*2,l+r+end);
 const light=ctx.createLinearGradient(-span,0,span,0);
 light.addColorStop(0,"#140e0bba");light.addColorStop(.55,"#24150959");light.addColorStop(1,"#eab16c38");
 ctx.fillStyle=light;ctx.fillRect(-span,-r,span*2,l+r+end);
 if(o.a[1]<.5){
   const damp=ctx.createLinearGradient(0,-r,0,l);
   damp.addColorStop(0,o.a[1]===0?"#160d08bc":"#20150842");
   damp.addColorStop(1,o.a[1]===0?"#1e170e00":"#1c1309ba");
   ctx.fillStyle=damp;ctx.fillRect(-span,-r,span*2,l+r+end);
 }
 ctx.restore();
}
function canopy(){
 const ordered=[];for(const o of branches){const p=proj(lerp(o.a,o.b,.5));if(p)ordered.push({depth:p[2],o,branch:true})}
 for(const o of foliage){const w=reduced.matches?0:wind(S.t,o.p[0],o.p[2]),p=proj(add(bend(o.p),[w*.035,Math.sin(S.t*1.9+o.phase)*.015,w*.02]));if(p&&visible(p,100))ordered.push({depth:p[2],o,p,w})}
 ordered.sort((a,b)=>b.depth-a.depth);
 for(const v of ordered){if(v.branch){drawBranch(v.o);continue}const {o,p,w}=v,k=f/p[2],r=o.size*k;if(r<1||r>W*.45)continue;const angle=o.a+w*.18;
 const base=proj(bend(o.stem));
 if(base)segment(base,[p[0]+Math.sin(angle)*r*.49,p[1]-Math.cos(angle)*r*.49],Math.max(.5,r*.021),"#514128");
 ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(angle);ctx.scale(.45+.44*Math.abs(Math.sin(o.phase+w)),1);ctx.globalAlpha=clamp(1-p[2]*.022,.47,.92);ctx.drawImage(o.tex,-r*.46,-r*.5,r*.92,r*1.48);ctx.restore()}
}
function leafPoint(u,v,a){const curl=flex(u,v);return proj(add(S.p,rot([(u-.5)*width,(.5-v)*height,curl],a)))}
const lit=makeCanvas(300,480),leafLight=lit.getContext("2d");
const backlight=leafLight.createRadialGradient(65,132,5,120,190,205);
backlight.addColorStop(0,"#fff9b4");backlight.addColorStop(1,"#e9972000");
function leaf(){
 const p=proj(S.p);if(!p)return;
 if(["attached","approach","farewell"].includes(S.phase)){
   segment(proj(bend(anchor)),leafPoint(.49,.035,S.a),Math.max(.7,f*.0028/p[2]),"#6d4624");
 }
 const sh=proj([S.p[0]+S.p[1]*.38,.003,S.p[2]+S.p[1]*.26]);
 if(sh&&visible(sh,100)){
   const r=f/sh[2]*width*(1+S.p[1]*.3);
   ctx.save();ctx.translate(sh[0],sh[1]);ctx.scale(1,.38);
   const shadow=ctx.createRadialGradient(0,0,0,0,0,r);
   shadow.addColorStop(0,"#110900db");shadow.addColorStop(1,"#11090000");
   ctx.fillStyle=shadow;ctx.globalAlpha=1/(1+S.p[1]*3);ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
 }
 let a=S.a;if(reduced.matches&&S.phase==="descent")a=[mix(.45,S.a[0],smooth((.55-S.p[1])/.35)),mix(.15,S.a[1],smooth((.55-S.p[1])/.35)),mix(-.16,S.a[2],smooth((.55-S.p[1])/.35))];
 // Texture is projected in narrow strips, giving a curved surface rather than a flat icon.
 const normal=rot([0,0,1],a),light=clamp(.74+.68*Math.abs(dot(normal,unit([-.4,.7,-.6]))),.75,1.22);
 ctx.save();
 // Composite the full lamina once. Applying a CSS filter to every
 // individual projected strip forces dozens of intermediate surfaces.
 const transmission=clamp(-dot(normal,unit([-.4,.7,-.6])),0,1);
 leafLight.clearRect(0,0,300,480);
 leafLight.drawImage(hero,0,0);
 leafLight.globalCompositeOperation="source-atop";
 leafLight.fillStyle=light<1?"#3d1c09":"#ffcf63";
 leafLight.globalAlpha=Math.abs(1-light)*.82;
 leafLight.fillRect(0,0,300,480);
 leafLight.globalAlpha=transmission*.29;
 leafLight.fillStyle=backlight;leafLight.fillRect(0,0,300,480);
 leafLight.globalAlpha=1;leafLight.globalCompositeOperation="source-over";
 // Project both halves independently so the midrib and rolled edges have different normals.
 for(let j=0;j<20;j++)for(let side=0;side<2;side++){
 const v=j/20,v2=Math.min(1,(j+1)/20+.0016),u=side*.5;
 const a0=leafPoint(u,v,a),b=leafPoint(u+.5,v,a),c=leafPoint(u,v2,a);if(!a0||!b||!c)continue;const dy=hero.height*(v2-v);ctx.save();ctx.setTransform(2*(b[0]-a0[0])/hero.width,2*(b[1]-a0[1])/hero.width,(c[0]-a0[0])/dy,(c[1]-a0[1])/dy,a0[0],a0[1]);ctx.drawImage(lit,u*hero.width,v*hero.height,hero.width*.5,dy,0,0,hero.width*.5+.7,dy);ctx.restore()}
 ctx.restore();
}
return function paint(){sky();ground();canopy();leaf();ctx.fillStyle=ctx.createPattern(grain,"repeat");ctx.globalAlpha=.23;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
}
const forest=farewellRenderer();
let fallback=null;
function render(){
 syncText();basis();
 let angle=S.a;
 if(reduced.matches&&S.phase==="descent")angle=lerp([.45,.12,-.15],S.a,smooth((.62-S.p[1])/.38));
 const image=forest?.draw(W,H,f,centerX,centerY,camera,R,U,F,S,angle,sub(bend(anchor),anchor),reduced.matches?0:1);
 canvas.dataset.renderer=image?"webgl2":"canvas";
 if(image)ctx.drawImage(image,0,0,W,H);
 else (fallback??=canvasWoodland())();
}
const STEP=1/120;
function loop(now){if(!active)return;const dt=last?Math.min(.10,Math.max(0,(now-last)/1000)):0;SheerzisteStudio.budget(dt);last=now;acc+=dt;while(acc>=STEP){simulate(STEP);acc-=STEP}resize();render();if(previewPending){previewPending=false;preview()}raf=requestAnimationFrame(loop)}
function preview(){if(!active)return;const p=makeCanvas(440,440),g=p.getContext("2d"),side=Math.min(W,H);g.drawImage(canvas,clamp(centerX-side/2,0,W-side),clamp(centerY-side/2,0,H-side),side,side,0,0,440,440);SheerzisteStudio.publishPreview(p)}
reset();resize();render();
SheerzisteStudio.register({open(){if(active)return;active=true;bounds=null;last=0;previewPending=true;emit("activation");raf=requestAnimationFrame(loop)},close(){if(!active)return;active=false;cancelAnimationFrame(raf);raf=0;last=0;interrupt();emit("deactivation")},interrupt,setLanguage,setObstructed(value){blocked=!!value;air.disabled=blocked;replay.disabled=blocked;if(blocked)interrupt()},preview(){previewPending=true}});
})();
