// Shared child-side lifecycle. Classic scripts and postMessage work without
// fetch, ES modules or cross-frame DOM access (including local file previews).
(() => {
  "use strict";
  const embedded=window.parent!==window;
  const id=Number(document.body.dataset.frameId);
  const slot=(globalThis.SheerzisteSlots||[]).find(s=>s.id===id);
  const root=document.documentElement;
  root.dataset.embedded=String(embedded);
  let language="en", active=!embedded, artwork=null, running=false, obstructed=false;
  const send=type=>{if(embedded)window.parent.postMessage({channel:"sheerziste-studio-v1",id,type},"*");};
  // Reflow after a translated hint wraps, fonts settle or the device rotates.
  const caption=document.querySelector(".living-caption");
  const panel=document.getElementById("emerging-poem");
  if(caption && panel && typeof ResizeObserver==="function"){
    const layout=new ResizeObserver(()=>{
      const top=Math.round(caption.getBoundingClientRect().top);
      root.style.setProperty("--caption-top",top+"px");
      const overflow=panel.dataset.progress!=="0" && panel.scrollHeight>panel.clientHeight+1;
      panel.dataset.overflow=String(overflow);
      if(overflow)panel.tabIndex=0;
      else panel.removeAttribute("tabindex");
    });
    for(const node of [root,caption,panel,document.getElementById("poem-lines")])
      if(node)layout.observe(node);
  }
  // One small readback per exposure check. Sample actual text runs, excluding
  // unused paragraph width, so a nearby highlight doesn't recolour a verse.
  const scene=document.querySelector("canvas");
  const probe=document.createElement("canvas");
  probe.width=160;probe.height=96;
  const meter=probe.getContext("2d",{willReadFrequently:true});
  let exposure=new WeakMap();
  const run=document.createRange();
  function resetExposure(){exposure=new WeakMap();}
  window.addEventListener("resize",resetExposure);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change",resetExposure);
  const linear=Float32Array.from({length:256},(_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4);
  // Custom highlights colour existing text ranges without mutating a live region.
  const highlights=globalThis.CSS?.highlights;
  const palettes=new Map();
  const words=new WeakMap();
  if(highlights && typeof Highlight==="function"){
    for(const name of ["ink","ivory","ink-edge","ivory-edge"]){
      const paint=new Highlight();
      highlights.set("studio-"+name,paint);
      palettes.set(name,paint);
    }
  }
  function wordRanges(element){
    const ranges=[];
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const text=walker.currentNode;
      let entry=words.get(text);
      if(!entry || entry.value!==text.data){
        entry={value:text.data,ranges:[]};
        for(const match of text.data.matchAll(/\S+/gu)){
          const range=document.createRange();
          range.setStart(text,match.index);
          range.setEnd(text,match.index+match[0].length);
          entry.ranges.push(range);
        }
        words.set(text,entry);
      }
      ranges.push(...entry.ranges);
    }
    return ranges;
  }
  let timer=0;
  function expose(){
    if(!running||!scene)return;
    timer=setTimeout(expose,650);
    const box=scene.getBoundingClientRect();
    if(!box.width||!box.height||!scene.width||!scene.height)return;
    meter.clearRect(0,0,160,96);
    meter.fillStyle=getComputedStyle(document.getElementById("living-poem")||document.body).backgroundColor;
    meter.fillRect(0,0,160,96);
    meter.drawImage(scene,0,0,160,96);
    const pixels=meter.getImageData(0,0,160,96).data;
    const sx=160/box.width,sy=96/box.height;
    for(const paint of palettes.values())paint.clear();
    for(const node of document.querySelectorAll("#poem-lines p,.living-caption strong,.living-caption .invitation,.living-actions button")){
      if(false && palettes.size && !node.matches("button")){
        for(const word of wordRanges(node)){
          const tone=measure(word,word.getClientRects());
          if(tone)palettes.get(tone.name+(tone.mixed?"-edge":"")).add(word);
        }
        continue;
      }
      run.selectNodeContents(node);
      const rects=node.matches("button")?[node.getBoundingClientRect()]:run.getClientRects();
      const tone=measure(node,rects);
      if(!tone)continue;
      if(node.dataset.tone!==tone.name)node.dataset.tone=tone.name;
      node.classList.toggle("varied",tone.mixed);
    }
    function measure(node,rects){
      let n=0,sum=0,squares=0;
      for(const r of rects){
        if(!r.width||!r.height)continue;
        const right=Math.min(160,(r.right-box.left)*sx),bottom=Math.min(96,(r.bottom-box.top)*sy);
        for(let y=Math.max(0,Math.floor((r.top-box.top)*sy));y<bottom;y++)
          for(let x=Math.max(0,Math.floor((r.left-box.left)*sx));x<right;x++){
            const i=(160*y+x)*4;
            if(!pixels[i+3])continue;
            const l=.2126*linear[pixels[i]]+.7152*linear[pixels[i+1]]+.0722*linear[pixels[i+2]];
            sum+=l;squares+=l*l;n++;
          }
      }
      if(!n)return;
      const mean=sum/n,prior=exposure.get(node);
      const level=prior?prior.level*.45+mean*.55:mean;
      const pale=level<(prior?(prior.pale ? .24 : .13):.18);
      const mixed=squares/n-mean*mean>.004||Math.abs(level-.18)<.075;
      exposure.set(node,{level,pale});
      return {name:pale?"ivory":"ink",mixed};
    }
  }

  // Adapt after sustained missed frames, with a much slower recovery.
  let resolution=1,slow=0,fast=0;
  function budget(seconds){
    if(seconds<=0||seconds>.5)return false;
    slow=seconds>.037?slow+1:Math.max(0,slow-2);
    fast=seconds<.021?fast+1:0;
    const next=slow>=24?Math.max(.7,resolution-.1):fast>=240?Math.min(1,resolution+.1):resolution;
    if(next===resolution)return false;
    resolution=next;slow=fast=0;return true;
  }
  function reconcile(){
    const next=active&&!document.hidden&&!!artwork;
    if(next===running)return;
    running=next;
    clearTimeout(timer);slow=fast=0;
    if(next){artwork.open?.();timer=setTimeout(expose,80);}
    else artwork?.close?.();
  }
  function setLanguage(value){
    const next=value==="fa"?"fa":"en";
    resetExposure();language=next;root.lang=next;root.dir=next==="fa"?"rtl":"ltr";
    for(const node of document.querySelectorAll("[data-en][data-fa]"))node.textContent=node.dataset[next];
    for(const node of document.querySelectorAll("[data-label-en][data-label-fa]"))node.setAttribute("aria-label",node.dataset[next==="fa"?"labelFa":"labelEn"]);
    const title=document.getElementById("studio-title");
    if(title&&slot)title.textContent=slot.title[next==="fa"?1:0];
    for(const code of ["en","fa"])document.getElementById("studio-"+code)?.setAttribute("aria-pressed",String(code===next));
    artwork?.setLanguage?.(next);
  }
  window.SheerzisteStudio=Object.freeze({
    register(instance){
      if(artwork)throw Error("Only one artwork may register per studio.");
      if(typeof instance?.open!=="function"||typeof instance?.close!=="function")throw Error("Frame requires open and close lifecycle methods.");
      artwork=instance;artwork.setLanguage?.(language);artwork.setObstructed?.(obstructed);reconcile();send("ready");
    },
    publishPreview(canvas){
      if(!embedded||canvas.width!==440||canvas.height!==440)return;
      try{const rgba=canvas.getContext("2d").getImageData(0,0,440,440).data;
        window.parent.postMessage({channel:"sheerziste-studio-v1",id,type:"preview",rgba},"*",[rgba.buffer]);}catch{}
    },
    budget,
    get resolution(){return resolution;},
    get language(){return language;},
    get active(){return running;}
  });
  document.getElementById("studio-en")?.addEventListener("click",()=>setLanguage("en"));
  document.getElementById("studio-fa")?.addEventListener("click",()=>setLanguage("fa"));
  window.addEventListener("message",e=>{
    if(!embedded||e.source!==window.parent)return;
    const m=e.data;if(m?.channel!=="sheerziste-studio-v1"||m.id!==id)return;
    if(m.type==="sync"){if(m.language!==language)setLanguage(m.language);active=m.active===true;obstructed=m.obstructed===true;artwork?.setObstructed?.(obstructed);reconcile();}
    else if(m.type==="preview-request"&&running)artwork?.preview?.();
    else if(m.type==="interrupt")artwork?.interrupt?.();
  });
  document.addEventListener("visibilitychange",reconcile);
  window.addEventListener("pagehide",()=>{active=false;reconcile();});
  window.addEventListener("pageshow",e=>{if(e.persisted&&!embedded){active=true;reconcile();}});
  if(embedded){
    document.addEventListener("pointerdown",()=>send("interaction"),{passive:true,capture:true});
    document.addEventListener("keydown",e=>{if(e.key==="Escape")send("escape");});
  }
  setLanguage("en");
  if(!embedded&&(location.origin==="https://sheereziste.github.io" || (location.protocol==="http:" && ["localhost","127.0.0.1","[::1]"].includes(location.hostname)))&&"serviceWorker" in navigator)
    navigator.serviceWorker.register("service-worker.js").catch(()=>{});
})();
