/* Frame 002 — Continuation. Original procedural artwork; no external assets. */
const continuationPoem = {
  fa:["آری زندگی بدون تو ادامه دارد","چو ماهی مرده که راهش به دریا ادامه دارد"],
  en:["Yes, life goes on without you,","Like a dead fish whose journey to the sea goes on."]
};
const riverClamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const riverEase=v=>{v=riverClamp(v);return v*v*(3-2*v)};
function riverJourney(emit=()=>{}) {
  const s={phase:0,age:0,engagement:0,time:0,distance:0,velocity:.032,
    cross:.64,lateral:0,roll:0,angular:0,heave:0,heaveV:0,pitch:0,pitchV:0,yaw:0,yawV:0,bend:0,bendV:0,fins:0,camera:0,opening:0,first:0,second:0,seaEntry:null,departure:0};
  function begin(){
    if(s.phase!==0)return false;
    s.phase=1;s.age=0;emit("first-water-interaction");return true;
  }
  function advance(dt,accompany=false,motion=true){
    dt=riverClamp(dt,0,.1);
    if(motion){
      // Bound the integration step even when a software driver stalls.
      const substeps=Math.max(1,Math.ceil(dt*120)),step=dt/substeps;
      for(let i=0;i<substeps;i++){ s.time+=step; riverDrift(s,step); }
      // The camera lags behind the body: drift is visible in screen space.
      s.camera+=(s.distance-s.camera)*dt*.085;
      if(s.seaEntry!==null)s.departure=s.distance-s.seaEntry;
    }
    const previousAge=s.age;s.age+=dt;
    if(s.phase===1){
      if(previousAge<.65&&s.age>=.65)emit("first-verse-start");
      s.first=riverEase((s.age-.65)/2.5);
      if(s.age>=3.15){s.first=1;s.phase=2;s.age=0;emit("first-verse-complete");}
    }else if(s.phase===2&&s.age>=2.6){
      s.phase=3;s.age=0;emit("fish-discovered");emit("downstream-journey-start");
    }else if(s.phase===3){
      if(accompany)s.engagement=Math.min(10,s.engagement+dt);
      if(s.engagement>=10){s.phase=4;s.age=0;s.seaEntry=s.distance;emit("second-verse-start");}
    }else if(s.phase===4){
      s.second=riverEase(s.age/4.5);
      if(s.age>=4.5){s.second=1;s.phase=5;s.age=0;emit("poem-complete");}
    }
    const target=s.phase>=4?1:s.phase===3?.10+.45*s.engagement/10:s.phase===2?.08:0;
    s.opening+=(target-s.opening)*Math.min(1,dt*.28);
    if(!motion&&s.phase===5)s.opening=1;
  }
  return {s,begin,advance};
}
const riverVertex=`
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`;
const riverFragment=`
uniform vec2 res;
uniform float clock, travel, opening;
uniform vec4 disturbances[8], body, drift;
uniform sampler2D gravel, field, waves;
out vec4 outColor;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float along(float x,float y){
  float a=floor(x),u=smoothstep(0.,1.,fract(x));
  return mix(hash(vec2(a,y)),hash(vec2(a+1.,y)),u);
}
float noise(vec2 p){return texture(field,(p+.5)/256.).r;}
vec3 turbulence(vec2 p){return texture(field,(p+.5)/256.).rgb;}
float fb(vec2 p){
  mat2 m=mat2(1.63,1.21,-1.21,1.63);
  return .57*noise(p)+.28*noise(m*p+8.23)+.15*noise(m*m*p+3.33);
}
vec3 skyColor(vec3 ray){
  float up=max(0.,ray.z);
  vec2 p=ray.xy/(.26+up);
  float c=fb(p*vec2(1.9,3.8)+vec2(6.7+clock*.014,4.2));
  float thin=fb(p*vec2(4.,11.)+vec2(4.+clock*.03,1.));
  vec3 sky=mix(vec3(.25,.34,.42),vec3(.77,.8,.785),smoothstep(.16,.88,c*.8+thin*.2));
  vec3 light=normalize(vec3(-.25,-.41,.88));
  sky+=vec3(.22,.193,.146)*pow(sat(dot(ray,light)),3.);
  return mix(sky,vec3(.61,.681,.695),exp(-up*9.)*.72);
}
vec2 slope(vec2 p,float t,float detail,float sea){
  vec3 current=turbulence(p*vec2(2.4,4.8)+vec2(.06*t,3.));
  vec2 bent=p+(current.xy-.5)*vec2(.062,.04);
  vec2 n=vec2(0.);
  for(int i=0;i<10;i++){
    float k=float(i),f=9.6*pow(1.54,k),a=k*2.399963+1.6;
    vec2 d=normalize(vec2(cos(a)*mix(.48,.8,sea),sin(a)));
    float phase=dot(bent,d)*f+t*sqrt(f)*.38+k*5.31;
    float packet=.37+.63*abs(sin(k*4.77+current.z*3.1+current.y));
    float amp=.102*pow(.839,k)*packet*mix(1.,detail,smoothstep(3.,9.,k));
    n+=d*(cos(phase)+.12*sin(phase*2.))*amp;
  }
  vec2 ripples=turbulence(bent*vec2(15.,54.)+vec2(t*.57,2.)).xy-.5;
  return n+ripples*(.052+.069*current.x)*detail;
}
vec2 banks(vec2 uv,vec2 r,float o){
  float bend=.040*sin(r.x*2.8+1.4)+.036*sin(r.x*5.1-1.6)+.016*(along(r.x*13.,6.)-.5);
  float upper=.16+.10*uv.x+bend+.045*along(r.x*2.6,4.)+.015*along(r.x*28.,1.)-.44*o;
  float lower=.955-.08*uv.x+bend*.7-.043*along(r.x*3.1,10.)+.012*along(r.x*29.,9.)+.31*o;
  return vec2(upper,lower);
}
vec3 stoneBed(vec2 p,float seed){
  vec2 uv=p*vec2(.55,1.26);
  vec3 a=texture(gravel,uv).rgb;
  vec3 b=texture(gravel,mat2(.78,-.31,.31,.78)*uv+.74).rgb;
  return mix(a,b,smoothstep(.37,.63,seed));
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;
  float asp=res.x/res.y,sea=smoothstep(.37,.985,opening),horizon=.205;
  float z=max(.006,uv.y-horizon);
  vec2 r=vec2(uv.x*asp-travel*.62,uv.y);
  vec2 limits=banks(uv,r,opening);
  vec2 bankNoise=turbulence(r*vec2(21.,39.)).rg-.5;
  float bank=max(limits.x-uv.y,uv.y-limits.y)+.018*bankNoise.x+.006*bankNoise.y;
  float shore=exp(-abs(bank)*9.)*(1.-sea);
  float land=smoothstep(-.0014,.002,bank)*(1.-sea);
  vec2 ocean=vec2((uv.x-.5)*asp/(.095+z),1.37/(.075+z));
  vec2 p=mix(r*vec2(1.1,1.32),ocean-vec2(travel*.16,0.),sea);
  vec2 eddy=vec2(sin(r.x*13.+clock*.24),cos(r.y*17.-clock*.35));
  vec2 flow=p+vec2(clock*.092,.022*sin(p.x*3.+clock*.22));
  flow+=.046*vec2(-eddy.y,eddy.x)*exp(-dot(eddy,eddy)*1.6)*(1.-sea)*(.32+shore);
  float detail=mix(1.,smoothstep(.021,.34,z),sea);
#ifdef SAMPLED_WAVES
  vec2 q=flow*vec2(.65,1.21)+.051*eddy;
  vec2 grad=texture(waves,q+vec2(.009,-.014)*clock).xy-.5;
  grad+=texture(waves,q*1.26+vec2(.047,.031)*clock).zw-.5;
  grad*=.45*(.33+.67*detail);
#else
  vec2 grad=slope(flow,clock,detail,sea);
#endif
  for(int i=0;i<8;i++){
    vec4 a=disturbances[i];if(a.w<=0.)break;
    vec2 d=(uv-a.xy)*vec2(asp,1.46);float front=length(d)-a.z*.13;
    grad+=normalize(d+.0001)*sin(front*125.)*exp(-front*front*650.)*max(0.,1.-a.z/3.5)*a.w*.32;
  }
  // A convergent perspective wave train takes over from the stream. Its
  // spectrum loses frequencies smaller than the pixel footprint at range.
  if(sea>.0){
    vec2 seaUV=ocean*vec2(.55,1.36);
    vec2 wind=vec2(clock*.013,-clock*.029);
    vec2 warp=turbulence(mat2(1.7,-.6,.6,1.7)*seaUV+wind).xy-.5;
    vec2 packet=seaUV+.17*warp;
    vec2 swell=texture(waves,packet*.12+wind).xy-.5;
    vec2 chop=texture(waves,mat2(.31,-.17,.17,.31)*packet-wind*1.72).zw-.5;
    vec2 windSea=.28*swell+.27*chop+.066*warp;
    grad=mix(grad,windSea*(.16+.84*smoothstep(.02,.42,z)),sea);
  }
  // Body-length coordinates follow the same projected spine as the mesh.
  vec2 relative=(uv-body.xy)*vec2(asp,1.);
  mat2 basis=mat2(cos(body.w),-sin(body.w),sin(body.w),cos(body.w));
  vec2 b=basis*relative/max(.006,body.z);
  float contact=0.,shadow=0.;
  if(abs(b.x)<1.1&&abs(b.y)<.45&&drift.x>0.){
    b.y-=drift.y*smoothstep(.0,.48,b.x);
    vec2 q=vec2((b.x+.10)*.251,(b.y-.006)*(.94+.48*b.x));
    float sdf=length(q)-.103;
    float side=exp(-abs(sdf)*54.)*drift.x;
    float phase=120.*sdf+clock*(-3.7)+sin(32.*b.x+clock);
    float wake=abs(b.y)-.19*max(0.,b.x+.32)-.047;
    float trail=exp(-abs(wake)*30.)*smoothstep(-.22,.42,b.x)*(1.-smoothstep(.42,1.05,b.x));
    grad+=(normalize(q+.0001)*side*(.29*sin(phase)-.13)+
      vec2(.01,sign(b.y))*.12*trail*sin(wake*168.-clock*4.2))*basis*drift.x;
    contact=side*(.047+.17*pow(sat(cos(phase)),5.));
    shadow=exp(-18.*max(.0,length(q-vec2(.005,-.032))-.055))*drift.x;
  }
  vec3 n=normalize(vec3(-grad,1.));
  vec3 eye=normalize(vec3((uv.x-.5)*.51,-mix(.54,.93,sea),mix(.87,.026+z*.51,sea)));
  vec3 refl=reflect(-eye,n);refl.z=max(.015,refl.z);refl=normalize(refl);
  float fr=.0204+.9796*pow(1.-sat(dot(n,eye)),5.);
#ifdef SAMPLED_WAVES
  vec3 env=turbulence(refl.xy*vec2(4.,6.)+r*vec2(3.2,5.));
  float tree=smoothstep(.22,.85,env.r+shore*.68)*(1.-sea);
  vec3 reflected=mix(vec3(.48,.59,.65)+.27*env.b,vec3(.048,.089,.059),tree*.91);
  vec3 optics=turbulence(r*vec2(4.,7.)+vec2(6.,2.));
  vec3 rock=texture(gravel,(r+grad*.043*(1.-land))*vec2(.55,1.26)).rgb;
  vec3 moss=mix(vec3(.051,.077,.022),vec3(.32,.33,.13),optics.b);
  rock=mix(rock,moss,smoothstep(.4,.87,optics.y)*.43);
  float caustic=.92+.57*exp(-abs(grad.x+grad.y)*63.);
  float shallows=sat(.17+shore+.29*(optics.g-.4))*(1.-sea);
  vec3 deep=mix(vec3(.033,.137,.141),rock*vec3(.72,.924,.89)*caustic+.027,shallows);
  vec3 col=mix(deep,reflected,.105+.72*fr+.18*(1.-tree))*(1.-shadow*.43);
  col=mix(col,rock*(.56+.61*optics.z),land);
#else
  vec3 reflected=skyColor(refl);
  vec2 canopyCoord=r*vec2(3.2,4.7)+refl.xy*vec2(2.7,2.1);
  float canopy=fb(canopyCoord)+.17*noise(canopyCoord*7.9);
  float tree=smoothstep(.30,.75,canopy+shore*.6+.18*abs(refl.x))*(1.-sea);
  reflected=mix(reflected,vec3(.048,.089,.059)+.065*canopy,tree*.95);
  vec3 optics=turbulence(r*vec2(3.,5.9)+vec2(6.,2.));
  float shallows=clamp(.17+shore*.9+.35*(optics.g-.4),0.,1.)*(1.-sea);
  vec3 deep=mix(vec3(.022,.069,.081),vec3(.061,.191,.177),optics.y);
  vec3 col;
  if(sea<.995){
    vec2 refraction=grad*(.024+.044*(1.-shallows))*(1.-land);
    vec3 rock=stoneBed(r+refraction,optics.r);
    float shelf=smoothstep(-.055,.16,bank+.055*(optics.g-.5));
    float algae=fb(r*vec2(21.,35.)+21.);
    vec3 moss=mix(vec3(.051,.077,.022),vec3(.36,.394,.156),algae*algae);
    float growth=smoothstep(.34,.72,algae*.72+.16*optics.y+.25*shelf);
    rock=mix(rock,moss*(.45+rock.g*2.3),growth*.69);
    vec2 net=(r+grad*.015)*vec2(53.,74.);
    float folds=sin(net.x+sin(net.y*.68+clock))+sin(net.y-clock*.82+sin(net.x*.84));
    float caustic=.92+.57*exp(-abs(folds)*7.)*(1.-tree);
    deep=mix(deep,rock*vec3(.70,.945,.87)*caustic+vec3(.016,.039,.037),shallows*.93);
    col=mix(deep,reflected,.115+.74*fr+.18*(1.-tree));
    col*=1.-shadow*.43;
    vec3 earth=rock*(.67+.55*optics.z+.11*bankNoise.y);
    earth*=.66+.48*smoothstep(.0,.045,bank);
    col=mix(col,earth,land);
  }else col=deep;
#endif
  vec3 marine=mix(vec3(.048,.116,.148),reflected,.16+.64*fr);
  marine+=vec3(.11,.125,.138)*sat(grad.y+.07)*detail;
  col=mix(col,marine,smoothstep(.06,.98,sea));
  vec3 light=normalize(vec3(-.26,-.53,.81));
  float glint=pow(sat(dot(refl,light)),190.)*(1.-.91*tree);
  float soft=pow(sat(dot(refl,light)),12.);
  float cap=sin(dot(flow,vec2(34.,165.))+9.*noise(flow*vec2(4.,21.))+clock*1.7);
  float fleck=noise(flow*vec2(167.,283.));
  float driftLight=smoothstep(.57,.94,noise(flow*vec2(3.,47.)))*smoothstep(.67,.89,fleck);
  float foam=exp(-abs(bank+.007)*196.)*(1.-sea)*smoothstep(.57,.84,noise(flow*vec2(12.,38.)))*smoothstep(.42,.86,fleck);
  float band=pow(sat(cap),10.)*(.018+.12*glint)*smoothstep(.37,.8,fleck);
  col+=(vec3(.46,.448,.38)*glint+vec3(.077,.095,.099)*soft*(1.-tree)+contact+
    vec3(.54,.59,.56)*(foam*.54+.13*driftLight+band))*(1.-land)*detail;
  float skyMix=sea*(1.-smoothstep(horizon-.004,horizon+.009,uv.y));
  vec3 skyRay=normalize(vec3((uv.x-.5)*asp*.9,-1.,max(.004,(horizon-uv.y)*2.)));
  if(skyMix>.0001)col=mix(col,skyColor(skyRay),skyMix);
  col=mix(col,vec3(.555,.614,.632),sea*exp(-abs(uv.y-horizon)*17.)*.92);
  col=pow(max(col,vec3(0.)),vec3(.825));
  outColor=vec4(clamp(col,0.,1.),1.);
}
`;
// Shared screen-space projection.
function riverFishPose(s,w,h){
  const lag=Math.max(0,s.distance-s.camera);
  const closeX=(w<h?.60:.715)-.82*lag;
  const sea=riverEase((s.opening-.48)/.52);
  const recede=riverEase(s.departure/1.02);
  const x=(closeX*(1-recede)+.20*recede)*w;
  const y=(s.cross*(1-recede)+.245*recede)*h;
  const size=Math.min(w*.58,h*.54)*(1-.20*sea)*(1-.965*recede);
  const opacity=1-riverEase((s.departure-.88)/.34);
  return {x,y,size,opacity,angle:Math.PI-.226+s.yaw+recede*.20,foreshorten:.90+.10*Math.cos(s.pitch)};
}
// A slow floating dolly. The same transform is applied to water, banks, fish and horizon.
function riverCamera(s,w,h){
  const t=s.time,sea=riverEase((s.opening-.40)/.60);
  const x=w*(.005*Math.sin(t*.19+Math.sin(t*.28))+.0023*Math.sin(t*.63)-.014*s.yaw);
  const y=h*(.005*Math.sin(t*.31+.8)-.005*Math.sin(.8)+.0017*Math.sin(t*.77)+.035*s.heave);
  const angle=.0027*Math.sin(t*.21)+.0018*Math.sin(t*.49)+.004*s.yaw;
  const scale=1.072-.040*sea+.004*Math.sin(t*.17)+
    Math.abs(angle)*Math.max(w/h,h/w)+2*Math.max(Math.abs(x)/w,Math.abs(y)/h);
  return {x,y,angle,scale};
}
function riverCameraPoint(p,w,h,s,inverse=false){
  const c=riverCamera(s,w,h),co=Math.cos(c.angle),si=Math.sin(c.angle);
  let x=p.x-w/2,y=p.y-h/2;
  if(inverse){x-=c.x;y-=c.y;return {x:(x*co+y*si)/c.scale+w/2,y:(-x*si+y*co)/c.scale+h/2};}
  return {x:(x*co-y*si)*c.scale+w/2+c.x,y:(x*si+y*co)*c.scale+h/2+c.y};
}
// Two independent banks of dispersive, periodic wave slopes. Low power
// rasterizers evaluate the same wavelengths from the cache, offset and
// rotated at different group velocities, with spatially varying shear.
function riverWaves(){
  const c=document.createElement("canvas"),n=384;c.width=c.height=n;
  const g=c.getContext("2d"),im=g.createImageData(n,n);
  const a=new Float32Array(n*n*4),cos=Float32Array.from({length:n},(_,i)=>Math.cos(i*Math.PI*2/n));
  for(let j=0;j<20;j++){
    const f=2.15*1.49**(j>>1),angle=1.6+j*2.399963;
    const dx=Math.round(f*.56*Math.cos(angle)),dy=Math.round(f*Math.sin(angle));
    const k=.195*.84**(j>>1)/Math.hypot(dx,dy),off=j%2*2;
    for(let y=0;y<n;y++){
      let i=(y*dy+j*105+n*200)%n;
      for(let x=0,p=y*n*4+off;x<n;x++,p+=4){
        a[p]+=cos[i]*dx*k;a[p+1]+=cos[i]*dy*k;
        i+=dx;if(i<0)i+=n;else if(i>=n)i-=n;
      }
    }
  }
  for(let i=0;i<a.length;i++)im.data[i]=(a[i]+.5)*255;
  g.putImageData(im,0,0);return c;
}
function riverGPU(bed) {
  return studioGL(({gl,surface,software,program,texture})=>{
    const shader=program(riverVertex,(software?"#define SAMPLED_WAVES\n":"")+riverFragment),u=shader.u;
    const noise=document.createElement("canvas");noise.width=noise.height=256;
    const g=noise.getContext("2d"),im=g.createImageData(256,256),random=riverRandom(24334);
    for(let i=0;i<im.data.length;i++)im.data[i]=(i&3)===3?255:random()*256;
    g.putImageData(im,0,0);
    texture(0,bed);texture(1,noise);
    texture(2,riverWaves());
    gl.useProgram(shader.p);gl.uniform1i(u.gravel,0);gl.uniform1i(u.field,1);gl.uniform1i(u.waves,2);
    const values=new Float32Array(32);
    let quality=software?.76:1,slow=0,fast=0,last=0;
    return {draw(ctx,w,h,s,ripples){
      const now=performance.now(),dt=now-last;last=now;
      if(dt>0&&dt<200) {
        slow=dt>35?slow+1:Math.max(0,slow-2);
        fast=dt<20?fast+1:0;
        if(slow>23){quality=Math.max(.68,quality-.08);slow=0}
        if(fast>192){quality=Math.min(1,quality+.04);fast=0}
      }
      const scale=quality*Math.min(1,Math.sqrt(2350000/(w*h)));
      const sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
      if(surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh}
      gl.viewport(0,0,sw,sh);
      gl.uniform2f(u.res,sw,sh);gl.uniform1f(u.clock,s.time);
      gl.uniform1f(u.travel,s.camera);gl.uniform1f(u.opening,s.opening);
      const p=riverFishPose(s,w,h);
      gl.uniform4f(u.body,p.x/w,p.y/h,p.size/h,p.angle);
      gl.uniform4f(u.drift,p.opacity*(1-riverEase(s.departure)),s.bend,s.roll,s.heave);
      values.fill(0);
      for(let i=0;i<ripples.length;i++){
        const r=ripples[i];values[i*4]=r.x;values[i*4+1]=r.y;values[i*4+2]=r.age;values[i*4+3]=r.power;
      }
      gl.uniform4fv(u.disturbances,values);
      gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.drawImage(surface,0,0,w,h);
      return surface;
    }};
  },{depth:false});
}
function riverRandom(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
// Match the shader's meander for grounded shoreline plants and the Canvas fallback.
function riverBankLimits(u,aspect,s){
  const fract=x=>x-Math.floor(x);
  const hash=(x,y)=>{x=fract(x*.1031);y=fract(y*.11369);const d=x*(y+19.19)+y*(x+19.19);x+=d;y+=d;return fract((x+y)*x);};
  const noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),f=riverEase(fract(x)),g=riverEase(fract(y));return (hash(a,b)*(1-f)+hash(a+1,b)*f)*(1-g)+(hash(a,b+1)*(1-f)+hash(a+1,b+1)*f)*g;};
  const x=u*aspect-s.camera*.62;
  const bend=.040*Math.sin(x*2.8+1.4)+.036*Math.sin(x*5.1-1.6)+.016*(noise(x*13,6)-.5);
  return [.16+.10*u+bend+.045*noise(x*2.6,4)+.015*noise(x*28,1)-.44*s.opening,
    .955-.08*u+bend*.7-.043*noise(x*3.1,10)+.012*noise(x*29,9)+.31*s.opening];
}
// A tileable, optically shaded surface for the Canvas path. The raster is generated
// once, then two advected layers are composited; no repeated vector ripple grid.
function riverOpticalTile(){
  const c=document.createElement("canvas");c.width=640;c.height=320;
  const g=c.getContext("2d"),im=g.createImageData(c.width,c.height),p=im.data;
  const rand=riverRandom(5528),waves=Array.from({length:13},(_,i)=>({x:(i%2?-1:1)*(1+i),y:3+i*2,phase:rand()*Math.PI*2,a:.16*Math.pow(.84,i)}));
  const tau=Math.PI*2;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const u=x/c.width*tau,v=y/c.height*tau;
    const warp=.6*Math.sin(u+v*2)+.32*Math.sin(u*3-v*4),cloud=.5+.24*Math.sin(u*2+v)+.15*Math.sin(u-v*3);
    let dx=0,dy=0;
    for(const a of waves){const z=Math.cos(a.x*u+a.y*v+a.phase+warp);dx+=a.a*z*a.x/Math.hypot(a.x,a.y);dy+=a.a*z*a.y/Math.hypot(a.x,a.y);}
    const nz=1/Math.hypot(dx,dy,1),nx=-dx*nz,ny=-dy*nz;
    const light=Math.max(0,nx*(-.22)+ny*(-.35)+nz*.91);
    const glint=Math.pow(light,30),broad=Math.pow(light,5),ribbon=.5+.5*Math.sin(u*5+v*13+2*warp);
    const grain=(rand()-.5)*4,idx=(y*c.width+x)*4;
    p[idx]=32+cloud*27+broad*24+glint*65+ribbon*5+grain;
    p[idx+1]=57+cloud*30+broad*27+glint*70+ribbon*6+grain;
    p[idx+2]=60+cloud*31+broad*27+glint*70+ribbon*6+grain;p[idx+3]=255;
  }
  g.putImageData(im,0,0);return c;
}
function riverRenderer(canvas,allowGPU=true){
  const ctx=canvas.getContext("2d",{alpha:false}),terrain=riverSediment(),gpu=allowGPU?riverGPU(terrain):null,fish=allowGPU?riverFishGPU():null,rnd=riverRandom(452);
  const marks=Array.from({length:560},()=>({x:rnd(),y:rnd(),l:.004+rnd()*.065,a:.012+rnd()*.21,p:rnd()*6.28,v:.012+rnd()*.038,depth:rnd()}));
  let cpuFish=null;
  let optical=null;
  const landPattern=ctx.createPattern(terrain,"repeat");
  function bankAt(x,s,edge,w,h){const limits=riverBankLimits(x,w/h,s);return edge?1-limits[1]:limits[0];}
  // Grass tufts follow the wet margin. Each arises at a point within
  // a clump, never from a horizontal trim across the entire plant.
  const tufts=new Map();
  function tuft(i,edge) {
    const key=i*2+edge;
    if(tufts.has(key))return tufts.get(key);
    const random=riverRandom(Math.imul(i+24913,229731)^Math.imul(edge+1,48917));
    const u=random(),amount=random(),scale=.033+.079*random()**1.65;
    const source=document.createElement("canvas");source.width=286;source.height=240;
    const c=source.getContext("2d");c.translate(143,124);
    const colors=["#182617","#283a21","#53612e","#88744b","#3a4822","#566140","#b0a15e"];
    function blade(a,length,width,j){
      const x=(random()-.5)*43,y=(random()-.5)*23;
      const X=x+Math.sin(a)*length,Y=y+Math.cos(a)*length;
      const bend=(random()-.5)*42,dd=edge?-1:1;
      const mx=(x+X)*.5+bend,my=(y+Y)*.47-dd*length*.26;
      const gradient=c.createLinearGradient(x,y,X,Y);
      gradient.addColorStop(0,"#16180e");
      gradient.addColorStop(.52,colors[j%5]);gradient.addColorStop(1,colors[2+Math.floor(random()*5)]);
      const nx=Math.cos(a)*width,ny=-Math.sin(a)*width;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx+nx,my+ny,X,Y);
      c.quadraticCurveTo(mx-nx,my-ny,x,y);c.fillStyle=gradient;c.fill();
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,X,Y);
      c.strokeStyle="#d8c57859";c.lineWidth=.4+width*.11;c.stroke();
    }
    const lean=(random()-.5)*2.65,span=1.25+random()*2.04;
    for(let k=0;k<44;k++){
      const a=(random()-.5)*span+edge*Math.PI+lean;
      blade(a,14+random()**1.25*88,.84+random()**2*4.2,k);
    }
    for(let k=0;k<21;k++){
      const radius=random()**.88*29,a=random()*6.283,x=radius*Math.cos(a),y=radius*Math.sin(a)*.67;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.54+3,y*.4-8,x,y);c.quadraticCurveTo(x*.59-8,y*.44+3,0,0);
      c.fillStyle=colors[Math.floor(random()*4)];c.globalAlpha=.6;c.fill();
    }
    const t={source,scale,u,amount};tufts.set(key,t);
    if(tufts.size>160)tufts.delete(tufts.keys().next().value);
    return t;
  }
  function drawShorePlants(w,h,s) {
    const fade=1-riverEase((s.opening-.17)/.54);
    if(!fade)return;
    const aspect=w/h,shift=s.camera*.62,spacing=.067;
    for(const edge of [0,1]){
      const dir=edge?-1:1;
      for(let i=Math.floor(-shift/spacing)-2;i<Math.ceil((aspect-shift)/spacing)+2;i++){
        const t=tuft(i,edge),u=(i*spacing+shift+t.u*spacing)/aspect;
        const cluster=.47+.23*Math.sin(i*.47+edge*7)+.19*Math.sin(i*.79-1);
        if(t.amount>cluster+.21)continue;
        const y=riverBankLimits(u,aspect,s)[edge]*h-dir*h*(.009+.066*t.amount);
        const size=t.scale*h*(.64+.79*cluster);
        if(y<-size||y>h+size)continue;
        const wind=.047*Math.sin(s.time*.92+i*.7)+.031*Math.sin(s.time*1.63+i*.35);
        ctx.save();ctx.translate(u*w,y);
        ctx.transform(1,0,wind,1,0,0);
        ctx.globalAlpha=(.55+.42*t.amount)*fade;
        ctx.drawImage(t.source,-size*1.19,-size*1.033,size*2.38,size*2);
        ctx.restore();
      }
    }
  }
  function fallback(w,h,s,ripples){
    const t=s.time,grad=ctx.createLinearGradient(0,0,w*.6,h);grad.addColorStop(0,"#657e80");grad.addColorStop(.35,"#3d5a5d");grad.addColorStop(.75,"#243e45");grad.addColorStop(1,"#142c32");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    optical??=riverOpticalTile();
    ctx.save();ctx.globalAlpha=.53;ctx.fillStyle=landPattern;ctx.translate(s.camera*h*.62%2048,0);ctx.fillRect(-2048,0,w+4096,h);ctx.restore();
    const tileW=Math.max(w*.65,h*1.12),tileH=h*.90;
    const slide=(speed,size)=>(((-t*speed+s.camera*.10)%1+1)%1)*size;
    const pattern=ctx.createPattern(optical,"repeat");
    for(const k of [1,.67]){
      ctx.save();ctx.globalAlpha=k===1?.51:.16;
      if(k!==1)ctx.globalCompositeOperation="screen";
      const dx=slide(k===1?.023:.039,tileW*k);
      const sx=tileW*k/optical.width,sy=tileH*k/optical.height;
      ctx.translate(dx,0);ctx.scale(sx,sy);ctx.fillStyle=pattern;
      ctx.fillRect(-dx/sx,0,w/sx,h/sy);ctx.restore();
    }
    // Atmospheric variation gives near and distant regions different reflected brightness.
    for(let i=0;i<12;i++){const x=((i*.193+s.camera*.18)%1+1)%1*w,y=(.16+(i*.113)% .72)*h;let g=ctx.createRadialGradient(x,y,0,x,y,h*.34);g.addColorStop(0,i%3?"rgba(150,181,179,.11)":"rgba(216,194,142,.15)");g.addColorStop(1,"rgba(70,120,125,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
    for(const m of marks){
      const sea=riverEase((s.opening-.43)/.57),depth=.30+.70*m.y;
      let x=(((m.x-t*m.v+s.camera*.13)%1+1)%1*1.22-.11)*w;
      let y=(m.y*(1-sea)+(.205+.795*m.y*m.y)*sea)*h;
      const z=Math.sin(m.p+t*.82+x/w*8),len=m.l*w*(1-sea+sea*depth);
      ctx.strokeStyle="rgba(210,227,221,"+(m.a*(.30+.55*z*z)*depth)+")";
      ctx.lineWidth=Math.max(.5,h*.0014*depth);
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+len*.28,y+z*h*.003,x+len*.7,y-z*h*.004,x+len,y+Math.sin(m.p+t*.59)*h*.002);ctx.stroke();
    }
    for(const edge of [0,1]){
      const shore=(offset=0)=>{ctx.beginPath();ctx.moveTo(0,edge*h);for(let i=0;i<=160;i++){const x=i/160,y=bankAt(x,s,edge,w,h)+offset;ctx.lineTo(x*w,edge?h*(1-y):h*y)}ctx.lineTo(w,edge*h);ctx.closePath()};
      shore(.041);ctx.fillStyle="rgba(12,28,31,.19)";ctx.fill();
      shore(.004);ctx.fillStyle="#475c5999";ctx.fill();
      shore();ctx.save();ctx.translate(s.camera*h*.62%2048,0);ctx.fillStyle=landPattern||"#263a34";ctx.fill();ctx.restore();
      ctx.save();shore();ctx.clip();const shade=ctx.createLinearGradient(0,edge*h,0,edge?h*.68:h*.32);shade.addColorStop(0,"rgba(5,15,17,.57)");shade.addColorStop(1,"rgba(10,21,23,0)");ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
    }
    for(const r of ripples){for(let i=0;i<3;i++){let radius=(r.age*.13-i*.018)*h;if(radius<=0)continue;ctx.strokeStyle="rgba(195,225,222,"+(Math.max(0,1-r.age/3.5)*r.power*.22)+")";ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(r.x*w,r.y*h,radius,radius*.68,0,0,Math.PI*2);ctx.stroke()}}
  }
  function position(s,w,h){return riverFishPose(s,w,h)}
  function seaHorizon(w,h,s){
    const a=riverEase((s.opening-.48)/.52);if(a<.001)return;
    const horizon=h*.205;
    ctx.save();ctx.globalAlpha=a;
    let sky=ctx.createLinearGradient(0,0,0,horizon+h*.045);
    sky.addColorStop(0,"#34464e");sky.addColorStop(.58,"#667a80");sky.addColorStop(.84,"#8a9b9b");sky.addColorStop(1,"rgba(142,159,158,0)");
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon+h*.045);
    for(let i=0;i<5;i++){
      const y=h*(.035+i*.025);const x=w*(.12+i*.21);
      const cloud=ctx.createRadialGradient(x,y,0,x,y,w*.31);
      cloud.addColorStop(0,"rgba(34,48,57,.16)");cloud.addColorStop(1,"rgba(34,48,57,0)");
      ctx.fillStyle=cloud;ctx.fillRect(0,0,w,horizon);
    }
    const fog=ctx.createLinearGradient(0,horizon-h*.035,0,horizon+h*.16);
    fog.addColorStop(0,"rgba(163,176,174,0)");fog.addColorStop(.19,"rgba(170,183,181,.57)");fog.addColorStop(.38,"rgba(139,159,160,.31)");fog.addColorStop(1,"rgba(118,145,148,0)");
    ctx.fillStyle=fog;ctx.fillRect(0,horizon-h*.035,w,h*.195);
    for(let i=0;i<20;i++){const depth=((i/20+s.time*.035)%1),y=horizon+Math.pow(depth,2.4)*h*.72;
      ctx.globalAlpha=a*(.035+.065*depth)*riverEase(depth/.06)*(1-riverEase((depth-.94)/.06));ctx.strokeStyle="#b5c6c6";ctx.lineWidth=Math.max(.5,depth*h*.002);
      ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(w*.31,y+depth*h*.011,w*.69,y-depth*h*.014,w,y);ctx.stroke();}
    ctx.restore();
  }
  function draw(s,ripples=[]){
    const w=canvas.width,h=canvas.height;if(!w||!h)return;
    const camera=riverCamera(s,w,h);
    ctx.save();ctx.translate(w/2+camera.x,h/2+camera.y);ctx.rotate(camera.angle);ctx.scale(camera.scale,camera.scale);ctx.translate(-w/2,-h/2);
    const accelerated=gpu?.draw(ctx,w,h,s,ripples);
    const waterSize=accelerated?"river "+accelerated.width+"×"+accelerated.height:"Canvas";
    canvas.dataset.renderer=accelerated?(gpu.software?"webgl2-cached-waves":"webgl2-river"):"canvas-optical";
    if(!accelerated){fallback(w,h,s,ripples);seaHorizon(w,h,s);}
    // Natural low-contrast riparian silhouettes; keep the water and fish dominant.
    drawShorePlants(w,h,s);
    const p=position(s,w,h),clarity=(.90+.10*riverEase(s.phase>=3?1:s.phase===2?s.age/2.6:0))*p.opacity;
    // Short, broken capillary highlights at the edge of the current.
    if(!accelerated&&s.opening<.75)for(const edge of [0,1]){
      const sign=edge?-1:1;
      for(let j=0;j<90;j++){
        const u=(j+.6*Math.sin(j*42.71))/90,x=u*w,y=h*riverBankLimits(u,w/h,s)[edge];
        const dy=sign*(3+1.6*Math.sin(j*4+s.time*1.3));
        ctx.lineWidth=.6+.7*Math.sin(j)**2;
        ctx.strokeStyle="rgba(215,232,206,"+(.05+.22*Math.sin(j+s.time*.8)**4)+")";
        ctx.beginPath();ctx.moveTo(x,y+dy);ctx.quadraticCurveTo(x+6,y+dy*1.6,x+9+7*Math.cos(j),y+dy);ctx.stroke();
      }
    }
    // Reflected flecks break along converging currents. Field coordinates
    // advect with the flow and compress into the distance as the sea opens.
    ctx.save();ctx.lineCap="round";
    const sea=riverEase((s.opening-.38)/.62);
    for(const m of marks){
      if(accelerated&&m.depth<.77)continue;
      const x=((m.x+10-(s.time*m.v+s.camera*.1)%1)%1)*1.1-.05;
      const y=m.y*(1-sea)+sea*(.205+.795*m.y*m.y);
      const limits=riverBankLimits(x,w/h,s);
      if(y<limits[0]+.012 || y>limits[1]-.012)continue;
      const phase=m.p+s.time*1.48+Math.sin(y*42+x*16);
      const flash=Math.max(0,Math.sin(phase))**6;
      if(flash<.08)continue;
      const len=(.004+m.l*.48)*w,yy=y*h,xx=x*w;
      ctx.strokeStyle=m.depth>.38?"#e9f4e3":"#072328";
      ctx.globalAlpha=flash*(.06+m.a*1.42)*(.3+y*.77);
      ctx.lineWidth=.45+m.depth*h*.002;
      ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+len*.6,yy+Math.sin(phase)*2,xx+len,yy+Math.cos(phase)*1.4);ctx.stroke();
    }
    ctx.restore();
    // Body on its side, belly up, head trailing; never a powered tail stroke.
    if(p.opacity>.002){
    const fw=p.size,fh=fw*.39;
    // Diffuse submerged body shadow and restrained passive contact trails.
    ctx.save();ctx.translate(p.x,p.y);
    ctx.save();ctx.translate(0,fh*.095);ctx.rotate(p.angle);ctx.scale(1,fh/fw);
    const shade=ctx.createRadialGradient(0,0,0,0,0,fw*.49);
    shade.addColorStop(0,"#061c21a6");shade.addColorStop(.72,"#0a222866");shade.addColorStop(1,"#0a222800");
    ctx.globalAlpha=p.opacity*(accelerated?.36:1);ctx.fillStyle=shade;ctx.fillRect(-fw/2,-fw/2,fw,fw);ctx.restore();

    if(!accelerated)for(let j=0;j<3;j++){
      const side=j%2?1:-1,offset=fh*(.22+j*.045),len=fw*(.65+j*.16);
      ctx.globalAlpha=(.026+.035*(.5+.5*Math.sin(s.time*.91+j)))*clarity;
      ctx.strokeStyle="#c1d5ce";ctx.lineWidth=Math.max(.5,h*.001);
      ctx.beginPath();ctx.moveTo(fw*.17,side*offset);ctx.bezierCurveTo(fw*.38,side*offset,len*.8,side*offset*.8,len,side*offset*.5);ctx.stroke();
    }
    ctx.restore();
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
    const body=fish?.draw(s,p)||(cpuFish??=riverFishCanvas()).draw(s,p);
    ctx.globalAlpha=clarity*(1-.58*riverEase(s.departure));
    ctx.drawImage(body,-fw*.54,-fw*.27,fw*1.08,fw*.54);
    canvas.dataset.passes=waterSize+" / fish "+body.width+"×"+body.height;
    canvas.dataset.fish=fish?.ready?"webgl2":"cpu";
    ctx.restore();
    }
    if(p.opacity<=.002)canvas.dataset.passes=waterSize+" / sea";
    const vignette=ctx.createRadialGradient(w*.52,h*.5,h*.12,w*.52,h*.5,Math.max(w,h)*.69);vignette.addColorStop(0,"rgba(3,14,20,0)");vignette.addColorStop(1,"rgba(3,14,20,.43)");ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);ctx.restore();
  }
  return {draw,position};
}
function createRiver(view){
  const get=id=>document.getElementById(id),canvas=get("water"),first=get("first"),second=get("second"),verse=get("poem-lines"),panel=get("emerging-poem"),hint=get("journey-hint"),sound=get("living-sound"),access=get("journey-access"),hero=get("living-poem");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let language=document.documentElement.lang==="fa"?"fa":"en",reduced=motion.matches,visible=false,obstructed=false,raf=0,last=0,dirty=true,pointer=null,keyboard=false,ripples=[],journey;
  const renderer=riverRenderer(canvas);
  // Sample the painted river instead of constructing a second renderer and GPU context.
  let previewCanvas=null,previewPending=false;
  function preview(){
    if(!visible || window.parent===window)return;
    previewPending=true;
    wake();
  }
  function publishPreview(){
    if(!previewPending || canvas.width<2 || canvas.height<2)return;
    if(!previewCanvas){
      previewCanvas=document.createElement("canvas");
      previewCanvas.width=previewCanvas.height=440;
    }
    const w=canvas.width,h=canvas.height,side=Math.min(w,h);
    const fish=renderer.position(journey.s,w,h);
    const crop=(center,extent)=>Math.max(0,Math.min(center-side/2,extent-side));
    previewCanvas.getContext("2d").drawImage(canvas,crop(fish.x,w),crop(fish.y,h),side,side,0,0,440,440);
    SheerzisteStudio.publishPreview(previewCanvas);
    previewPending=false;
  }
  let audio=null,waterVoice=null,waterGain=null,soundEnabled=false,audioRevision=0;
  function soundLabel(){
    sound.setAttribute("aria-pressed",String(soundEnabled));
    sound.dataset.labelEn=soundEnabled?"Mute sound":"Enable sound";
    sound.dataset.labelFa=soundEnabled?"قطع صدا":"فعال کردن صدا";
    sound.setAttribute("aria-label",language==="fa"?sound.dataset.labelFa:sound.dataset.labelEn);
  }
  function stopSound(){
    if(waterVoice){try{waterVoice.stop();waterVoice.disconnect()}catch{}waterVoice=null}
    if(waterGain){try{waterGain.disconnect()}catch{}waterGain=null}
  }
  function startSound(){
    if(!soundEnabled||!visible||obstructed||document.hidden||!audio||audio.state!=="running"||waterVoice)return;
    const sr=audio.sampleRate,n=Math.round(sr*4),buffer=audio.createBuffer(1,n,sr),data=buffer.getChannelData(0),rand=riverRandom(2501);
    let v=0;for(let i=0;i<n;i++){v=.93*v+.07*(rand()*2-1);data[i]=v*3.1;}
    // Join the loop without an audible seam.
    for(let i=0;i<512;i++){const f=i/512;data[n-512+i]=data[n-512+i]*(1-f)+data[i]*f;}
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    source.buffer=buffer;source.loop=true;source.loopStart=512/sr;
    filter.type="lowpass";filter.frequency.value=740;filter.Q.value=.55;
    gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(audio.destination);
    waterVoice=source;waterGain=gain;source.onended=()=>{try{filter.disconnect();source.disconnect()}catch{}};
    gain.gain.setTargetAtTime(.055,audio.currentTime,.45);source.start();
  }
  async function resumeAudio(){
    if(!soundEnabled||!audio||!visible||obstructed||document.hidden)return;
    const revision=audioRevision;try{await audio.resume();if(revision===audioRevision)startSound()}catch{}
  }
  sound.addEventListener("click",async()=>{
    const revision=++audioRevision;
    if(soundEnabled){soundEnabled=false;stopSound();soundLabel();return}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    try{audio??=new Audio();soundEnabled=true;soundLabel();await audio.resume();if(revision===audioRevision)startSound()}
    catch{if(revision===audioRevision){soundEnabled=false;stopSound();soundLabel()}}
  });
  const emit=name=>view.dispatchEvent(new CustomEvent("continuation:"+name,{detail:{language,phase:journey?.s.phase??0}}));
  const hints={en:["Touch the water.","","","Follow the current.","",""],fa:["آب را لمس کن.","","","جریان را دنبال کن.","",""]};
  function overflow(){
    const over=journey.s.first>0&&panel.scrollHeight>panel.clientHeight+1;
    panel.dataset.overflow=String(over);if(over)panel.tabIndex=0;else panel.removeAttribute("tabindex");
  }
  function localize(){
    first.textContent=continuationPoem[language][0];second.textContent=continuationPoem[language][1];
    verse.lang=language;verse.dir=language==="fa"?"rtl":"ltr";soundLabel();
    hint.textContent=hints[language][journey.s.phase];dirty=true;overflow();
  }
  function updateText(){
    const s=journey.s;
    for(const [el,alpha] of [[first,s.first],[second,s.second]]){
      const hidden=alpha<=0;
      if(el.hidden!==hidden){el.hidden=hidden;overflow()}
      el.style.opacity=String(alpha);el.setAttribute("aria-hidden",String(alpha<.99));
    }
    panel.dataset.progress=String(s.first>0?(s.second>0?2:1):0);
    hero.classList.toggle("poem-complete",s.phase===5);
    access.disabled=s.phase===5;
    const message=hints[language][s.phase];if(hint.textContent!==message)hint.textContent=message;
  }
  function interrupt(){const id=pointer;pointer=null;keyboard=false;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}
  function reset(replay=false){
    interrupt();journey=riverJourney(emit);ripples=[];last=0;dirty=true;localize();updateText();if(replay)emit("replay");wake()
  }
  function resize(){
    if(!visible)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const d=SheerzisteStudio.resolution*Math.min(devicePixelRatio||1,2,2048/r.width,1440/r.height);
    const width=Math.max(1,Math.round(r.width*d)),height=Math.max(1,Math.round(r.height*d));
    if(canvas.width!==width||canvas.height!==height){canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));}
    dirty=true;overflow();wake()
  }
  function location(e){const r=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height;const p=riverCameraPoint({x:(e.clientX-r.left)/r.width*w,y:(e.clientY-r.top)/r.height*h},w,h,journey.s,true);return {x:riverClamp(p.x/w),y:riverClamp(p.y/h)}}
  function ripple(p,power=1){if(!reduced){ripples.push({...p,age:0,power});if(ripples.length>8)ripples.shift()}dirty=true;}
  function keyboardGesture(){
    if(!visible||obstructed)return;resumeAudio();
    if(journey.s.phase===0){ripple({x:.5,y:.59});journey.begin()}
    else if(journey.s.phase===3){keyboard=!keyboard;ripple({x:.5,y:.59},.7)}
    wake()
  }
  let lastRipple=0;
  canvas.addEventListener("pointerdown",e=>{
    if(!visible||obstructed||!e.isPrimary||pointer!==null||(e.pointerType==="mouse"&&e.button!==0))return;
    e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);canvas.focus({preventScroll:true});resumeAudio();ripple(location(e),1);journey.begin();wake()
  });
  canvas.addEventListener("pointermove",e=>{
    if(obstructed||!e.isPrimary||pointer!==e.pointerId)return;
    if(performance.now()-lastRipple>160){ripple(location(e),.53);lastRipple=performance.now()}wake()
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,e=>{if(pointer===e.pointerId){pointer=null;wake()}});
  canvas.addEventListener("keydown",e=>{if(![" ","Enter","ArrowLeft","ArrowRight","ArrowDown","ArrowUp"].includes(e.key))return;e.preventDefault();if(!e.repeat)keyboardGesture()});
  canvas.addEventListener("blur",()=>{keyboard=false;wake()});
  access.addEventListener("click",keyboardGesture);
  get("living-reset").addEventListener("click",()=>reset(true));
  function frame(now){
    raf=0;if(!visible||view.inert||document.hidden){last=0;return}
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
  if(SheerzisteStudio.budget(dt))resize();
    const s=journey.s,priorPhase=s.phase;
    if(!obstructed)journey.advance(dt,pointer!==null||keyboard,!reduced);
    if(!reduced&&!obstructed){for(const r of ripples){r.age+=dt;r.x-=dt*.025;}ripples=ripples.filter(r=>r.age<3.5)}
    updateText();if(!reduced||priorPhase!==s.phase||s.phase===1||s.phase===2||s.phase===4||s.phase===3&&(pointer!==null||keyboard))dirty=true;
    if(dirty){renderer.draw(journey.s,ripples);dirty=false}
    publishPreview();
    const phase=journey.s.phase;
    if(!obstructed&&(!reduced||phase===1||phase===2||phase===4||phase===3&&(pointer!==null||keyboard)))wake();else last=0;
  }
  function wake(){if(visible&&!view.inert&&!document.hidden&&!raf)raf=requestAnimationFrame(frame)}
  window.addEventListener("resize",resize);
  window.addEventListener("studio-renderer-change",resize);
  const observer=new ResizeObserver(resize);observer.observe(view);observer.observe(panel);
  document.fonts.ready.then(resize);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){interrupt();stopSound();cancelAnimationFrame(raf);raf=0;last=0}else{resumeAudio();wake()}});
  motion.addEventListener("change",()=>{reduced=motion.matches;interrupt();ripples=[];last=0;dirty=true;wake()});
  reset();
  return {preview,open(){visible=true;preview();last=0;resize();localize();emit("activated");resumeAudio();wake()},
    close(){interrupt();visible=false;stopSound();cancelAnimationFrame(raf);raf=0;last=0;emit("deactivated")},
    interrupt,setObstructed(value){obstructed=value===true;last=0;if(obstructed){interrupt();stopSound()}else{resumeAudio();wake()}},
    setLanguage(value){language=value==="fa"?"fa":"en";localize();resize();wake()}};
}
