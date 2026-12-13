// Sheereziste exhibition shell. Individual artwork engines live in their studios.
const $ = s=>document.querySelector(s);
const still=matchMedia("(prefers-reduced-motion: reduce)");
const collection=$("#collection"),collectionToggle=$("#collection-toggle"),
  filmstrip=$("#filmstrip"),filmFrames=$("#works");
let lang="en",activeWork=null;
function local(el,en,fa){el.dataset.en=en;el.dataset.fa=fa;return el;}
const works=[];
appendStudioWorks(works,$("#gallery-stage"),type=>{
  if(type==="escape")dismissDisclosures();
});
const frameInstances=new Map();
function instanceFor(work) {
  if(!frameInstances.has(work.id))frameInstances.set(work.id,work.create(work.scene));
  return frameInstances.get(work.id);
}
function interruptArtwork() {
  frameInstances.get(activeWork)?.interrupt?.();
}
let stripOpen = false, filmIndex = 0;
// Keep the film perforations in phase with the scrolling frames.
const filmPerforation = $("#film-perforation");
filmFrames.addEventListener("scroll", () => {
  filmPerforation.setAttribute("patternTransform", "translate(0 " + (-filmFrames.scrollTop % 19) + ")");
}, {passive:true});
function toggleStrip(open, focus = false) {
  if (open && languageExpanded) expandLanguage(false);
  if (open) { interruptArtwork(); dismissAbout(false); $(".rights").open = false; }
  if (!open && filmstrip.contains(document.activeElement))
    collectionToggle.focus({preventScroll:true});
  stripOpen = open;
  collection.classList.toggle("expanded", open);
  collectionToggle.setAttribute("aria-expanded", String(open));
  collectionToggle.dataset.labelEn = open ? "Rewind collection film" : "Open collection";
  collectionToggle.dataset.labelFa = open ? "جمع کردن نوار فیلم مجموعه" : "گشودن مجموعه";
  collectionToggle.setAttribute("aria-label", lang === "fa" ? collectionToggle.dataset.labelFa : collectionToggle.dataset.labelEn);
  filmstrip.setAttribute("aria-hidden", String(!open));
  filmstrip.inert = !open;
  if (open) {
    const current = filmFrames.querySelector('[aria-current="true"]');
    filmIndex = current ? Array.prototype.indexOf.call(filmFrames.children,current) : 0;
    current?.scrollIntoView({block:"nearest",behavior:still.matches?"instant":"smooth"});
    if (focus) current?.focus({preventScroll:true});
  }
}
collectionToggle.onclick = () => toggleStrip(!stripOpen);
collection.addEventListener("focusout", e => {
  if (stripOpen && e.relatedTarget && !collection.contains(e.relatedTarget)) toggleStrip(false);
});
const filmCards = [];
function refreshArtworkSelection() {
  filmCards.forEach((card, i) => card.setAttribute("aria-current", String(works[i].id === activeWork)));
}
works.forEach((work) => {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "film-frame";
  const picture = document.createElement("span");
  picture.className = "print";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  picture.append(canvas);
  work.preview(canvas);
  const label = document.createElement("span");
  label.className = "label";
  const id = String(work.id).padStart(3, "0");
  const num = local(document.createElement("span"), id, id.replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]));
  num.className = "num";
  label.append(num, local(document.createElement("span"), ...work.title));
  el.append(picture, label);
  filmFrames.append(el);
  filmCards.push(el);
  el.addEventListener("focus", () => { filmIndex = filmCards.indexOf(el); });
  el.onclick = () => {
    if (activeWork !== work.id) location.hash = "frame-" + id;
    selectWork(work.id);
  };
});
function selectWork(id) {
  const work = works.find(w => w.id === id);
  if (!work) return;
  toggleStrip(false);
  if(activeWork!==null)collectionToggle.focus({preventScroll:true});
  if (activeWork === id) return;
  frameInstances.get(activeWork)?.close();
  activeWork = id;
  document.body.dataset.artwork = work.view;
  document.body.dataset.slotTheme = work.theme || "";
  for(const entry of works){
    const active=entry.id===id;
    entry.scene.dataset.active=String(active);
    entry.scene.inert=!active;
    entry.scene.setAttribute("aria-hidden",String(!active));
  }
  refreshArtworkSelection();
  const instance=instanceFor(work);
  instance.setLanguage?.(lang);
  instance.open();
  syncObstruction();
}
refreshArtworkSelection();
function moveFilm(direction) {
  // Focus events may be deferred while the window is inactive.
  filmIndex = Math.max(0, Math.min(filmCards.length-1, filmIndex + direction));
  const card = filmCards[filmIndex];
  card?.focus({preventScroll:true});
  card?.scrollIntoView({block:"nearest",behavior:still.matches?"instant":"smooth"});
}
$("#film-up").onclick = () => moveFilm(-1);
$("#film-down").onclick = () => moveFilm(1);
collection.addEventListener("keydown", e => {
  if (e.key === "Escape" && stripOpen) {
    e.stopPropagation();toggleStrip(false);collectionToggle.focus({preventScroll:true});
  } else if (!stripOpen && e.key === "ArrowDown") {
    e.preventDefault();
    toggleStrip(true, true);
    frameInstances.get(activeWork)?.preview?.();
  } else if (stripOpen && (e.key === "Home" || e.key === "End")) {
    e.preventDefault();
    moveFilm(e.key === "Home" ? -filmCards.length : filmCards.length);
  } else if (stripOpen && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
    e.preventDefault();moveFilm(e.key === "ArrowUp" ? -1 : 1);
  }
});
document.addEventListener("pointerdown", e => {
  if (stripOpen && !collection.contains(e.target)) toggleStrip(false);
});
// The Unfinished Circle: nine open concentric arcs and a vermilion centre.
// Independent of the artworks. Only the angular positions change; the
// radii, centre, open gaps, and header dimensions remain fixed.
const brandCenter=[38,39],brandCount=9;
function circleArc(i){
 const radius=(37-3*i)*.79, a=-Math.PI/2, b=a+Math.PI*1.25;
 const n=v=>Number(v.toFixed(3));
 const point=t=>[n(brandCenter[0]+radius*Math.cos(t)),n(brandCenter[1]+radius*Math.sin(t))];
 return {d:`M${point(a).join(" ")} A${n(radius)} ${n(radius)} 0 1 1 ${point(b).join(" ")}`,radius,angle:i*14};
}
function circleMotion(i,p=0,t=0){
 const a=Math.max(0,Math.min(1,p)), phase=2*Math.PI*t/9.6;
 // Common rotation with a traveling phase through the rings; smooth
 // reversible motion, fixed radii, fixed centre, constant stroke width.
 const offset=a*(32*(1-Math.cos(phase))+ (8+1.6*i)*Math.sin(phase-i*.31));
 return circleArc(i).angle+offset;
}
const brand = $("#brand"), brandArea = $("#brand-area"), aboutPanel = $("#about-panel");
const brandArcs=Array.from(brand.querySelectorAll(".brand-arc"));
let brandPinned = false, brandHover = false, brandFocus = false, aboutDismissed = false;
let brandAmount = 0, brandTarget = 0, brandFrame = 0, brandLast = null, brandTime = 0;
function renderBrand(p,time) {
  brandArcs.forEach((arc,i)=>arc.setAttribute("transform",
    "rotate("+circleMotion(i,p,time)+" "+brandCenter.join(" ")+")"));
}
function brandTick(now) {
  brandFrame = 0;
  const dt = brandLast === null ? 0 : Math.min(.05, (now - brandLast) / 1000);
  brandLast = now;
  brandTime += dt;
  brandAmount += (brandTarget - brandAmount) * (1 - Math.exp(-dt * 4.2));
  if (Math.abs(brandTarget - brandAmount) < .001) brandAmount = brandTarget;
  renderBrand(brandAmount, brandTime);
  if (!still.matches && !document.hidden && (brandAmount !== brandTarget || brandTarget === 1))
    brandFrame = requestAnimationFrame(brandTick);
  else brandLast = null;
}
function showBrand() {
  const show = !aboutDismissed && (brandPinned || brandHover || brandFocus);
  if(show&&brandTarget===0&&brandAmount===0)brandTime=0;
  brandTarget = show ? 1 : 0;
  brand.classList.toggle("transformed", show);
  brandArea.classList.toggle("about-open", show);
  brand.setAttribute("aria-expanded", String(show));
  aboutPanel.setAttribute("aria-hidden", String(!show));
  aboutPanel.inert = !show;
  if (still.matches) { brandAmount = brandTarget; renderBrand(0, 0); }
  else if (!brandFrame) brandFrame = requestAnimationFrame(brandTick);
}
function dismissAbout(restoreFocus = false) {
  aboutDismissed = true;
  brandPinned = brandHover = brandFocus = false;
  if (restoreFocus || aboutPanel.contains(document.activeElement))
    brand.focus({preventScroll:true});
  showBrand();
}
function openAbout() {
  interruptArtwork();
  aboutDismissed = false;
  if (stripOpen) toggleStrip(false);
  if (languageExpanded) expandLanguage(false);
  $(".rights").open = false;
  showBrand();
}
brandArea.addEventListener("pointerenter", e => {
  if (e.pointerType === "mouse" || e.pointerType === "pen") {
    brandHover = true;
    openAbout();
  }
});
brandArea.addEventListener("pointerleave", () => {
  brandHover = false;
  // Do not reopen on a focus left over from an explicit dismissal.
  if (!brandPinned && !aboutPanel.contains(document.activeElement)) brandFocus = false;
  showBrand();
});
brandArea.addEventListener("focusin", e => {
  if (e.target === brand && brand.matches(":focus-visible") && !aboutDismissed) {
    brandFocus = true;
    openAbout();
  } else if (aboutPanel.contains(e.target)) {
    brandFocus = true;
    showBrand();
  }
});
brandArea.addEventListener("focusout", e => {
  if (!brandArea.contains(e.relatedTarget)) {
    brandFocus = false;
    aboutDismissed = false;
    showBrand();
  }
});
brand.onclick = () => {
  if (brandPinned) dismissAbout();
  else {
    brandPinned = true;
    openAbout();
  }
};
$("#about-close").onclick = () => dismissAbout(true);
brandArea.addEventListener("keydown", e => {
  if (e.key === "Escape" && brandTarget === 1) {
    e.stopPropagation();
    dismissAbout(true);
  }
  if (e.target === brand && e.key === "ArrowDown") {
    e.preventDefault();
    brandPinned = true; openAbout(); $("#about-close").focus({preventScroll:true});
  }
});
document.addEventListener("pointerdown", e => {
  if (brandTarget === 1 && !brandArea.contains(e.target)) dismissAbout();
});
still.addEventListener("change", () => {
  if (brandFrame) cancelAnimationFrame(brandFrame);
  brandFrame = 0; brandLast = null; showBrand();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) showBrand();
});
const languageControl = $("#language-control"),
  languageToggle = $("#language-toggle"),
  languageOptions = $("#language-options");
