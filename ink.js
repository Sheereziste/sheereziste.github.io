// A drypoint print built from families of displaced strokes.
// Frame 001 retains the original daylight print palette regardless of OS theme.
const night = matchMedia("not all");
const still = matchMedia("(prefers-reduced-motion: reduce)");
function randomStream(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function studio(canvas, w, h) {
  const c = canvas.getContext("2d");
  const scale = Math.min(
    2,
    Math.max(1, (canvas.clientWidth * (devicePixelRatio || 1)) / w),
  );
  canvas.width = w * scale;
  canvas.height = h * scale;
  c.scale(scale, scale);
  return c;
}
function flecks(c, r, x, y, w, h, count, color) {
  // Pigment breaks off in small clusters at the raised ends of the fibres.
  // Batching by pressure preserves the tiny dry marks without square pixels.
  c.save();
  c.strokeStyle=color;
  for(let batch=0;batch<6;batch++){
    c.lineWidth=.27+.115*batch;
    c.beginPath();
    for(let i=0;i<count/18;i++){
      const a=r()*6.283,d=Math.sqrt(r())*r()**.34;
      const X=x+Math.cos(a)*w*d,Y=y+Math.sin(a)*h*d;
      const angle=Math.sin(.015*X+Y*.018)*.36-.18;
      for(let j=0;j<3;j++){
        const px=X+(r()-.5)*8,py=Y+(r()-.5)*3;
        const len=.21+r()**3*3.1;
        c.moveTo(px,py);c.lineTo(px+len,py+angle*len);
      }
    }
    c.stroke();
  }
  c.restore();
}
// Smoothly interpolated pulp, capillary stains and valley mist share no
// regular grid in their final coordinates. Each uses its own seeded field.
function printField(seed){
  const r=randomStream(seed);
  const values=Float32Array.from({length:65536},()=>r()-.5);
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
    const a=256*(j&255),b=256*((j+1)&255),l=i&255,k=(i+1)&255;
    return (values[a+l]*(1-u)+values[a+k]*u)*(1-v)
      +(values[b+l]*(1-u)+values[b+k]*u)*v;
  };
}
function sheetFibres(){
  const paper=document.createElement("canvas"),n=704;
  paper.width=paper.height=n;
  const c=paper.getContext("2d"),im=c.createImageData(n,n),d=im.data;
  const r=randomStream(1541),field=printField(375);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4;
    const pulp=field(x*.021,y*.032)+.63*field(x*.066,y*.102);
    const grain=pulp*.54+field(x*.48,y*.34)+r()-.44;
    const v=grain<0?45:245;
    d[i]=v+7;d[i+1]=v;d[i+2]=v-8;d[i+3]=Math.abs(grain)*29;
  }
  c.putImageData(im,0,0);
  for(let i=0;i<14500;i++){
    const x=r()*n,y=r()*n,L=1.1+r()**3*14;
    const a=r()<.17?r()*3.14:.36*field(x/65,y/47)+(r()-.5)*.51;
    const dx=Math.cos(a)*L,dy=Math.sin(a)*L;
    if(x+dx<0||x+dx>n||y+dy<0||y+dy>n)continue;
    c.strokeStyle=i%3?"#92734942":"#fff7dd9c";c.lineWidth=.23+r()**2*.88;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.58*dx,y+dy*.43+r()*1.75-.82,x+dx,y+dy);c.stroke();
  }
  return paper;
}
function printMist(dark,seed){
  const fog=document.createElement("canvas"),w=fog.width=832,h=fog.height=94;
  const c=fog.getContext("2d"),im=c.createImageData(w,h),d=im.data;
  const f=printField(seed);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4,x=i/w,y=j/h-.5;
    const v=y+.32*f(x*5,y*2.7)+.21*f(x*13,y*4);
    const cloud=.46+f(x*8,v*4)+.44*f(x*27,v*8)+.22*f(x*81,v*13);
    const density=Math.min(1,Math.max(0,cloud))*Math.exp(-24*v*v)*Math.sin(Math.PI*x)**.52;
    d[k]=dark?107:255;d[k+1]=dark?139:248;d[k+2]=dark?141:226;
    d[k+3]=density*(dark?83:164);
  }
  c.putImageData(im,0,0);
  return fog;
}
function cinnabar(brush,x,y,dark){
  const stain=document.createElement("canvas"),n=stain.width=stain.height=496;
  const g=stain.getContext("2d"),im=g.createImageData(n,n),d=im.data;
  const f=printField(472),r=randomStream(303);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=(j*n+i)*4,u=i/n-.5,v=j/n-.5;
    const ring=Math.hypot(u,v)*2;
    const pore=f(u*45,v*77)+.71*f(u*134,v*223)+r()-.52;
    const wick=f(u*7,v*14)+.51*f(u*16,v*31)+.26*f(u*49,v*68);
    const pooling=Math.exp(-(((1-ring)*42)**2));
    const load=.53*wick+.31*pore+.35*f(3*u+wick*.08,v*134)+pooling*.55;
    const dry=load<-.48;
    d[k]=dry?253:93;d[k+1]=dry?213:22;d[k+2]=dry?140:15;
    d[k+3]=Math.abs(load)*(dry?116:68);
  }
  g.putImageData(im,0,0);
  brush.drawImage(stain,x-139,y-139,278,278);
}
function fir(c,x,y,h,r){
  const lean=(r()-.61)*h*.31;
  c.lineWidth=.19+r()*.64;c.beginPath();c.moveTo(x,y+1.6);c.quadraticCurveTo(x,y-h*.38,x+lean,y-h);
  const boughs=4+Math.floor(h*.39);
  for(let k=0;k<boughs;k++){
    const a=(k+.13+r()*.54)/boughs;
    const base=x+lean*(1-a),Y=y-h*(1-a);
    for(let side=-1;side<=1;side+=2){
      if(r()<.11)continue;
      const tip=h*side*(.04+.18*a)*(.42+r()*.82),droop=h*(.035+r()*.122)*(.5+a);
      c.moveTo(base,Y);c.quadraticCurveTo(base+tip*.61,Y+droop*1.12,base+tip,Y+droop);
      for(let j=0;j<3;j++){
        const t=.16+r()*.62;
        c.moveTo(base+t*tip,Y+droop*t);
        c.lineTo(base+t*tip+tip*.3,Y+droop*t-h*r()*.081);
      }
    }
  }
  c.stroke();
}
// Keep the fine, dry strokes on transparent plates. Motion only recomposes the plates.
const WORLD = { left: -1450, top: -220, width: 3000, height: 1100 };
function contourHeight(a, k, row, phase) {
  const b = Math.sin(Math.PI * Math.max(0, Math.min(1, a)));
  return 390 + 39 * k - 168 * a
    + 95 * Math.sin(5.5 * a + k * 0.64 + row * 0.85)
    - 96 * Math.exp(-(((a - 0.84 + 0.045 * k) / 0.12) ** 2))
    + b * (105 * row + 37 * Math.sin(11 * a + phase)
      + 23 * Math.cos(17 * a - 2 * row + k) + 15 * Math.sin(21 * a + phase));
}
function engrave(canvas, quality = 1) {
  const c = canvas.getContext("2d");
  const pixelScale = Math.max(0.6, Math.min(1.35, quality));
  function plate(bounds=WORLD) {
    const layer = document.createElement("canvas");
    layer.printBounds=bounds;
    layer.width = Math.round(bounds.width * pixelScale);
    layer.height = Math.round(bounds.height * pixelScale);
    const brush = layer.getContext("2d");
    const sx=layer.width/bounds.width,sy=layer.height/bounds.height;
    brush.setTransform(sx,0,0,sy,-bounds.left*sx,-bounds.top*sy);
    return brush;
  }
  const sun = plate({left:374,top:-33,width:468,height:468}),
    ranges = [plate(), plate(), plate()];
  let brush = sun;
  const r = randomStream(351);
  const dark = night.matches,
    ink = dark ? "#a1c8cc" : "#112e38",
    rust = dark ? "#ff8b67" : "#c94425";
  const sunX = 608,
    sunY = 201;
  // A restrained pigment bloom and an irregularly illuminated vermilion disc.
  // The actual sun radius and center stay identical to the gesture geometry.
  const bloom=brush.createRadialGradient(sunX,sunY,105,sunX,sunY,222);
  bloom.addColorStop(0,dark?"rgba(255,132,88,.13)":"rgba(188,63,31,.10)");
  bloom.addColorStop(.38,dark?"rgba(255,132,88,.07)":"rgba(188,63,31,.045)");
  bloom.addColorStop(1,"rgba(188,63,31,0)");
  brush.fillStyle=bloom;brush.fillRect(sunX-222,sunY-222,444,444);
  const pigment=brush.createRadialGradient(sunX-44,sunY-50,9,sunX+11,sunY+24,174);
  pigment.addColorStop(0,dark?"#ffc08b":"#e9864d");
  pigment.addColorStop(.38,dark?"#f19a6c":"#d76135");
  pigment.addColorStop(.77,rust);
  pigment.addColorStop(1,dark?"#a84b3c":"#952e20");
  brush.fillStyle=pigment;
  brush.beginPath();
  const edge=randomStream(71);
  for(let i=0;i<960;i++){
    const a=2*Math.PI*i/960;
    const r=137.68+.21*Math.sin(a*7)+.15*Math.sin(a*31)+.54*(edge()-.5);
    const x=sunX+r*Math.cos(a),y=sunY+r*Math.sin(a);
    if(!i)brush.moveTo(x,y);else brush.lineTo(x,y);
  }
  brush.closePath();
  brush.fill();
  brush.save();brush.clip();
  cinnabar(brush,sunX,sunY,dark);
  brush.globalAlpha = 0.28;
  flecks(
    brush,
    r,
    sunX - 70,
    sunY + 35,
    170,
    135,
    9500,
    dark ? "#ffcc7b" : "#f9c28b",
  );
  flecks(brush, r, sunX + 55, sunY + 74, 155, 100, 5100, "#812710");
  brush.globalAlpha = 1;
  // Dry pigment pores and subtle uneven pressure inside the printed disc.
  const grainRandom=randomStream(904);
  for(let i=0;i<6800;i++){
    const angle=grainRandom()*Math.PI*2,radius=Math.sqrt(grainRandom())*138;
    const x=sunX+Math.cos(angle)*radius,y=sunY+Math.sin(angle)*radius;
    brush.fillStyle=grainRandom()<.46?(dark?"rgba(255,220,178,.17)":"rgba(255,229,178,.19)"):"rgba(83,31,23,.11)";
    const size=.32+grainRandom()**3*1.6;brush.fillRect(x,y,size,size*.8);
  }
  // Pigment gathered along the drying front, with dry bristle breaks.
  for(let i=0;i<690;i++){
    const y=sunY+276*(grainRandom()-.5),x=sunX+270*(grainRandom()-.5);
    brush.strokeStyle=i%3?"#74271c18":"#ffdc9b32";
    brush.lineWidth=.25+grainRandom();
    brush.beginPath();brush.moveTo(x,y);
    brush.quadraticCurveTo(x+7,y-1,x+8+grainRandom()*44,y+grainRandom()*1.7);brush.stroke();
  }
  brush.restore();
  // Distant ridges are engraved once on the far plate. Successive bands
  // fade into valley haze so the sun sets behind a broken, forested skyline.
  const rock=randomStream(177);
  const far=ranges[0],erosion=printField(860);
  for(let k=0;k<4;k++){
    const ridge=[];
    let rough=0;
    for(let x=-1450;x<=1550;x+=2){
      rough=.83*rough+(rock()-.5)*(3+k*.64);
      const folded=erosion(.0036*x,k*2+1.6)*114+erosion(.012*x,2.4*k)*59;
      const dip=erosion(.00073*x,33+k)*.34;
      const y=251+k*59+37*Math.cos(x*.0057-k*1.6+3)+folded
        +16*erosion(x*.044,k+7)+10*erosion(x*.092,k*1.5)+rough*(.68+dip);
      const fault=Math.abs(erosion(x*.015,k-.8)+.33*erosion(x*.067,k));
      ridge.push([x,y+fault*(16+5*Math.cos(x*.113)+2*Math.sin(x*.28))]);
    }
    const shade=far.createLinearGradient(0,170+k*60,0,410+k*60);
    shade.addColorStop(0,dark?"#98c2be58":k?"#34565a99":"#5f77766c");
    shade.addColorStop(.6,dark?"#81bbb92a":"#66858848");
    shade.addColorStop(1,dark?"#96baba00":"#e6dcc000");
    far.fillStyle=shade;far.beginPath();far.moveTo(-1450,800);
    for(const p of ridge)far.lineTo(...p);
    far.lineTo(1550,800);far.closePath();far.fill();
    far.strokeStyle=dark?"#aed4c8":"#244449";
    for(const [x,y] of ridge){
      if(rock()<.35)continue;
      far.globalAlpha=.05+rock()*.22;
      far.lineWidth=.4+rock()*.7;
      const run=rock()*76;
      // Broken scree follows a common bedding plane on each slope.
      const dip=-.46+.33*Math.sin(x*.022+k);
      far.beginPath();far.moveTo(x,y);
      for(let j=1;j<=6;j++){
        const d=run*j/6;
        far.lineTo(x+d*dip+rock()*3,y+d);
        if(rock()<.22)far.moveTo(x+d*dip+2,y+d+3);
      }
      far.stroke();far.globalAlpha*=.45;
      far.beginPath();far.moveTo(x,y);far.quadraticCurveTo(x-3,y+run*.48,x-run*.55,y+run);far.stroke();
      if(erosion(x*.017,11+k)>.056){
        // Short cross-cuts collect in shaded clefts. A pair of broken
        // edges gives each shadow a harder lip and a softer return.
        far.globalAlpha=.059+rock()*.106;
        far.beginPath();
        for(let n=0;n<6;n++){
          const a=run*(n+rock())/7,X=x+a*dip,Y=y+a;
          far.moveTo(X-1,Y);
          far.quadraticCurveTo(X+1.6,Y+1,X+rock()*9,Y+1+rock()*5);
        }
        far.stroke();
      }
      if(k<1||erosion(x*.007,k*2+3)<-.057)continue;
      const size=(2.6+rock()**2*14.4)*k*.79;
      far.globalAlpha=.14+rock()*.42;
      fir(far,x,y+1.4,size,rock);
      if(size>17&&rock()<.36)fir(far,x+rock()*4,y+1,size*.67,rock);
    }
    far.globalAlpha=1;
  }
  // A very light tonal wash beneath each ridge separates distance from foreground.
  for(let layer=0;layer<ranges.length;layer++){
    const wash=ranges[layer],base=layer*2,gradient=wash.createLinearGradient(0,165,0,690);
    gradient.addColorStop(0,"rgba(79,106,108,0)");
    gradient.addColorStop(.45,dark?"rgba(130,170,174,.045)":"rgba(54,91,94,.036)");
    gradient.addColorStop(.8,dark?"rgba(130,170,174,.025)":"rgba(54,91,94,.020)");
    gradient.addColorStop(1,"rgba(79,106,108,0)");
    wash.fillStyle=gradient;wash.beginPath();
    for(let u=-1450;u<=1550;u+=10){const a=u<0?u*.00029:u>1000?1+(u-1000)*.00055:u/1000;const y=contourHeight(a,base,0,base*2)+Math.max(0,-u)*.045;if(u===-1450)wash.moveTo(u,y);else wash.lineTo(u,y);}
    for(let u=1550;u>=-1450;u-=10){const a=u<0?u*.00029:u>1000?1+(u-1000)*.00055:u/1000;wash.lineTo(u,contourHeight(a,base,.8,base*2)+Math.max(0,-u)*.045+20);}
    wash.closePath();wash.fill();
  }
  const fibres=randomStream(147);
  // Separate contours at the crest and allow them to gather into pools of ink.
  for (let k = 0; k < 6; k++) {
    brush = ranges[Math.floor(k / 2)];
    const color = [
      ink,
      ink,
      dark ? "#658ba3" : "#447478",
      ink,
      dark ? "#f9cf8b" : "#b78746",
      ink,
    ][k];
    brush.strokeStyle = color;
    const rows = [95, 185, 170, 240, 48, 140][k];
    for (let j = 0; j < rows; j++) {
      const t = j / rows,
        phase = 0.009 * j + k * 2;
      brush.globalAlpha =
        (0.25 + 0.7 * r()) * [0.35, 0.76, 0.76, 0.97, 0.94, 0.64][k];
      const weight=.235+r()**3*1.86;
      brush.lineWidth=weight;
      const start = -1370 + r() ** 2 * 850 + 35 * Math.sin(phase),
        end = 1490 - r() ** 2 * 390;
      brush.beginPath();
      for (let u = start; u < end; u += 4) {
        const a = u < 0 ? u * 0.00029 : u > 1000 ? 1 + (u - 1000) * 0.00055 : u / 1000,
          b = Math.sin(Math.PI * Math.max(0, Math.min(1, a)));
        let v = contourHeight(a, k, t, phase);
        // The very same stroke continues into the paper, opening into wider
        // spacing beneath the copy instead of terminating at a canvas edge.
        v += Math.max(0, -u) * 0.045 + 52 * t * (1 - Math.exp(-Math.max(0, -u) / 300));
        const stress=erosion((u+21*t)*.016,k+.45*t);
        v+=b*(9.6*stress+4.1*erosion(u*.045+1.18*t,k+.17*t));
        v+=(.64+.82*stress)*Math.sin(u*.078+k+t*6)+r()*(.65+.65*t);
        if(fibres()<.017){
          brush.stroke();brush.beginPath();brush.moveTo(u,v);
          brush.lineWidth=weight*(.27+fibres()*1.21);
        }
        if (u === start || r() < .019-.021*stress) {
          brush.moveTo(u, v);
        } else {
          brush.lineTo(u, v);
        }
      }
      brush.stroke();
    }
  }
  // Short counterstrokes collect in sheltered folds of the foreground ridge.
  // Leave the sun and the open paper outside the engraved band untouched.
  brush=ranges[2];
  brush.strokeStyle=ink;
  const burin=randomStream(92163);
  for(let patch=0;patch<42;patch++){
    const centre=.13+burin()*.84,row=.12+.65*burin(),span=8+burin()*21;
    brush.globalAlpha=.13+.15*burin();
    brush.lineWidth=.34+.29*burin();
    brush.beginPath();
    for(let offset=-span;offset<span;offset+=2+burin()*2.2){
      const x=centre*1000+offset,a=x/1000;
      const phase=row*140*.009+10;
      const y=contourHeight(a,5,row,phase);
      const slope=(contourHeight(a+.002,5,row,phase)-y)*.5;
      const length=(2+4*burin())*(1-Math.abs(offset)/span);
      const lean=Math.max(-1.3,Math.min(1.3,slope))*.65;
      brush.moveTo(x,y);
      brush.lineTo(x+length*(.55-lean),y+length*(1+.35*lean));
    }
    brush.stroke();
  }
  brush.globalAlpha = 0.48;
  flecks(brush, r, 218, 402, 205, 127, 2450, ink);
  flecks(brush, r, 857, 260, 134, 176, 1600, ink);
  flecks(brush, r, 469, 482, 344, 108, 1550, dark ? "#f3c780" : "#b37835");
  brush.globalAlpha = 1;
  // Taper pigment, not the DOM element. The sun retains full contrast.
  for (const layer of ranges) {
    layer.save();
    layer.globalCompositeOperation = "destination-in";
    layer.globalAlpha = 1;
    const g = layer.createLinearGradient(WORLD.left, 0, WORLD.left + WORLD.width, 0);
    for (const [x, a] of [[-1450,0],[-1000,0.065],[-650,0.13],[-350,0.24],[-100,0.48],[180,0.88],[480,1],[850,1],[1080,0.75],[1300,0.22],[1550,0]]) {
      g.addColorStop((x - WORLD.left) / WORLD.width, "rgba(0,0,0," + a + ")");
    }
    layer.fillStyle = g;
    layer.fillRect(WORLD.left, WORLD.top, WORLD.width, WORLD.height);
    layer.restore();
  }
  const paper=sheetFibres();
  return {
    c,
    dark,
    paper,
    mists:[printMist(dark,15),printMist(dark,323),printMist(dark,79)],
    wake: createInkWake(),
    scratch: document.createElement("canvas"),
    sun: sun.canvas,
    ranges: ranges.map((b) => b.canvas),
    ink,
  };
}
function drawPrint(canvas, n) {
  const c = studio(canvas, 440, 440),
    r = randomStream(112 + n);
  const [bg, fg] = [
    ["#15343f", "#b1d6c9"],
    ["#ddc9aa", "#9a3821"],
    ["#292435", "#eab582"],
    ["#a1b5b1", "#103c46"],
  ][n % 4];
  c.fillStyle = bg;
  c.fillRect(0, 0, 440, 440);
  c.strokeStyle = fg;
  for (let j = 0; j < 640; j++) {
    c.globalAlpha = 0.03 + r() * 0.46;
    c.lineWidth = 0.2 + r() * 0.85;
    c.beginPath();
    let a = j / 640;
    if (!n) {
      let y = r() * 440,
        x = r() * 530 - 90;
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + 65,
        y + 10 * Math.sin(x * 0.021),
        x + r() * 178,
        y,
      );
    } else if (n === 1) {
      c.ellipse(
        222 + 30 * Math.cos(a * 7),
        218,
        57 + 100 * a,
        159 - a * 45,
        a * 3.1,
        -0.8,
        3.8,
      );
    } else if (n === 2) {
      c.moveTo(-5, a * 490);
      c.bezierCurveTo(250, 420 - a * 95, 175, 20 + a * 140, 450, 460 - a * 492);
    } else {
      c.moveTo(a * 440, 470);
      c.bezierCurveTo(500 - a * 370, 206, 35 + 327 * a, 250, 86 + 248 * a, -20);
    }
    c.stroke();
  }
  c.globalAlpha = 0.4;
  flecks(c, r, 207, 230, 300, 300, 5600, fg);
  if (!n) {
    c.globalAlpha = 1;
    c.fillStyle = "#f9b882";
    c.beginPath();
    c.moveTo(302, 185);
    c.quadraticCurveTo(252, 211, 203, 200);
    c.quadraticCurveTo(149, 190, 115, 224);
    c.quadraticCurveTo(164, 257, 220, 223);
    c.lineTo(259, 208);
    c.lineTo(312, 226);
    c.lineTo(287, 204);
    c.fill();
    c.fillStyle = bg;
    c.beginPath();
    c.arc(139, 222, 3, 0, 7);
    c.fill();
    for (let i = 0; i < 5; i++) {
      c.globalAlpha = 0.65 - i * 0.12;
      c.beginPath();
      c.ellipse(172, 220, 85 + i * 34, 38 + i * 18, -0.13, 0, 7);
      c.stroke();
    }
  }
}

