// Parent-side adapter for independently authored, explicitly released HTML
// Frames. Drafts are not added to the filmstrip or loaded by the exhibition.
function releasedStudioSlots(slots){
  return slots.filter(s=>Number.isInteger(s.id)&&s.id>=1&&s.id<=5&&s.ready===true
    &&Array.isArray(s.title)&&s.title.length===2&&s.title.every(t=>typeof t==="string"&&t.trim())
    &&["light","dark"].includes(s.theme))
    .sort((a,b)=>a.id-b.id).filter((s,i,a)=>i===0||s.id!==a[i-1].id);
}
// Trusted local and official studios retain their origin for offline playback.
function studioSandbox(protocol,hostname=location.hostname){
  const local=protocol==="http:" && ["localhost","127.0.0.1","[::1]"].includes(hostname);
  const official=location.origin==="https://sheereziste.github.io";
  return protocol==="file:"||local||official?"allow-scripts allow-same-origin":"allow-scripts";
}
function appendStudioWorks(works,stage,onInteraction){
  for(const slot of releasedStudioSlots(globalThis.SheerzisteSlots||[])){
    const id=slot.id,name="frame-"+String(id).padStart(3,"0");
    const scene=document.createElement("section");
    scene.id=name+"-scene";scene.className="gallery-scene studio-scene";scene.dataset.active="false";
    scene.inert=true;scene.setAttribute("aria-hidden","true");scene.setAttribute("aria-label",slot.title[0]);
    stage.append(scene);
    let previewCanvas=null,livePreview=false;
    works.push({
      id,title:slot.title,view:"slot-"+id,theme:slot.theme,scene,
      preview(canvas){
        previewCanvas=canvas;canvas.width=canvas.height=440;const c=canvas.getContext("2d");
        c.fillStyle=slot.theme==="dark"?"#20363e":"#eee8dc";c.fillRect(0,0,440,440);
        c.fillStyle=slot.theme==="dark"?"#eee8dc":"#20363e";c.textAlign="center";c.font="48px serif";c.fillText(String(id).padStart(3,"0"),220,236);
        if(typeof slot.thumbnail==="string"&&/^[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp|svg)$/i.test(slot.thumbnail)&&!slot.thumbnail.startsWith("/")){
          const image=new Image();image.onload=()=>{if(livePreview)return;const r=Math.max(440/image.width,440/image.height),w=image.width*r,h=image.height*r;c.drawImage(image,(440-w)/2,(440-h)/2,w,h);};image.src=slot.thumbnail;
        }
      },
      create(){
        const iframe=document.createElement("iframe");
        iframe.title=slot.title[0];iframe.setAttribute("sandbox",studioSandbox(location.protocol));iframe.setAttribute("referrerpolicy","no-referrer");
        let active=false,language="en",obstructed=false,ready=false,timeout=0;
        const failure=document.createElement("div");
        failure.className="studio-load-failure";failure.hidden=true;failure.setAttribute("role","status");
        const failureText=()=>failure.textContent=language==="fa"?"قاب بارگذاری نشد. نمایشگاه را دوباره بارگذاری کنید یا پوشهٔ کاملِ دانلودشده را باز کنید.":"This Frame could not load. Reload the exhibition, or open the complete downloaded folder.";
        failureText();
        const watch=()=>{clearTimeout(timeout);if(active&&!ready)timeout=setTimeout(()=>{if(active&&!ready)failure.hidden=false;},12000);};
        const post=(type,extra={})=>iframe.contentWindow?.postMessage({channel:"sheerziste-studio-v1",id,type,...extra},"*");
        const sync=()=>post("sync",{language,active:active&&!document.hidden,obstructed});
        window.addEventListener("message",e=>{
          if(e.source!==iframe.contentWindow)return;
          const m=e.data;if(m?.channel!=="sheerziste-studio-v1"||m.id!==id)return;
          if(m.type==="ready"){scene.removeAttribute("aria-busy");ready=true;scene.dataset.studioReady="true";clearTimeout(timeout);failure.hidden=true;sync();}
          if(m.type==="preview"&&active&&previewCanvas&&m.rgba instanceof Uint8ClampedArray&&m.rgba.length===440*440*4){
            previewCanvas.getContext("2d").putImageData(new ImageData(m.rgba,440,440),0,0);livePreview=true;scene.dataset.previewReady="true";
          }
          if(active&&(m.type==="interaction"||m.type==="escape"))onInteraction(m.type);
        });
        document.addEventListener("visibilitychange",sync);
        window.addEventListener("pageshow",e=>{if(e.persisted)sync();});
        iframe.addEventListener("load",()=>{sync();watch();});
        scene.setAttribute("aria-busy","true");
        iframe.src=name+".html";scene.append(iframe,failure);
        return {
          open(){active=true;sync();watch();},
          close(){active=false;clearTimeout(timeout);failure.hidden=true;sync();},
          interrupt(){post("interrupt");},
          setObstructed(value){const next=value===true;if(next===obstructed)return;obstructed=next;iframe.inert=next;sync();},
          preview(){post("preview-request");},
          setLanguage(value){language=value==="fa"?"fa":"en";failureText();iframe.title=slot.title[language==="fa"?1:0];scene.setAttribute("aria-label",iframe.title);sync();}
        };
      },
    });
  }
}