let languageExpanded = false, languagePinned = false;
function expandLanguage(open) {
  if (open && stripOpen) toggleStrip(false);
  if (open) { interruptArtwork(); dismissAbout(false); $(".rights").open = false; }
  if (!open && languageOptions.contains(document.activeElement))
    languageToggle.focus({preventScroll:true});
  if (!open) languagePinned = false;
  languageExpanded = open;
  languageControl.classList.toggle("expanded", open);
  languageToggle.setAttribute("aria-expanded", String(open));
  languageOptions.inert = !open;
}
languageControl.addEventListener("pointerenter", e => {
  if (e.pointerType === "mouse" || e.pointerType === "pen") expandLanguage(true);
});
languageControl.addEventListener("pointerleave", e => {
  // Touch pointers leave on release; an explicitly opened menu stays open.
  if ((e.pointerType === "mouse" || e.pointerType === "pen") &&
      !languagePinned && !languageControl.contains(document.activeElement))
    expandLanguage(false);
});
languageToggle.onclick = () => {
  // A mouse enters before the click. Pin the hover preview on first press.
  languagePinned = !languagePinned;
  expandLanguage(languagePinned);
};
languageControl.addEventListener("focusout", e => {
  // Mobile Safari may blur a button without focusing the tapped option.
  // Outside pointerdown and Escape still close the disclosure.
  if (e.relatedTarget && !languageControl.contains(e.relatedTarget)) expandLanguage(false);
});
languageControl.addEventListener("keydown", e => {
  if (["ArrowDown","ArrowUp","ArrowLeft","ArrowRight"].includes(e.key)) {
    e.preventDefault();
    expandLanguage(true);
    const options = [...languageOptions.querySelectorAll("button")];
    const current = options.indexOf(document.activeElement);
    const next = current < 0 ? options.find(b=>b.dataset.language===lang) : options[1-current];
    next?.focus({preventScroll:true});
  }
  if (e.key === "Escape" && languageExpanded) {
    e.stopPropagation();
    languageToggle.focus();
    expandLanguage(false);
  }
});
document.addEventListener("pointerdown", e => {
  if (!languageControl.contains(e.target)) expandLanguage(false);
});
// Information is optional, and can be dismissed without changing the artwork.
const rights = $(".rights");
rights.addEventListener("toggle", () => {
  if (rights.open) { interruptArtwork(); dismissAbout(false); if (stripOpen) toggleStrip(false); if (languageExpanded) expandLanguage(false); }
});
rights.addEventListener("keydown", e => {
  if (e.key === "Escape" && rights.open) {
    e.stopPropagation();
    rights.open = false;
    rights.querySelector("summary").focus({preventScroll:true});
  }
});
document.addEventListener("pointerdown", e => {
  if (rights.open && !rights.contains(e.target)) rights.open = false;
});
// An outside press dismisses a disclosure; it must not also perform a poetic gesture.
function disclosureOpen() {
  return stripOpen || languageExpanded || brandTarget===1 || rights.open;
}
function dismissDisclosures() {
  if(stripOpen)toggleStrip(false);
  if(languageExpanded)expandLanguage(false);
  if(brandTarget===1)dismissAbout(false);
  rights.open=false;
}
const stage=$("#gallery-stage");
let blockedArtworkClick=false;
stage.addEventListener("pointerdown",e=>{
  blockedArtworkClick=disclosureOpen();
  if(!blockedArtworkClick)return;
  dismissDisclosures();
  e.preventDefault();
  e.stopPropagation();
},true);
stage.addEventListener("click",e=>{
  if(disclosureOpen() || (blockedArtworkClick && e.detail!==0)){
    dismissDisclosures();
    e.preventDefault();
    e.stopPropagation();
  }
  blockedArtworkClick=false;
},true);
function language(value) {
  lang = value === "fa" ? "fa" : "en";
  const fa = lang === "fa";
  document.documentElement.lang = lang;
  document.documentElement.dir = fa ? "rtl" : "ltr";
  document.title = fa
    ? "شعر زیسته — Sheereziste"
    : "Sheereziste — شعر زیسته";
  document
    .querySelectorAll("[data-en]")
    .forEach((el) => (el.textContent = el.dataset[lang]));
  document
    .querySelectorAll("[data-label-en]")
    .forEach((el) =>
      el.setAttribute(
        "aria-label",
        fa ? el.dataset.labelFa : el.dataset.labelEn,
      ),
    );
  document
    .querySelectorAll("[data-language]")
    .forEach((el) =>
      el.setAttribute("aria-pressed", String(el.dataset.language === lang)),
    );
  for(const instance of frameInstances.values())instance.setLanguage?.(lang);
  try {
    localStorage.setItem("ep-language", lang);
  } catch {}
}
document
  .querySelectorAll("[data-language]")
  .forEach((el) => (el.onclick = () => {
    language(el.dataset.language);
    languageToggle.focus({preventScroll: true});
    expandLanguage(false);
  }));