// A migration is a collection of independent lives, not a repeating timeline.
function createMigration(random = Math.random) {
  let clock = 0, next = 2 + random() * 5, serial = 0;
  let birds = [];
  const cap = 16;
  let entryX = 0;
  function sample(b) {
    const p = (clock - b.born) / b.duration;
    if (p < 0 || p >= 1) return null;
    const depth = (1 - p) ** 1.24;
    const gust = Math.sin(clock * b.drift + b.phase) * 9 * depth * Math.sin(Math.PI * p);
    const x = b.tx + (b.sx - b.tx) * depth + gust + b.dx;
    const y = b.ty + (b.sy - b.ty) * depth
      - b.arch * Math.sin(Math.PI * p) + gust * 0.6 + b.dy;
    // Fold the primaries on the recovery stroke and reach on the downbeat.
    const lift=operatorPath(clock*b.glide*.39,b.id+12);
    const strength=Math.min(1,Math.max(0,.64+lift*2.7));
    const cycle=clock*b.beat+b.phase+.58*Math.sin(clock*b.drift+b.phase)+lift*.71;
    const flap=(Math.sin(cycle)+.19*Math.sin(cycle*2-.5))*strength;
    return {
      id: b.id, x, y, p, depth,
      scale: b.size * (0.13 + 1.22 * depth),
      alpha: Math.min(1, (1 - p) / 0.17) * (0.42 + 0.58 * depth),
      bank:b.bank+.081*Math.sin(clock*b.drift+b.phase)+b.dy*.004+b.vy*.012,
      reach:1-.23*strength*Math.max(0,Math.cos(cycle-.58)),
      wing:-3.8+13*flap,wrist:-3+5.9*Math.sin(cycle+.62)*strength,
    };
  }
  function spawn() {
    const chance = random();
    const count = chance < 0.48 ? 1 : chance < 0.87 ? 2 + Math.floor(random() * 2) : 4 + Math.floor(random() * 3);
    const entry = 65 + random() * 150;
    const targetX = 510 + random() * 185;
    const targetY = 100 + random() * 110;
    const duration = 22 + random() * 18;
    const group=serial;
    for (let i = 0; i < count && birds.length < cap; i++) {
      birds.push({
        id: serial++, born: clock + i * (0.45 + random() * 0.95),
        sx: entryX - 40 - random() * 36 - i * 10,
        sy: entry + (random() - 0.5) * 42 + i * 6,
        tx: targetX + (random() - 0.5) * 90,
        ty: targetY + (random() - 0.5) * 54,
        duration: duration + (random() - 0.5) * 8,
        size: 0.52 + random() * 0.75,
        phase: random() * Math.PI * 2,
        beat: 4.1 + random() * 3.2,
        glide: 0.55 + random() * 0.8,
        drift: 0.18 + random() * 0.38,
        arch: 14 + random() * 38,
        bank: (random() - 0.5) * 0.38,
        dx:0,dy:0,vx:0,vy:0,group,
      });
    }
    // Long, irregular silences alternate with occasional overlapping arrivals.
    next = clock + (random() < 0.3 ? 43 + random() * 25 : 9 + random() * 25);
  }
  function advance(dt, influence = null) {
    dt = Math.max(0, Math.min(0.2, dt));
    clock += dt;
    birds = birds.filter(b => clock < b.born + b.duration);
    if (clock >= next) spawn();
    for (const b of birds) {
      const s = sample(b);
      if (!s) continue;
      let tx = 0, ty = 0;
      if (influence && influence.power > 0) {
        const d = Math.hypot(s.x - influence.x, s.y - influence.y);
        const strength = Math.max(0, 1 - d / 110) * influence.power * s.depth;
        tx = Math.sign(s.x - influence.x) * strength * 9;
        ty = Math.sign(s.y - influence.y) * strength * 15;
      }
      // Separation at close range, weaker entrainment in the neighbour's
      // uplift. Steering acts on velocity and cannot reset the lifetime.
      for(const other of birds){
        if(b===other||b.group!==other.group)continue;
        const q=sample(other);
        if(!q)continue;
        const dx=q.x-s.x,dy=q.y-s.y,d=Math.hypot(dx,dy);
        const separation=Math.max(0,1-d/(16+31*s.depth));
        const spacing=Math.max(0,1-d/162);
        const k=.061*spacing-1.42*separation;
        tx+=dx*k+.22*spacing*(other.vx-b.vx);
        ty+=dy*k+.24*spacing*(other.vy-b.vy);
      }
      b.vx+=dt*(2.84*(tx-b.dx)-2.69*b.vx);
      b.vy+=dt*(3.46*(ty-b.dy)-2.91*b.vy);
      b.dx+=dt*b.vx;b.dy+=dt*b.vy;
    }
  }
  return {
    advance,
    setEntry: (x) => { if (Number.isFinite(x)) entryX = Math.min(0, x); },
    positions: () => birds.map(sample).filter(Boolean),
    count: () => birds.length,
  };
}
function flight(c, migration, ink) {
  c.fillStyle = ink;
  for (const b of migration.positions()) {
    const {x, y, scale, alpha, bank, wing} = b;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(bank);
    c.scale(scale, scale);
    const wrist=b.wrist;
    for(const side of [-1,1]){
      c.save();c.scale(side*b.reach*(1+side*.4*bank),1);c.rotate(side*bank*.22);
      c.beginPath();c.moveTo(.4,-1.2);
      c.bezierCurveTo(3,-2.4,6,wrist-2.3,9,wrist-1.2);
      c.quadraticCurveTo(14,.46*wing+.54*wrist-1,18,wing);
      for(let i=0;i<4;i++){
        c.quadraticCurveTo(15-i*1.14,wing*.39+wrist*.61+i*.51,12-i*.68,wrist+i*.72);
        c.lineTo(17-i*1.27,wing+(wrist-wing)*.17*i+1.1+i*.71);
      }
      c.quadraticCurveTo(8,wrist+3.3,4,1.9);c.lineTo(.65,1.1);c.fill();c.restore();
    }
    c.beginPath();c.moveTo(-2.74,5.6);c.lineTo(-1.25,2.1);
    c.bezierCurveTo(-2.1,.2,-1.35,-1.8,-.81,-2.79);
    c.quadraticCurveTo(-.22,-4.43,.88,-3.56);c.lineTo(1.79,-4.13);
    c.lineTo(1.15,-3.12);c.bezierCurveTo(2.07,-1.43,1.68,.37,1.23,1.91);
    c.lineTo(2.83,5.21);c.lineTo(-.13,4.59);c.fill();
    c.restore();
  }
}
// Geometry is expressed in CSS pixels. The stage spans the entire hero,
// while the sun retains its existing relative scale and focal position.
function landscapeGeometry(width, height, sceneX, sceneY, sceneW) {
  return { width, height, x: sceneX, y: sceneY, scale: Math.max(0.01, sceneW / 1000) };
}
// Keep the sun fully in view, with continuous engraved terrain beyond the focal area.
function fullLandscapeGeometry(width,height,rtl=false){
  const portrait=width<height*.9;
  const scale=Math.max(.01,Math.min(width/(portrait?850:950),height/620));
  const x=width*(portrait?.5:rtl?.42:.58)-608*scale;
  const y=height*(portrait?.40:.29)-201*scale;
  return landscapeGeometry(width,height,x,y,scale*1000);
}
function worldPoint(geometry, x, y) {
  return { x: (x - geometry.x) / geometry.scale, y: (y - geometry.y) / geometry.scale };
}
function drawPlate(c, plate, offsetX = 0, offsetY = 0) {
  const b=plate.printBounds||WORLD,m=c.getTransform();
  const x=b.left+offsetX,y=b.top+offsetY;
  // With the vertical registration transform, x is independent of y.
  const scale=plate.width/b.width;
  const left=Math.max(0,Math.floor((-m.e/m.a-x)*scale)-1);
  const end=Math.min(plate.width,Math.ceil(((c.canvas.width-m.e)/m.a-x)*scale)+1);
  if(end>left)c.drawImage(plate,left,0,end-left,plate.height,x+left/scale,y,(end-left)/scale,b.height);
}
// Subtle full-width filaments are drawn on the SAME stage as the landscape.
function drawAtmosphere(c, geometry, time, dark, rtl, paper) {
  const {width: w, height: h} = geometry;
  const output=c,m=c.getTransform(),canvas=c.canvas;
  let cache=paper.base;
  if(!cache||cache.width!==canvas.width||cache.height!==canvas.height||cache.x!==geometry.x||cache.y!==geometry.y){
    cache=paper.base=document.createElement("canvas");
    cache.width=canvas.width;cache.height=canvas.height;cache.x=geometry.x;cache.y=geometry.y;
    c=cache.getContext("2d",{alpha:false});c.setTransform(m);
    // The entire screen is a living paper environment.
    const wash=c.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,dark?"#17252c":"#f2e7d5");wash.addColorStop(.48,dark?"#25383c":"#f8f0df");wash.addColorStop(1,dark?"#142a30":"#d6dbcd");
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){
      const x=w*(.12+j*.38+.075*Math.sin(j*2.4)),y=h*(.16+j*.29+.05*Math.cos(j));
      const radius=Math.max(w,h)*.7;
      const g=c.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,dark?(j===0?"rgba(191,133,91,.10)":"rgba(91,147,151,.14)"):(j===0?"rgba(194,124,70,.10)":"rgba(91,137,126,.13)"));
      g.addColorStop(1,"rgba(100,130,130,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
    }
    if(paper){const texture=c.createPattern(paper,"repeat");if(texture){c.fillStyle=texture;c.globalAlpha=dark?.275:.51;c.fillRect(0,0,w,h);c.globalAlpha=1;}}
    // Localized mist and warm reflected pigment, not a flat opaque backdrop.
    const gx=geometry.x+geometry.scale*608,gy=geometry.y+geometry.scale*201;
    const radius=Math.max(1,geometry.scale*485);
    const veil=c.createRadialGradient(gx,gy,0,gx,gy,radius);
    veil.addColorStop(0,dark?"rgba(157,111,76,.055)":"rgba(209,154,92,.065)");
    veil.addColorStop(.65,dark?"rgba(91,126,133,.035)":"rgba(148,162,150,.035)");
    veil.addColorStop(1,"rgba(148,162,150,0)");
    c.fillStyle=veil;c.fillRect(gx-radius,gy-radius,radius*2,radius*2);
  }
  c=output;
  c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(cache,0,0);c.restore();
}
// Every impression is registered against the same slowly drifting press.
// Cubic interpolation makes the operator drift continuous across samples.
const operatorPath=printField(9712);
// Every artistic dimension owns a continuous response, position and velocity.
// Selecting a dimension only changes its target; it never replaces the live state.
function springTo(s, target, rate, dt) {
  const displacement = s.value - target;
  const momentum = s.velocity + rate * displacement;
  const decay = Math.exp(-rate * dt);
  s.value = target + (displacement + momentum * dt) * decay;
  s.velocity = (s.velocity - rate * momentum * dt) * decay;
}
function createPresence(anchors) {
  const spring = value => ({value, velocity: 0});
  const channels = anchors.map(([x, y]) => ({
    x: spring(x), y: spring(y), amount: spring(0),
    targetX: x, targetY: y, impulse: 0,
  }));
  function excite(i, x, y, power) {
    const field = channels[i];
    field.targetX = x;
    field.targetY = y;
    field.impulse = Math.max(field.impulse, Math.max(0, Math.min(1, power)));
  }
  function move(i, x, y) {
    channels[i].targetX = x;
    channels[i].targetY = y;
  }
  function step(dt, sustained = null, reduced = false) {
    for (let i = 0; i < channels.length; i++) {
      const field = channels[i];
      const target = Math.max(field.impulse, sustained?.index === i ? sustained.power : 0);
      if (reduced) {
        field.amount.value = target;
        field.x.value = field.targetX;
        field.y.value = field.targetY;
        field.amount.velocity = field.x.velocity = field.y.velocity = 0;
      } else {
        springTo(field.amount, target, 4.5, dt);
        springTo(field.x, field.targetX, 5, dt);
        springTo(field.y, field.targetY, 5, dt);
        field.impulse *= Math.exp(-dt * 0.84);
      }
    }
  }
  function sample() {
    return channels.map(field => ({
      x: field.x.value, y: field.y.value,
      amount: Math.max(0, Math.min(1, field.amount.value)),
    }));
  }
  return {excite, move, step, sample};
}

