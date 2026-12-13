// Frame 001: original Living Poem, isolated from the exhibition shell.
(() => {
"use strict";
const $=s=>document.querySelector(s);
const panel=$("#ink"),hero=$(".spread"),sceneAnchor=$(".scene");
let obstructed=false;
// Frame 001: the reference studio poem, AI-assisted and revised in collaboration.
// Persian is the authoritative text; the selected interface language determines the displayed version.
const livingVerses = [
  {fa:"در سکوتِ جوهر، واژه‌ای بیدار شد.",en:"In the silence of ink, a word awoke."},
  {fa:"رود، راهِ نرفته را به یاد آورد.",en:"The river remembered a path not taken."},
  {fa:"پرنده از سایهٔ خود گذشت.",en:"A bird passed beyond its own shadow."},
  {fa:"آب، حصارِ دست‌ها را از یاد برد.",en:"The water forgot the cage of hands."},
  {fa:"و در آن سکوت، شعر زیسته شد.",en:"And in that silence, the poem was lived."},
];
const journeyHints = [
  ["Touch the sun.","خورشید را لمس کن."],
  ["Trace the flowing ink.","ردِ جوهر را دنبال کن."],
  ["Follow a bird, or sweep across the sky.","پرنده‌ای را دنبال کن، یا از آسمان بگذر."],
  ["Hold the current, then let it go.","جریان را لحظه‌ای نگه دار، سپس رهایش کن."],
  ["Let everything be still.","بگذار همه‌چیز آرام بگیرد."],
  ["The poem is yours to read.","اکنون شعر را بخوان."],
];
// A deterministic, independently testable gesture state machine. Only one
// verse can emerge per deliberate gesture; no scores, timers on screen or levels.
function createLivingJourney(onReveal = () => {}) {
  let phase=0, gesture=null, quiet=0;
  function reveal(){if(phase>=5)return false;phase++;gesture=null;quiet=0;onReveal(phase);return true;}
  return {
    get phase(){return phase},
    get quiet(){return quiet},
    start(kind,x,y,now){gesture={phase,kind,x,y,lastX:x,lastY:y,distance:0,now};quiet=0;},
    move(x,y){quiet=0;if(!gesture)return;gesture.distance+=Math.hypot(x-gesture.lastX,y-gesture.lastY);gesture.lastX=x;gesture.lastY=y;},
    end(now){
      const g=gesture;gesture=null;
      if(!g||g.phase!==phase)return false;
      if(phase===0&&g.kind==="sun")return reveal();
      if(phase===1&&g.kind==="ink"&&g.distance>=32)return reveal();
      if(phase===2&&(g.kind==="bird"||(g.kind==="sky"&&g.distance>=24)))return reveal();
      if(phase===3&&g.kind==="ink"&&now-g.now>=850)return reveal();
      return false;
    },
    cancel(){gesture=null;quiet=0;},
    disturb(){quiet=0;},
    step(dt,eligible){if(phase!==4)return false;if(!eligible||gesture){quiet=0;return false;}quiet+=Math.max(0,Math.min(.1,dt));return quiet>=3.2?reveal():false;},
    keyboard(){return phase<4?reveal():false;},
    reset(){phase=0;gesture=null;quiet=0;onReveal(0);},
  };
}
let lang = "en";

const anchors = [
  [608, 161], [702, 239], [725, 309], [307, 192], [363, 515],
];
const presence = createPresence(anchors);
const state = {
  time: 0,
  migration: createMigration(),
  fields: presence.sample(),
};
let plates, geometry,
  reduced = still.matches,
  frame = 0, last = null, lastPreview = -1;
let holding = false, gestureMode = null;
let hover = null, heldPointer = null;
let landscapePreview = null, activeWork = 0, previewRequested = false;
const poemPanel=$("#emerging-poem"), poemLines=$("#poem-lines");
const soundButton=$("#living-sound");
let audio=null, soundEnabled=false, audioVoices=new Set(), audioRevision=0, audioCueEpoch=0;
let revealEnergy=0, revealTarget=0, livingTempo=1;
function settleTempo(tempo,quiet,dt,reducedMotion=false){
  const target=quiet?.30:1;
  return reducedMotion?target:target+(tempo-target)*Math.exp(-Math.max(0,dt)*1.5);
}
const journey=createLivingJourney(n=>{
  revealTarget=n/5;
  if(n===4)hover=null;
  describe();
  if(n===5) hushSound();
  else if(n>0) playVerse(n);
  schedule();
});
function hushSound(){
  audioCueEpoch++;
  for(const voice of audioVoices){try{voice.stop()}catch{}}
  audioVoices.clear();
}
function soundLabel(){
  const available=!!(window.AudioContext||window.webkitAudioContext);
  soundButton.setAttribute("aria-disabled",String(!available));
  soundButton.setAttribute("aria-pressed",String(soundEnabled));
  soundButton.dataset.labelEn=!available?"Sound unavailable":soundEnabled?"Mute sound":"Enable sound";
  soundButton.dataset.labelFa=!available?"صدا در دسترس نیست":soundEnabled?"قطع صدا":"فعال کردن صدا";
  soundButton.setAttribute("aria-label",lang==="fa"?soundButton.dataset.labelFa:soundButton.dataset.labelEn);
}
function resumeAudio(){
  if(!soundEnabled||!audio)return;
  audio.resume().catch(()=>{});
}
soundButton.onclick=async()=>{
  if(obstructed||activeWork!==1||document.hidden)return;
  const revision=++audioRevision, cueEpoch=audioCueEpoch;
  if(soundEnabled){soundEnabled=false;hushSound();soundLabel();return;}
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  soundEnabled=true;soundLabel();
  try{
    audio??=new Audio();await audio.resume();
    if(revision===audioRevision&&cueEpoch===audioCueEpoch&&soundEnabled&&journey.phase<4)playVerse(1);
  }catch{if(revision===audioRevision){soundEnabled=false;soundLabel();}}
};
function playVerse(n){
  // Silence is a compositional event, not another sound cue.
  if(n<1||n>4||journey.phase>=5||!soundEnabled||!audio||audio.state!=="running"||activeWork!==1||document.hidden||obstructed)return;
  const t=audio.currentTime, root=[146.83,164.81,196,220][n-1];
  [1,1.5,2].forEach((ratio,i)=>{
    const oscillator=audio.createOscillator(), envelope=audio.createGain(), start=t+i*.09;
    oscillator.type=i===0?"sine":"triangle";oscillator.frequency.value=root*ratio;
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(.034/(i+1),start+.13);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+1.6+i*.16);
    oscillator.connect(envelope);envelope.connect(audio.destination);
    audioVoices.add(oscillator);
    oscillator.onended=()=>{audioVoices.delete(oscillator);oscillator.disconnect();envelope.disconnect();};
    oscillator.start(start);oscillator.stop(start+1.8+i*.16);
  });
}
livingVerses.forEach(()=>{
  const p=document.createElement("p");p.hidden=true;poemLines.append(p);
});
// Keep the existing DOM nodes and reveal state. Language changes are
// text-only updates: no replay, duplicate announcements, or gesture reset.
function renderLivingPoem(lines,verses,phase,language){
  const code=language==="fa"?"fa":"en";
  lines.setAttribute("lang",code);
  lines.setAttribute("dir",code==="fa"?"rtl":"ltr");
  [...lines.children].forEach((el,i)=>{
    const text=verses[i][code];
    if(el.textContent!==text)el.textContent=text;
    if(i<phase){if(el.hidden){el.hidden=false;el.classList.add("verse-arrives");}}
    else{el.hidden=true;el.classList.remove("verse-arrives");}
  });
}
$("#living-reset").onclick=()=>{releaseGesture();hushSound();journey.reset();};
$("#journey-access").onclick=()=>{
  const i=[0,2,3,4][journey.phase];
  if(i!==undefined){resumeAudio();choose(i,...anchors[i],1);journey.keyboard();}
  else journey.disturb();
  schedule();
};
function measureStage() {
  const stage = panel.getBoundingClientRect();
  geometry = fullLandscapeGeometry(stage.width,stage.height,lang==="fa");
  const ratio = SheerzisteStudio.resolution*Math.min(devicePixelRatio||1, 1.65, 2600 / Math.max(1, stage.width),Math.sqrt(2800000/Math.max(1,stage.width*stage.height)));
  const width = Math.max(1, Math.round(stage.width * ratio));
  const height = Math.max(1, Math.round(stage.height * ratio));
  if (panel.width !== width || panel.height !== height) {
    panel.width = width;
    panel.height = height;
  }
  // Keep the carved plates independent of the live compositing budget.
  const quality = Math.max(.6, Math.min(1.35, geometry.scale * ratio / SheerzisteStudio.resolution));
  if (!plates || plates.dark !== night.matches || Math.abs(plates.quality - quality) > 0.22) {
    plates = engrave(panel, quality);
    plates.quality = quality;
  }
  state.migration.setEntry(-geometry.x / geometry.scale);
}
function rebuild() {
  // Avoid clearing the outgoing scene during its crossfade.
  if (activeWork === 1) {
    measureStage();
    lastPreview = -1;
  }
  schedule();
}
function awake() {
  return !document.hidden && activeWork === 1;
}
function schedule() {
  if (!awake()) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    return;
  }
  if (!frame) frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  if (!awake()) { last = null; return; }
  if (!plates || plates.dark !== night.matches) {
    rebuild();
    return;
  }
  if (!reduced || journey.phase===4 || Math.abs(revealTarget-revealEnergy)>.002) frame = requestAnimationFrame(tick);
  if (last !== null && now - last < 15 && frame) return;
  const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
  if(SheerzisteStudio.budget(dt))measureStage();
  last = frame ? now : null;
  const unobstructed=!obstructed;
  journey.step(dt,unobstructed&&!holding);
  const settling=journey.phase===4 || (journey.phase===5&&!holding&&!hover?.engaged);
  livingTempo=settleTempo(livingTempo,settling,dt,reduced);
  revealEnergy=reduced?revealTarget:revealEnergy+(revealTarget-revealEnergy)*(1-Math.exp(-dt*1.6));
  if (journey.phase!==4 && hover && !reduced && !holding && !hover.engaged && now - hover.since >= 460) {
    const zone = artZone(hover.x, hover.y);
    if (zone !== null && zone === hover.zone) {
      hover.engaged = true;
      choose(zone, hover.x, hover.y, 0.27);
    } else hover = null;
  }
  const sustained = holding ? {index: gestureMode, power: 1}
    : journey.phase!==4 && hover?.engaged ? {index: hover.zone, power: 0.23} : null;
  presence.step(dt, sustained, reduced);
  state.fields = presence.sample();
  if (!reduced) {
    // The ambient clock and bird lifetimes never restart when a mode changes.
    state.time += dt*livingTempo;
    const birdField = state.fields[3];
    state.migration.advance(dt*livingTempo, {
      x: birdField.x, y: birdField.y, power: birdField.amount * 0.75,
    });
  }
  const c = plates.c;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.setTransform(panel.width / Math.max(1, geometry.width), 0, 0,
    panel.height / Math.max(1, geometry.height), 0, 0);
  drawAtmosphere(c, geometry, state.time, plates.dark, lang === "fa",plates.paper);
  c.save();
  c.translate(geometry.x, geometry.y);
  c.scale(geometry.scale, geometry.scale);
  impression(plates, state);
  drawLivingGlow(c,state.time,revealEnergy,state.fields,plates.dark,reduced);
  c.restore();
  if (landscapePreview && (lastPreview < 0 || previewRequested)) {
    const p = landscapePreview.getContext("2d");
    const ratio = panel.width / Math.max(1, geometry.width);
    const hRatio = panel.height / Math.max(1, geometry.height);
    const size = geometry.scale * 650;
    const sx = Math.max(0, geometry.x + geometry.scale * 300);
    const sy = Math.max(0, geometry.y + geometry.scale * 10);
    p.fillStyle = plates.dark ? "#121b21" : "#f6f1e7";
    p.fillRect(0, 0, 440, 440);
    p.drawImage(panel, sx * ratio, sy * hRatio,
      Math.min(size, geometry.width - sx) * ratio,
      Math.min(size, geometry.height - sy) * hRatio, 0, 0, 440, 440);
    lastPreview = state.time;
    previewRequested=false;
    SheerzisteStudio.publishPreview(landscapePreview);
  }
}
function describe() {
  const phase=journey.phase;
  poemPanel.dataset.progress=String(phase);
  $("#journey-hint").textContent=journeyHints[phase][lang==="fa"?1:0];
  renderLivingPoem(poemLines,livingVerses,phase,lang);
  hero.classList.toggle("poem-complete",phase===5);
  $("#journey-access").disabled=phase>=5;
  soundLabel();
  updateReadingOverflow();
}
function choose(i,x,y,power=1){
  presence.excite(i,x,y,power);
  if(reduced)schedule();
}
// A spatial mask distinguishes the art from its negative space.
// Only a settled pointer or explicit gesture activates a dimension.
function artZone(x, y) {
  const disk = Math.hypot(x - 608, y - 201);
  if (disk < 137)
    return Math.abs(x - 608) < 92 && Math.abs(y - 165) < 54 ? 0 : 1;
  if (state.migration.positions().some(b => Math.hypot(x - b.x, y - b.y) < 28 + 12 * b.scale))
    return 3;
  if (x < -1250 || x > 1400 || y > 630) return null;
  const a = x < 0 ? x * 0.00029 : x > 1000 ? 1 + (x - 1000) * 0.00055 : x / 1000;
  const ridge = 345 - 120 * a + 48 * Math.sin(5.5 * a) + Math.max(0, -x) * 0.045;
  if (y > Math.max(ridge + 35, 490 - a * 210) && y < 630) return 4;
  return y > ridge && y < 540 ? 2 : null;
}
function coordinates(e) {
  const b = panel.getBoundingClientRect();
  return worldPoint(geometry, e.clientX - b.left, e.clientY - b.top);
}
function readingOrControl(e) {
  return !!e.target?.closest?.("a, button, #emerging-poem[data-overflow=\"true\"]");
}
function poeticKind(point,mode){
  if(mode===0||mode===1)return "sun";
  if(mode===2||mode===4)return "ink";
  if(mode===3)return "bird";
  if(point.y<345&&point.y> -180)return "sky";
  return null;
}
function beginGesture(e,point,mode){
  const kind=poeticKind(point,mode);
  if(!kind)return;
  hover=null;holding=true;gestureMode=mode===null?3:mode;heldPointer=e.pointerId;
  hero.setPointerCapture(e.pointerId);
  resumeAudio();
  journey.start(kind,point.x,point.y,performance.now());
  choose(gestureMode,point.x,point.y,1);
}
function releaseGesture(e){
  if(heldPointer!==null&&(!e||e.pointerId===heldPointer)){
    const id=heldPointer;
    holding=false;gestureMode=null;heldPointer=null;
    if(e?.type==="pointerup")journey.end(performance.now());
    else journey.cancel();
    if(hero.hasPointerCapture(id))hero.releasePointerCapture(id);
    if(reduced)schedule();
  }else if(!e)journey.cancel();
}
hero.onpointerdown=e=>{
  if(obstructed||activeWork!==1||readingOrControl(e)||!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;
  journey.disturb();
  const p=coordinates(e);beginGesture(e,p,artZone(p.x,p.y));
};
hero.onpointermove=e=>{
  if(obstructed||activeWork!==1||!e.isPrimary||readingOrControl(e))return;
  const p=coordinates(e);
  if(holding&&e.pointerId===heldPointer){
    journey.move(p.x,p.y);
    presence.move(gestureMode,p.x,p.y);
    if(reduced)schedule();return;
  }
  if(reduced||e.pointerType!=="mouse"||e.buttons)return;
  const zone=artZone(p.x,p.y);
  if(zone===null){hover=null;return;}
  if(!hover||hover.zone!==zone||Math.hypot(p.x-hover.x,p.y-hover.y)>13)
    hover={...p,zone,since:performance.now(),engaged:false};
};
hero.onpointerup=releaseGesture;
hero.onpointercancel=releaseGesture;
hero.onlostpointercapture=releaseGesture;
hero.onpointerleave=()=>{hover=null;};
let quietPointer=null;
document.addEventListener("pointermove",e=>{
  if(activeWork!==1||journey.phase!==4){quietPointer=null;return;}
  if(!e.isPrimary)return;
  if(!quietPointer){quietPointer=[e.clientX,e.clientY];return;}
  if(Math.hypot(e.clientX-quietPointer[0],e.clientY-quietPointer[1])>=4){
    quietPointer=[e.clientX,e.clientY];journey.disturb();
  }
},{passive:true});
document.addEventListener("pointerdown",()=>{if(journey.phase===4)journey.disturb();},{passive:true});
document.addEventListener("keydown",()=>{if(journey.phase===4)journey.disturb();});
function updateReadingOverflow() {
  const overflow=journey.phase>0 && poemPanel.scrollHeight>poemPanel.clientHeight+1;
  poemPanel.dataset.overflow=String(overflow);
  if(overflow)poemPanel.tabIndex=0;
  else poemPanel.removeAttribute("tabindex");
}
const readingResize=new ResizeObserver(updateReadingOverflow);
readingResize.observe(poemPanel);
document.fonts.ready.then(updateReadingOverflow);

const stageResize = new ResizeObserver(rebuild);
stageResize.observe(hero);
stageResize.observe(sceneAnchor);
document.fonts.ready.then(rebuild);
night.addEventListener("change", rebuild);
still.addEventListener("change", () => {
  reduced = still.matches;
  hover = null;
  releaseGesture();
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = null;
  schedule();
});
landscapePreview=document.createElement("canvas");
landscapePreview.width=landscapePreview.height=440;
SheerzisteStudio.register({
  open(){activeWork=1;rebuild();},
  close(){activeWork=0;hover=null;releaseGesture();hushSound();schedule();},
  interrupt(){hover=null;releaseGesture();},
  setLanguage(value){lang=value==="fa"?"fa":"en";describe();if(plates&&awake()){measureStage();schedule();}},
  setObstructed(value){obstructed=value;if(value){hover=null;releaseGesture();hushSound();}},
  preview(){previewRequested=true;schedule();}
});
})();