let initial;
try {
  initial = localStorage.getItem("ep-language");
} catch {}
language(initial);

function syncObstruction(){
  const blocked=disclosureOpen();
  const shield=$("#artwork-dismiss");
  shield.dataset.open=String(blocked);
  for(const instance of frameInstances.values())instance.setObstructed?.(blocked);
}
const disclosureObserver=new MutationObserver(syncObstruction);
for(const el of [collection,languageControl,brandArea,rights])
  disclosureObserver.observe(el,{attributes:true,attributeFilter:["class","open"]});
collectionToggle.addEventListener("click",()=>{if(stripOpen)frameInstances.get(activeWork)?.preview?.();});
// Fragment navigation works for extracted files and offline galleries alike.
function followLocation() {
  const match = /^#frame-00([1-7])$/.exec(location.hash);
  const target = works.find(work => work.id === Number(match?.[1])) || works[0];
  if (!target || target.id === activeWork) return;
  dismissDisclosures();
  selectWork(target.id);
}
window.addEventListener("hashchange", followLocation);
followLocation();

const fullscreen = $("#fullscreen");
if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  const error = $("#fullscreen-error");
  function updateFullscreen() {
    const active = !!document.fullscreenElement;
    fullscreen.hidden = false;
    fullscreen.querySelectorAll("span").forEach((label,i)=>label.hidden = i !== Number(active));
    error.hidden = true;
  }
  document.addEventListener("fullscreenchange", updateFullscreen);
  updateFullscreen();
  fullscreen.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      dismissAbout(true);
    } catch {
      error.hidden = false;
    }
  };
}
syncObstruction();
if (location.protocol !== "file:") {
  const link = document.createElement("link");
  link.rel = "manifest";
  link.href = "./manifest.webmanifest";
  document.head.append(link);
  if (
    (location.origin==="https://sheereziste.github.io" || (location.protocol==="http:" && ["localhost","127.0.0.1","[::1]"].includes(location.hostname))) &&
    "serviceWorker" in navigator
  )
    navigator.serviceWorker.register("./service-worker.js").catch(console.warn);
}