// A shallow ink wash in world space. Velocity is in grid cells per second.
// Pigment follows the projected flow, wicks along fibres and fades into the
// sheet. Only the fine lines are displaced by the wash.
function createInkWake() {
  const w=168,h=54,cell=15,left=-1090,top=-82;
  const array=()=>new Float32Array(w*h);
  let u=array(),v=array(),dye=array(),u0=array(),v0=array(),d0=array();
  let pressure=array(),next=array();
  const curl=array(),div=array();
  const step=1/45;
  let last=0,carry=0,px,py,energy=0,film,pixels;
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  function sample(values,x,y){
    x=clamp(x,.001,w-1.001);y=clamp(y,.001,h-1.001);
    const i=x|0,j=y|0,n=j*w+i,a=x-i,b=y-j;
    return (values[n]*(1-a)+values[n+1]*a)*(1-b)
      +(values[n+w]*(1-a)+values[n+w+1]*a)*b;
  }
  function solve(field,t) {
    const x=(field.x-left)/cell,y=(field.y-top)/cell;
    const dx=clamp((x-(px??x))/step,-17,17);
    const dy=clamp((y-(py??y))/step,-17,17);
    px=x;py=y;
    // A compact dipole around the nib. Momentum follows the gesture.
    for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
      const n=j*w+i,X=i-x,Y=j-y,r=X*X+Y*Y;
      const backX=i-u[n]*step,backY=j-v[n]*step;
      const a=r<196?step*field.amount*Math.exp(-r*.036):0;
      const impulse=Math.cos(t*1.38)*2.1+4;
      u0[n]=sample(u,backX,backY)*.964+a*(dx*1.31+15-Y*impulse);
      v0[n]=sample(v,backX,backY)*.963+a*(dy*1.31+X*impulse);
      const wet=sample(dye,backX,backY);
      const diffusion=(dye[n-1]+dye[n+1]-2*dye[n])*.054+
        (dye[n-w]+dye[n+w]-2*dye[n])*.021;
      d0[n]=clamp(wet*.973+diffusion+a*.75,0,1);
    }
    for(let n=w+1;n<w*(h-1)-1;n++){
      curl[n]=.5*(v0[n+1]-v0[n-1]-u0[n+w]+u0[n-w]);
    }
    for(let j=1;j<h-1;j++)for(let n=j*w+1;n<(j+1)*w-1;n++){
      const gx=Math.abs(curl[n+1])-Math.abs(curl[n-1]);
      const gy=Math.abs(curl[n+w])-Math.abs(curl[n-w]);
      const k=.029*curl[n]/Math.sqrt(.0001+gx*gx+gy*gy);
      u0[n]+=gy*k;v0[n]-=gx*k;
      div[n]=.5*(u0[n+1]-u0[n-1]+v0[n+w]-v0[n-w]);
    }
    for(let it=0;it<5;it++){
      for(let j=1;j<h-1;j++)for(let n=j*w+1;n<(j+1)*w-1;n++){
        next[n]=.25*(pressure[n-1]+pressure[n+1]+pressure[n+w]+pressure[n-w]-div[n]);
      }
      const prev=pressure;pressure=next;next=prev;
    }
    energy=0;
    for(let j=1;j<h-1;j++)for(let n=j*w+1;n<(j+1)*w-1;n++){
      u[n]=clamp(u0[n]-.5*(pressure[n+1]-pressure[n-1]),-22,22);
      v[n]=clamp(v0[n]-.5*(pressure[n+w]-pressure[n-w]),-22,22);
      energy=Math.max(energy,d0[n]);
    }
    const old=dye;dye=d0;d0=old;
  }
  const wake={
    get density(){return energy},
    offset(x,y){
      if(energy<.001)return 0;
      return clamp(1.43*sample(v,(x-left)/cell,(y-top)/cell),-6,6);
    },
    stain(c,dark){
      if(energy<.003)return;
      if(!film){
        film=document.createElement("canvas");film.width=w;film.height=h;
        pixels=film.getContext("2d").createImageData(w,h);
      }
      const data=pixels.data;
      for(let i=0;i<dye.length;i++){
        data[i*4]=dark?169:22;data[i*4+1]=dark?193:65;data[i*4+2]=dark?190:72;
        data[i*4+3]=Math.min(33,dye[i]*70);
      }
      film.getContext("2d").putImageData(pixels,0,0);
      c.drawImage(film,left-cell*.5,top-cell*.5,w*cell,h*cell);
    }
  };
  return (time,field)=>{
    carry+=clamp(time-last,0,.1);last=time;
    while(carry>=step){
      carry-=step;
      if(field.amount>.0005||energy>.0005)solve(field,time-carry);
      else{px=py=undefined;energy=0}
    }
    return wake;
  };
}

