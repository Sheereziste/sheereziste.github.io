// Frame 003 — Becoming Clear. Independent cinematic scene, canonical Frame 001 presentation.
// No network, recordings, external textures or dependencies.
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const canvas=$("atmosphere"),ctx=canvas.getContext("2d",{alpha:false});
  const sky=document.createElement("canvas"),sc=sky.getContext("2d",{alpha:false});
  let cinema=null,cinemaAttempted=false;
  const previewCanvas=document.createElement("canvas");previewCanvas.width=previewCanvas.height=440;
  const touch=$("cloud-touch"),one=$("fragment-one"),two=$("fragment-two");
  const hint=$("journey-hint"),announcement=$("announcement"),sound=$("living-sound"),poem=$("emerging-poem"),lines=$("poem-lines"),scene=canvas.parentElement;
  let blocked=false, audio=null, enabled=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const words={
    en:{first:"Like dark clouds, I rain",second:"until I become clear.",touch:"Touch the cloud.",release:"Let the rain fall.",pause:"Pause",resume:"Resume"},
    fa:{first:"چو ابرهای تیره می بارم",second:"تا زلال شوم",touch:"ابر را لمس کن.",release:"بگذار باران ببارد.",pause:"مکث",resume:"ادامه"}
  };
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
  function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  const SIZE=256,MASK=255,random=rng(317023),noise=new Float32Array(SIZE*SIZE);
  for(let i=0;i<noise.length;i++)noise[i]=random();
  function sample(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=iy&MASK,b=(iy+1)&MASK;
    return mix(mix(noise[a*SIZE+(ix&MASK)],noise[a*SIZE+((ix+1)&MASK)],u),
      mix(noise[b*SIZE+(ix&MASK)],noise[b*SIZE+((ix+1)&MASK)],u),v);
  }
  // Multiscale density field, cached once. Warped coordinates are sampled
  // at three optical depths.
  const tex=new Float32Array(SIZE*SIZE);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    let f=0,amp=.52,freq=1/16;
    for(let i=0;i<5;i++){f+=amp*sample(x*freq+19*i,y*freq+31*i);amp*=.5;freq*=2;}
    tex[y*SIZE+x]=f;
  }
  function field(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;
    const a=iy&MASK,b=(iy+1)&MASK;
    return mix(mix(tex[a*SIZE+(ix&MASK)],tex[a*SIZE+((ix+1)&MASK)],u),
      mix(tex[b*SIZE+(ix&MASK)],tex[b*SIZE+((ix+1)&MASK)],u),v);
  }
  let s,lang="en",active=false,raf=0,last=null,W=1,H=1,horizon=.56;
  let pixels=null,dirty=true,lastSky=-Infinity,rand,drops=[],ripples=[],spawn=0,previewPending=true;
  let camera={scale:1,x:0,y:0,angle:0};
  let pointer=null,key=null,gesture=false,previousHint="",lowMotion=reduced.matches;
  // Monotonic moisture budget. Visual quality does not alter this state.
  function fresh(){return {t:0,age:0,moisture:1,rain:0,roughness:.08,
    begun:false,first:false,second:false,firstAlpha:0,secondAlpha:0,
    sustained:false,released:false,clarifying:false,completed:false,held:0,x:.5,y:.36};}
  function emit(name){document.dispatchEvent(new CustomEvent("sheerziste:frame003:"+name,
    {detail:{frame:3,language:lang,time:s.t,moisture:s.moisture}}));}
  function reveal(n){
    const el=n===1?one:two;el.hidden=false;el.setAttribute("aria-hidden","false");
    announcement.textContent=n===1?words[lang].first:words[lang].first+" "+words[lang].second;
    emit(n===1?"first-fragment":"final-fragment");
  }
  let lastTextState="";
  function syncText(){
    // Only the fades vary continuously. Keep the live region quiet between reveals.
    const state=lang+":"+s.first+":"+s.second+":"+s.completed;
    if(state!==lastTextState){
      lastTextState=state;
      if(one.textContent!==words[lang].first)one.textContent=words[lang].first;
      if(two.textContent!==words[lang].second)two.textContent=words[lang].second;
      one.hidden=!s.first;two.hidden=!s.second;
      one.setAttribute("aria-hidden",String(!s.first));two.setAttribute("aria-hidden",String(!s.second));
      poem.dataset.progress=String(Number(s.first)+Number(s.second));
      lines.lang=lang;lines.dir=lang==="fa"?"rtl":"ltr";
      $("living-poem").classList.toggle("poem-complete",s.completed);
    }
    one.style.opacity=lowMotion?Number(s.first):s.firstAlpha;
    two.style.opacity=lowMotion?Number(s.second):s.secondAlpha;
    const instruction=!s.begun?words[lang].touch:(!s.second&&s.age>5.5&&s.moisture>.2?words[lang].release:"");
    if(instruction!==previousHint){hint.textContent=instruction;previousHint=instruction;}
  }
  function begin(x,y){
    if(!active||blocked||s.completed)return;
    s.x=clamp(x,.12,.88);s.y=clamp(y,.15,.55);gesture=true;
    if(!s.begun){s.begun=true;emit("first-interaction");}
  }
  function release(){
    if(!gesture)return;gesture=false;
    if(s.begun&&!s.completed){s.released=true;emit("gesture-release");}
  }
  function interrupt(){
    if(pointer!==null&&touch.hasPointerCapture?.(pointer)){
      try{touch.releasePointerCapture(pointer);}catch{}
    }
    pointer=null;key=null;release();
  }
  function advance(dt){
    s.t+=dt;if(!s.begun)return;
    s.age+=dt;if(gesture)s.held+=dt;
    const onset=smooth(.3,3,s.age),available=smooth(.06,.48,s.moisture);
    // Expression accelerates precipitation; autonomous rainfall persists.
    const target=onset*available*(gesture?.94:.72)*(1+.035*Math.sin(s.age*.74));
    const prior=s.rain;s.rain=mix(s.rain,target,1-Math.exp(-dt*1.35));
    if(prior<.08&&s.rain>=.08&&!s.rainStarted){s.rainStarted=true;emit("rainfall-onset");}
    s.moisture=Math.max(.06,s.moisture-dt*.087*s.rain);
    s.roughness=mix(s.roughness,.075+s.rain*.83,1-Math.exp(-dt*.58));
    if(!s.first&&s.age>=3.3&&s.rain>.18){s.first=true;reveal(1);}
    if(s.first)s.firstAlpha=clamp(s.firstAlpha+dt/2.6);
    if(!s.sustained&&s.age>6&&s.rain>.2){s.sustained=true;emit("sustained-rainfall");}
    if(!s.clarifying&&s.moisture<.64){s.clarifying=true;emit("clarification");}
    if(!s.second&&s.moisture<.23&&s.firstAlpha===1){s.second=true;reveal(2);}
    if(s.second)s.secondAlpha=clamp(s.secondAlpha+dt/4.2);
    if(s.secondAlpha===1&&!s.completed){s.completed=true;interrupt();emit("poem-complete");}
  }
  function resize(){
    const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2600000/Math.max(1,b.width*b.height)));
    W=Math.max(1,Math.round(b.width*d));H=Math.max(1,Math.round(b.height*d));
    if(canvas.width===W&&canvas.height===H&&pixels)return;
    canvas.width=W;canvas.height=H;horizon=W/H<.8?.57:.56;
    sky.width=Math.min(480,Math.max(190,Math.round(W*.40)));
    sky.height=Math.min(290,Math.max(110,Math.round(sky.width*H/W*horizon)));
    if(sc)pixels=sc.createImageData(sky.width,sky.height);dirty=true;
    if(active)draw(0,true);
  }
  // Lightweight optical-depth approximation for systems without WebGL.
  // Distinct billows, shadowing and warm horizon illumination remain in fallback.
  function skyImage(){
    const w=sky.width,h=sky.height,data=pixels.data;
    const clear=smooth(.96,.10,s.moisture),t=s.t*(lowMotion?.05:1);
    const aspect=clamp(W/H,.55,2.2),cx=.47+.009*Math.sin(t*.065);
    const bell=(x,y,a,b,rx,ry)=>1-Math.hypot((x-a)/rx,(y-b)/ry);
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
      const x=i/(w-1),y=j/(h-1),hl=Math.pow(y,2.1),glow=Math.exp(-((x-.77)**2*5+(y-.91)**2*5));
      let r=mix(35,65,clear)+hl*mix(88,117,clear)+glow*mix(17,29,clear);
      let g=mix(48,100,clear)+hl*mix(80,85,clear)+glow*mix(13,23,clear);
      let b=mix(64,132,clear)+hl*mix(68,45,clear)+glow*mix(10,12,clear);
      const ax=(x-cx)*Math.max(.92,aspect*.87);
      const wx=(field(x*112+t*.33,y*90+27)-.48)*.24;
      const wy=(field(x*149+43,y*127-t*.23)-.48)*.23;
      const lx=ax+wx,ly=y+wy;
      const lobes=Math.max(bell(lx,ly,-.12,.47,.72,.39),
        bell(lx,ly,-.37,.30,.34,.36),bell(lx,ly,-.03,.22,.35,.37),
        bell(lx,ly,.23,.33,.32,.34),bell(lx,ly,.50,.49,.33,.25));
      for(let layer=0;layer<4;layer++){
        const z=layer/3;
        const u=(x+wx*.7)*mix(112,201,z)+t*(.47+z*.44+.48*(1-y))+z*59;
        const v=(y+wy*.8)*mix(95,154,z)-t*(.14+z*.12)+z*43;
        const f=field(u,v)*.74+sample(u*.19+9,v*.19+8)*.16+sample(u*.51,v*.51)*.10;
        const local=Math.exp(-((x-s.x)**2*14+(y-s.y)**2*8));
        const shape=lobes+(f-.48)*.92-Math.abs(z-.49)*.16-clear*(.38+local*.26+glow*.21);
        const d=clamp(shape*3.4)*mix(.91,.42,clear);
        const shadow=clamp((f-field(u+4,v-6))*3.9+.43);
        const light=clamp(.17+clamp(1-d)*.27+shadow*.33+(1-y)*.16+glow*.13+clear*.09);
        const op=1-Math.exp(-d*.95);
        r=mix(r,mix(18,156,light)+clear*31,op);
        g=mix(g,mix(27,163,light)+clear*27,op);
        b=mix(b,mix(38,171,light)+clear*19,op);
      }
      const veil=s.rain*Math.exp(-(((x-s.x)*2.5)**2))*smooth(.45,.97,y)*(.26+.74*sample(x*61+t*.18,y*3));
      r=mix(r,109,veil*.36);g=mix(g,124,veil*.36);b=mix(b,136,veil*.36);
      const silver=glow*(.35+.65*clear)*smooth(.51,.89,y);
      const shaft=sample((x-.77)/(y+.2)*64+t*.28,42)*silver;
      r+=silver*39+shaft*35;g+=silver*22+shaft*26;b+=shaft*13;
      const grain=(sample(i*1.1+83,j*1.1+179)-.5)*2.1,vignette=1-.12*Math.pow(Math.abs(x-.5)*2,2);
      data[k]=r*vignette+grain;data[k+1]=g*vignette+grain;data[k+2]=b*vignette+grain;data[k+3]=255;
    }
    sc.putImageData(pixels,0,0);
  }
  function land(y0,clarity){
    ctx.save();ctx.globalAlpha=mix(.19,.62,clarity);
    for(let l=0;l<3;l++){
      ctx.fillStyle=["#829198","#536a72","#334951"][l];ctx.beginPath();ctx.moveTo(0,y0);
      for(let i=0;i<=100;i++){
        const x=i/100,edge=Math.pow(Math.abs(x-.55)*1.7,1.35);
        const n=sample(x*8+23+l*13,45+l*6)*.58+sample(x*23+1,l*6)*.32+sample(x*73+11,l*6)*.10;
        ctx.lineTo(x*W,y0-H*(.003+edge*(.16-l*.035)*n));
      }
      ctx.lineTo(W,y0);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  const sea=document.createElement("canvas"),seaContext=sea.getContext("2d");
  let seaPixels=null,lastSea=-Infinity;
  function water(y0,clarity){
    const h=H-y0,t=s.t*(lowMotion?.08:1),r=s.roughness;
    ctx.fillStyle="#233d4a";ctx.fillRect(0,y0,W,h);ctx.save();ctx.globalAlpha=mix(.65,.94,clarity);
    // Use a continuous, perspective-projected slope field for sky reflection.
    const w=Math.min(W,560),rows=Math.min(240,h);
    if(!seaPixels||w!==sea.width||rows!==sea.height){
      sea.width=w;sea.height=rows;seaPixels=seaContext.createImageData(w,rows);lastSea=-Infinity;
    }
    if(t<lastSea||t-lastSea>1/30){
      lastSea=t;
      const data=seaPixels.data,source=pixels.data;
      for(let j=0,k=0;j<rows;j++){
        const p=j/rows,z=1/(.21+p),a=z*12-t*.66,b=z*43+t*1.04;
        for(let i=0;i<w;i++,k+=4){
          const u=i/w,x=u*z*W/H;
          const slope=(sample(x*3.6,a)-.5)*.81+(sample(x*9,b)-.5)*.42+(sample(x*26,b*2.7+t)-.5)*.23;
          const v=clamp(p*.94+slope*(.31+r*.18)*(.27+p));
          const q=4*(Math.floor((1-v)*(sky.height-1))*sky.width+Math.floor(clamp(u+slope*.04)*(sky.width-1)));
          const spec=Math.max(0,1-Math.abs(slope-.2)*10)**3;
          const reflection=spec*(12+92*Math.max(0,1-Math.abs(u-.77)*5))*(1-p*.45);
          const light=.9+slope*.43;
          data[k]=source[q]*light+reflection;data[k+1]=source[q+1]*light+reflection*.9;
          data[k+2]=source[q+2]*light+reflection*.7;data[k+3]=255;
        }
      }
      seaContext.putImageData(seaPixels,0,0);
    }
    ctx.drawImage(sea,0,y0,W,h);
    ctx.restore();
    const g=ctx.createLinearGradient(0,y0,0,H);
    g.addColorStop(0,"rgba(125,149,159,.14)");g.addColorStop(.38,"rgba(20,40,52,.24)");g.addColorStop(1,"rgba(10,26,36,.58)");
    ctx.fillStyle=g;ctx.fillRect(0,y0,W,h);
    ctx.lineWidth=Math.max(.5,W/1600);
    for(let i=0;i<240;i++){
      const p=(i*.61803398875)%1,x=((i*.754877666+t*.003*(i%3+1))%1)*W;
      const yy=y0+p*p*h,len=W*(.002+p*.036)*(.35+sample(i*.23,18));
      const a=(.026+.13*p)*(.5+.5*Math.sin(i*2.7+t*.75))*(1-r*.35);
      ctx.strokeStyle="rgba(178,202,210,"+a+")";ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+len,yy+len*.015);ctx.stroke();
    }
    const mist=ctx.createLinearGradient(0,y0-H*.04,0,y0+H*.07);
    mist.addColorStop(0,"rgba(173,190,195,0)");mist.addColorStop(.45,"rgba(159,180,185,"+(.045+s.rain*.12)+")");mist.addColorStop(1,"rgba(173,190,195,0)");
    ctx.fillStyle=mist;ctx.fillRect(0,y0-H*.04,W,H*.11);
  }
  const pool=[],rings=[];
  function particles(dt,gpu){
    const limit=lowMotion?50:770;
    const gust=sample(s.t*.21,51.25)-.5;
    const width=W/H;
    spawn+=dt*s.rain*(lowMotion?17:710)*clamp(width,.61,1.4);
    while(spawn>=1&&drops.length<limit){
      spawn--;
      const z=rand()**1.64,x=rand()<.52?rand():s.x+(rand()+rand()-1)*.52;
      if(x<-.07||x>1.08||sample(x*6+s.t*.19,z*2)<.18)continue;
      const d=pool.pop()||{};
      d.x=x;d.y=rand()*.32-.21;d.z=z;
      d.depth=.019+.96*z**1.48;
      d.impact=horizon+d.depth*(1-horizon);
      // Terminal speed varies with drop size, projected speed with range.
      d.speed=(4.8+rand()*4.1)*(.081+.24*z);
      d.v=d.speed*.82;d.phase=rand()*6.28;
      drops.push(d);
    }
    spawn=Math.min(1,spawn);
    ctx.save();ctx.lineCap="round";
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i],z=d.z;
      const wind=(.071+.073*gust+.044*sample(d.x*3+s.t*.61,d.y*2+d.phase))*d.v/width;
      d.v+=(d.speed-d.v)*(1-Math.exp(-dt*5.1));d.y+=d.v*dt;d.x+=wind*dt;
      if(d.y>=d.impact){
        if(ripples.length<(lowMotion?25:320)){
          const p=rings.pop()||{};
          p.x=d.x;p.y=d.impact;p.depth=d.depth;p.z=z;p.t=0;p.phase=d.phase;ripples.push(p);
        }
        pool.push(d);drops[i]=drops.at(-1);drops.pop();continue;
      }
      if(d.y<0)continue;
      const shutter=(lowMotion?.005:.012+.009*z)*(.72+.28*Math.sin(d.phase)**2);
      const x=d.x*W,y=d.y*H;
      ctx.globalAlpha=(.032+.24*z*z)*(lowMotion?.48:1);
      ctx.strokeStyle="#dbe5e8";ctx.lineWidth=Math.max(.43,(.34+1.18*z*z)*H/818);
      ctx.beginPath();ctx.moveTo(x-wind*W*shutter,y-H*d.v*shutter);ctx.lineTo(x,y);ctx.stroke();
      if(z>.71&&!lowMotion){ctx.lineWidth*=3.7;ctx.globalAlpha*=.16;ctx.stroke()}
    }
    for(let i=ripples.length-1;i>=0;i--){
      const p=ripples[i];p.t+=dt;
      if(p.t>1.48){rings.push(p);ripples[i]=ripples.at(-1);ripples.pop();continue}
      const x=p.x*W,y=p.y*H;
      if(!gpu){
        const rad=W*.026*Math.sqrt(p.t)*(.22+p.depth);
        ctx.strokeStyle="#c6d9db";ctx.lineWidth=.75;ctx.globalAlpha=.23*(1-p.t/1.48);
        ctx.beginPath();ctx.ellipse(x,y,rad,rad*(.11+p.depth*.27),0,.1,4.52);ctx.stroke();
      }
      if(p.t<.214&&p.z>.43&&!lowMotion){
        const q=p.t/.214;
        ctx.fillStyle="#dbe8ed";ctx.globalAlpha=.58*(1-q)*p.z;
        for(let j=0;j<4;j++){
          const speed=.32+.68*Math.sin(j*78+p.phase)**2;
          const sx=x+(j-1.42)*q*speed*H*.011;
          const sy=y-H*.046*speed*p.z*q*(1-q);
          ctx.beginPath();ctx.ellipse(sx,sy,.34+p.z*.59,.54+Math.abs(.5-q)*2.34,0,0,Math.PI*2);ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  // Continuous camera-operator movement. The long-lens shot opens gradually
  // as the cloud releases its burden, never on a hard cut.
  function cameraAt(t,moisture,w,h,still){
    if(still)return {scale:1,x:0,y:0,angle:0};
    const clear=smooth(.97,.14,moisture),weather=1-clear*.64;
    const drift=x=>{const i=Math.floor(x),s=x-i;return mix(Math.sin(i*233.7),Math.sin((i+1)*233.7),s*s*(3-2*s))};
    const angle=(.0007*Math.sin(t*.48+Math.sin(t*.39))+Math.sin(t*.17+.8)*.0019+Math.sin(t*.43+.4)*.00095+Math.sin(t*1.07)*.00028)*weather;
    const x=w*(.013*drift(t*.21+.4)+.0045*Math.sin(t*.37+1)+.0011*Math.sin(t*.89))*weather;
    const y=h*(.009*drift(t*.18+1.6)+.0027*Math.sin(t*.59)+.0007*Math.sin(t*1.13))*weather;
    const safe=1+2*Math.max(Math.abs(x)/w,Math.abs(y)/h)+Math.abs(angle)*Math.max(w/h,h/w)+.014;
    return {scale:Math.max(safe,mix(1.063,1.049,clear)),x,y,angle};
  }
  function draw(dt,force=false){
    if(!ctx||!sc||!pixels||W<2||H<2)return;
    const start=performance.now();
    camera=cameraAt(s.t,s.moisture,W,H,lowMotion);
    ctx.save();ctx.translate(W/2+camera.x,H/2+camera.y);ctx.rotate(camera.angle);ctx.scale(camera.scale,camera.scale);ctx.translate(-W/2,-H/2);
    let gpu=null;
    if(cinema)gpu=cinema.draw(s,W,H,horizon,lowMotion,force,ripples);
    if(gpu){
      ctx.drawImage(gpu,0,0,W,H);
      cinema.observeCost(Math.max(performance.now()-start,dt*1000));
      canvas.dataset.renderer="volumetric-webgl";
      canvas.dataset.passes=gpu.dataset.passes;
    }else{
      canvas.dataset.passes="canvas";
      if(dirty||force||s.t-lastSky>(lowMotion?.32:.14)){skyImage();lastSky=s.t;dirty=false;}
      const y0=Math.round(H*horizon),clarity=smooth(.96,.10,s.moisture);
      ctx.drawImage(sky,0,0,W,y0);water(y0,clarity);land(y0,clarity);
      canvas.dataset.renderer="canvas-fallback";
    }
    // Gusts roughen the surface in patches. Finite, staggered crests
    // are shared between the GPU and CPU paths at full display resolution.
    const time=lowMotion?0:s.t;
    ctx.save();ctx.lineCap="round";
    if(!gpu)for(let i=0;i<450;i++){
      const p=((i*.618034)%1)**2,x=(i*.37331)%1;
      const phase=i*3.71+time*(.8+p*.81);
      const y=(horizon+p*(1-horizon))*H,xx=W*x;
      const strength=sample(x*21+time*.34,p*59-time*.28);
      const span=(.002+.027*p)*W*(.55+strength);
      const flicker=Math.max(0,Math.sin(phase))**3;
      const warmth=Math.exp(-((x-.77)**2)*47);
      ctx.globalAlpha=(.025+.17*strength*flicker+warmth*flicker*.26)*(.44+.56*p);
      ctx.strokeStyle=i%3===0?"#021522":warmth>.45?"#ffeac9":"#c3d9df";
      ctx.lineWidth=.45+1.5*p*strength;
      const yy=y+Math.sin(phase)*p*H*.004;
      ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+span*.42,yy-p*2,xx+span,yy+Math.sin(phase)*p);ctx.stroke();
    }
    ctx.restore();particles(dt,!!gpu);ctx.restore();
    // Optical vignette is screen-fixed, like a lens, not painted into the scene.
    const g=ctx.createRadialGradient(W*.51,H*.43,H*.15,W*.51,H*.43,Math.max(W,H)*.72);
    g.addColorStop(0,"rgba(4,12,19,0)");g.addColorStop(1,"rgba(4,12,19,.24)");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    if(previewPending&&active&&W>20&&H>20){
      const p=previewCanvas.getContext("2d"),side=Math.min(W,H);
      p.drawImage(canvas,(W-side)/2,(H-side)/2,side,side,0,0,440,440);
      SheerzisteStudio.publishPreview(previewCanvas);previewPending=false;
    }
  }
  function tick(now){
    raf=0;if(!active)return;
    const dt=last===null?0:Math.min(2,Math.max(0,(now-last)/1000));
    last=now;
    // Integrate narrative time in stable small steps, independent of GPU cadence.
    let remaining=dt;while(remaining>1e-8){const step=Math.min(.05,remaining);advance(step);remaining-=step;}
    syncText();updateAudio();draw(Math.min(dt,.12));
    if(active)raf=requestAnimationFrame(tick);
  }
  function schedule(){if(active&&!raf){last=null;raf=requestAnimationFrame(tick);}}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;}
  function reset(){
    interrupt();s=fresh();rand=rng(81003);drops=[];ripples=[];spawn=0;
    previousHint="";announcement.textContent="";dirty=true;lastSky=-Infinity;previewPending=true;
    syncText();if(active){draw(0,true);schedule();}
  }
  function setLanguage(value){
    lang=value==="fa"?"fa":"en";syncText();syncSoundLabel();
    requestAnimationFrame(()=>{if(active)resize();});
    announcement.textContent=s.second?words[lang].first+" "+words[lang].second:s.first?words[lang].first:"";
  }
  function position(e){const b=canvas.getBoundingClientRect(),dx=(e.clientX-b.left)*W/Math.max(1,b.width)-W/2-camera.x,dy=(e.clientY-b.top)*H/Math.max(1,b.height)-H/2-camera.y;const c=Math.cos(camera.angle),q=Math.sin(camera.angle);return [(c*dx+q*dy)/camera.scale/W+.5,(-q*dx+c*dy)/camera.scale/H+.5];}
  touch.addEventListener("pointerdown",e=>{
    if(pointer!==null||e.button!==0||blocked||!active||s.completed)return;
    pointer=e.pointerId;touch.setPointerCapture?.(pointer);begin(...position(e));e.preventDefault();
  });
  touch.addEventListener("pointermove",e=>{
    if(e.pointerId===pointer&&gesture){const [x,y]=position(e);s.x=clamp(x,.12,.88);s.y=clamp(y,.15,.55);}
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])touch.addEventListener(type,e=>{
    if(e.pointerId===pointer){pointer=null;release();}
  });
  touch.addEventListener("keydown",e=>{
    if(![" ","Enter"].includes(e.key))return;e.preventDefault();
    if(!e.repeat&&key===null&&!gesture){key=e.key;begin(.5,.36);}
  });
  touch.addEventListener("keyup",e=>{if(e.key===key){e.preventDefault();key=null;release();}});
  touch.addEventListener("blur",()=>{if(key!==null){key=null;release();}});
  touch.addEventListener("click",e=>{if(e.detail===0&&key===null&&!s.begun){begin(.5,.36);release();}});
  // Match Frame 001's replay and sound icon controls. Rain ambience is
  // synthesized locally (not a recording or music) and starts only by opt-in.
  function syncSoundLabel(){
    const available=!!(window.AudioContext||window.webkitAudioContext);
    const en=available?(enabled?"Mute sound":"Enable sound"):"Sound unavailable";
    const fa=available?(enabled?"قطع صدا":"فعال کردن صدا"):"صدا در دسترس نیست";
    sound.dataset.labelEn=en;sound.dataset.labelFa=fa;
    sound.setAttribute("aria-label",lang==="fa"?fa:en);
    sound.setAttribute("aria-pressed",String(enabled));
    sound.setAttribute("aria-disabled",String(!available));
  }
  function ensureAudio(){
    if(audio)return audio;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    const ac=new AC(),buffer=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=buffer.getChannelData(0),r=rng(7743);
    let pink=0,brown=0;for(let i=0;i<data.length;i++){const white=r()*2-1;pink=.92*pink+.08*white;brown=.988*brown+.012*white;data[i]=white*.23+pink*.60+brown*.23;}
    // A gentle crossfade at the seam keeps the wind/rain loop inaudible.
    const n=Math.min(2048,Math.floor(data.length/8));for(let i=0;i<n;i++){const f=i/n;data[i]=data[i]*f+data[data.length-n+i]*(1-f);}
    const source=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),gain=ac.createGain();
    source.buffer=buffer;source.loop=true;hp.type="highpass";hp.frequency.value=95;lp.type="lowpass";lp.frequency.value=2600;gain.gain.value=0;
    source.connect(hp);hp.connect(lp);lp.connect(gain);gain.connect(ac.destination);source.start();
    audio={ac,gain,lp};return audio;
  }
  function updateAudio(){
    if(!audio)return;
    const a=audio.ac,t=a.currentTime,target=(enabled&&active&&!blocked)?(.008+s.rain*.073):0;
    a&&audio.gain.gain.setTargetAtTime(target,t,.24);
    audio.lp.frequency.setTargetAtTime(1250+s.rain*2650,t,.35);
  }
  function silence(){if(audio){updateAudio();audio.ac.suspend().catch(()=>{});}}
  sound.addEventListener("click",async()=>{
    if(!active||blocked||sound.getAttribute("aria-disabled")==="true")return;
    if(enabled){enabled=false;syncSoundLabel();silence();return;}
    try{const a=ensureAudio();if(!a)return;await a.ac.resume();if(!active||blocked||document.hidden){a.ac.suspend().catch(()=>{});return;}enabled=true;syncSoundLabel();updateAudio();}
    catch{enabled=false;syncSoundLabel();}
  });
  $("living-reset").addEventListener("click",()=>{reset();emit("replay");});
  $("journey-access").addEventListener("click",()=>{if(active&&!blocked&&!s.begun){begin(.5,.36);release();}});
  function updateReadingOverflow(){
    const overflow=s.first&&poem.scrollHeight>poem.clientHeight+1;
    poem.dataset.overflow=String(overflow);
    if(overflow)poem.tabIndex=0;else poem.removeAttribute("tabindex");
  }
  const readingResize=new ResizeObserver(updateReadingOverflow);readingResize.observe(poem);
  const sceneResize=new ResizeObserver(resize);sceneResize.observe(scene);
  reduced.addEventListener?.("change",()=>{lowMotion=reduced.matches;dirty=true;if(active)draw(0,true);});
  window.addEventListener("resize",resize);
  document.fonts.ready.then(()=>{if(active)resize();updateReadingOverflow();});
  reset();resize();syncSoundLabel();
  SheerzisteStudio.register({
    open(){if(active)return;active=true;if(!cinemaAttempted){cinemaAttempted=true;cinema=globalThis.createFrame003Cinema?.()||null;}resize();emit("activation");if(enabled&&audio)audio.ac.resume().catch(()=>{});draw(0,true);schedule();},
    close(){if(!active)return;interrupt();active=false;stop();silence();emit("deactivation");},
    interrupt,setLanguage,
    setObstructed(value){blocked=!!value;if(blocked)interrupt();updateAudio();},
    preview(){previewPending=true;schedule();}
  });
})();