function etchedLines(){
  const lines=[];
  for(let j=0;j<35;j++){
    const q=j/35,data=new Float32Array(451*5);
    for(let i=0;i<=450;i++){
      const u=i*6-1250;
      const a=u<0?u*.00029:u>1000?1+(u-1000)*.00055:u/1000;
      data[i*5]=445-175*a+70*Math.sin(6*a+q*1.2)+40*Math.cos(13*a+q*2)+76*q;
      data[i*5+1]=Math.sin(Math.max(0,Math.min(1,a))*Math.PI);
      data[i*5+2]=Math.sin(17*a+3*q);
      data[i*5+3]=Math.cos(17*a+3*q);
      data[i*5+4]=.94+.06*Math.sin(u*.035+q*23);
    }
    lines.push(data);
  }
  return lines;
}
let etchedCache;
function filaments(c,t,energy,x,y,sound,touch,wake) {
  const dark=night.matches;
  const lines=etchedCache??=etchedLines();
  const m=c.getTransform(),lo=Math.max(0,Math.floor(((-m.e-16)/m.a+1250)/6));
  const hi=Math.min(450,Math.ceil(((c.canvas.width-m.e+16)/m.a+1250)/6));
  const sint=Math.sin(t*1.25),cost=Math.cos(t*1.25);
  wake.stain(c,dark);
  c.save();
  const shades=[dark?"#ffcd83":"#b57834",dark?"#a1c8cc":"#164759"].map(color=>{
    const f=c.createLinearGradient(-1300,0,1450,0);
    for(const [x,a] of [[0,"00"],[.18,"16"],[.38,"48"],[.60,"ff"],[.82,"ff"],[1,"00"]])f.addColorStop(x,color+a);
    return f;
  });
  for(let j=0;j<lines.length;j++){
    const q=j/35,line=lines[j],weight=Math.sin(q*Math.PI);
    c.strokeStyle=shades[j%4?1:0];
    c.lineWidth=.48+q*.69;
    c.globalAlpha=.183+.234*energy;
    c.beginPath();
    for(let i=lo;i<=hi;i++){
      const k=i*5,u=i*6-1250,sweep=line[k];
      const resonance=sound>.001?sound*32*Math.sin(u*.071-t*3+q*4)*Math.cos(.018*u-t*.6):0;
      const pull=touch>.001&&Math.abs(u-x)<345?touch*Math.exp(-(((u-x)/105)**2+((y-sweep)/115)**2))
        *Math.max(-46,Math.min(46,y-sweep))*.66:0;
      const drift=(8+energy*14)*(line[k+2]*cost-line[k+3]*sint)*line[k+4];
      const v=sweep+line[k+1]*(drift+resonance)+pull+wake.offset(u,sweep)*weight;
      if(i===lo)c.moveTo(u,v);else c.lineTo(u,v);
    }
    c.stroke();
  }
  c.restore();
}
// Bend only the ink under pressure. The temporary strip has integer pixel
// boundaries, and the untouched areas take a direct path to the print.
function bendPlate(c,plate,field,time,offsetX,offsetY,scratch) {
  if(field.amount<.001){drawPlate(c,plate,offsetX,offsetY);return}
  const px=plate.width/WORLD.width,py=plate.height/WORLD.height;
  const spread=76+42*field.amount,step=5;
  const left=Math.max(0,Math.floor(((field.x-2.7*spread-WORLD.left)*px)/step)*step);
  const end=Math.min(plate.width,Math.ceil(((field.x+2.7*spread-WORLD.left)*px)/step)*step);
  if(left>=end){drawPlate(c,plate,offsetX,offsetY);return}
  const y=WORLD.top+offsetY,x=WORLD.left+offsetX;
  if(left)c.drawImage(plate,0,0,left,plate.height,x,y,left/px,WORLD.height);
  if(end<plate.width)c.drawImage(plate,end,0,plate.width-end,plate.height,x+end/px,y,(plate.width-end)/px,WORLD.height);
  if(scratch.width<end-left||scratch.height!==plate.height){
    scratch.width=Math.ceil(648*px)+step*2;scratch.height=plate.height;
  }
  const b=scratch.getContext("2d");
  b.clearRect(0,0,end-left,plate.height);
  for(let i=left;i<end;i+=step){
    const w=Math.min(step,end-i),u=WORLD.left+(i+w*.5)/px;
    const wave=field.amount*Math.exp(-(((u-field.x)/spread)**2))*(3.46*Math.sin(u*.026-time*2.4)+1.2*Math.sin(u*.057+time*1.15));
    b.drawImage(plate,i,0,w,plate.height,i-left,wave*py,w,plate.height);
  }
  c.drawImage(scratch,0,0,end-left,plate.height,x+left/px,y,(end-left)/px,WORLD.height);
}
function impression(plates, state) {
  const { c, sun, ranges, ink } = plates;
  const { time: t, fields, migration } = state;
  const [word, image, sound, motion, touch] = fields;
  const sunEnergy = Math.min(1, word.amount + image.amount);
  const terrainEnergy = Math.min(1, sound.amount + touch.amount);
  const sunDX = word.amount * (word.x - 608) + image.amount * (image.x - 608);
  const sunDY = word.amount * (word.y - 201) + image.amount * (image.y - 201);
  const terrainDX = sound.amount * (sound.x - 500) + touch.amount * (touch.x - 500);
  const terrainDY = sound.amount * (sound.y - 335) + touch.amount * (touch.y - 335);
  const sway=operatorPath(t*.29,4)+.48*operatorPath(t*.77,8);
  const rise=operatorPath(t*.32,7);
  c.save();
  c.translate(
    608 + 2.5 * sway + sunDX * 0.017,
    201 + 2 * rise + sunDY * 0.025,
  );
  const scale = 1 + 0.038 * image.amount + 0.0025 * sway;
  c.scale(scale, scale);
  drawPlate(c, sun, -608, -201);
  c.restore();
  flight(c, migration, ink);
  ranges.forEach((range, k) => {
    const direction = k === 1 ? -1 : 1;
    c.save();
    c.translate(500, 340);
    const lift = terrainDY * 0.018;
    c.translate(
      (sway+.41*operatorPath(t*.28,k))*(2+k*1.8+terrainEnergy*2) +
        direction * terrainDX * 0.007,
      (rise+.37*operatorPath(t*.25,k+13))*(1.9+k*1.3+terrainEnergy*2) + (lift * (k + 1)) / 3,
    );
    c.transform(
      1,
      direction * (0.001 * sway + terrainEnergy * 0.002 * Math.sin(t * 1.13 + k)),
      0,
      1 +
        0.002 * Math.cos(t * (0.26 + k * 0.044) + k) +
        direction * sound.amount * 0.004 * Math.sin(t * 2),
      0,
      0,
    );
    c.globalAlpha = 1;
    if (k === 1) bendPlate(c, range, sound, t, -500, -340, plates.scratch);
    else drawPlate(c, range, -500, -340);
    c.restore();
    if(k<2){
      c.save();
      const high=operatorPath(t*.122,k+18);
      const drift=operatorPath(t*.083,k+21)*168;
      c.globalAlpha=k?.36:.87;
      c.drawImage(plates.mists[k],-880+drift,258+k*88+high*22,2030,131);
      c.globalAlpha=k?.16:.58;
      c.drawImage(plates.mists[2],-70-drift*.75,203+k*140+high*13,1560,181);
      c.restore();
    }
    if (k === 1) filaments(c, t, terrainEnergy, touch.x, touch.y, sound.amount, touch.amount, plates.wake(t,touch));
  });
}

function drawLivingGlow(c,t,progress,fields,dark,reduced){
  if(progress<.002)return;
  const a=progress, time=reduced?0:t;
  c.save();
  const halo=c.createRadialGradient(608,201,112,608,201,193);
  halo.addColorStop(0,"rgba(196,80,40,0)");
  halo.addColorStop(.42,dark?"rgba(255,154,100,.10)":"rgba(201,78,40,.075)");
  halo.addColorStop(1,"rgba(196,80,40,0)");
  c.globalAlpha=a;c.fillStyle=halo;c.fillRect(410,3,396,396);
  c.globalAlpha=1;
  for(let i=0;i<64;i++){
    const u=i/63, phase=i*2.399963, r=128+38*(.5+.5*Math.sin(i*4.17));
    const x=608+Math.cos(phase+time*.035)*r;
    const y=201+Math.sin(phase+time*.035)*r*.9;
    c.globalAlpha=a*(.035+.13*(.5+.5*Math.sin(time*.7+i)))*(1-u*.35);
    c.fillStyle=i%3===0?"#b78746":dark?"#e9b08a":"#bd432a";
    c.beginPath();c.arc(x,y,.5+(i%5)*.24,0,Math.PI*2);c.fill();
  }
  // Fine threads carry the energy of the visitor's touch into the current.
  const touch=fields[4], ink=fields[2];
  for(let k=0;k<8;k++){
    const b=k/7, power=Math.max(touch.amount,ink.amount);
    c.globalAlpha=a*(.045+.08*power)*(1-b*.45);
    c.strokeStyle=k%3===0?"#b78746":dark?"#c8d6cf":"#42696c";
    c.lineWidth=.65;c.beginPath();
    for(let i=0;i<=100;i++){
      const x=-180+i*14, u=x/1000;
      const y=475+42*Math.sin(u*6+b*2+time*.15)+b*38+
        12*power*Math.exp(-(((x-touch.x)/180)**2))*Math.sin(u*12+time*.5);
      if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.stroke();
  }
  c.restore();
}
