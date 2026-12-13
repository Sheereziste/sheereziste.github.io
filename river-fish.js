// Continuation, in body lengths. x runs nose to tail, +y is ventral,
// +z points out of the near flank. No visitor state enters this model.
function riverDrift(s, dt) {
  // Three submerged stations sample the moving water independently. The
  // centre of displaced volume is aft of the heavier head. A metacentric
  // restoring moment rolls the body back onto its side after a disturbance.
  const t=s.time, x=s.distance, y=s.cross;
  const stream=(a,b)=>Math.sin(11*a+.57*t+Math.sin(6*b+.16*t))*.005+
    Math.cos(25*a-8*b+.84*t)*.0027+Math.sin(7*a-3*b-.4*t)*.002;
  const upstream=stream(x-.09,y+.04), tail=stream(x+.11,y-.032);
  const local=stream(x,y), shear=tail-upstream;
  const surface=(a,b)=>.004*Math.sin(26*a+13*b-.72*t)+.0023*Math.sin(62*b-9*a+1.27*t)+
    .0017*Math.cos(95*a+37*b-2.6*t);
  const fore=surface(x-.082,y+.028), aft=surface(x+.094,y-.034);
  const left=surface(x,y+.046), right=surface(x,y-.05);
  const flow=.032+local*.62+upstream*.25+tail*.13;
  const drift=.39*shear+.0017*Math.cos(7*x+t*.37)-.12*(y-.64);
  const drag=(v,rate)=>v*(1-Math.exp(-dt*rate*(1+Math.abs(v)*65)));
  s.velocity+=drag(flow-s.velocity,1.42);
  s.lateral+=drag(drift-s.lateral,1.18);
  s.distance+=s.velocity*dt;
  s.cross+=s.lateral*dt;
  const buoyancy=.31*fore+.26*aft+.215*(left+right);
  s.heaveV+=((buoyancy-s.heave)*51-7.9*s.heaveV)*dt;
  s.heave+=s.heaveV*dt;
  s.pitchV+=((.016+(aft-fore)*4.2-s.pitch)*12-3.7*s.pitchV)*dt;
  s.pitch+=s.pitchV*dt;
  s.angular+=((8.4*(left-right)+shear*5-s.roll)*6.4-2.45*s.angular)*dt;
  s.roll+=s.angular*dt;
  s.yawV+=((shear*10+drift*4-s.yaw)*1.8-1.6*s.yawV)*dt;
  s.yaw+=s.yawV*dt;
  s.bendV+=((shear*1.5+s.lateral*.8-s.bend)*10-4*s.bendV)*dt;
  s.bend+=s.bendV*dt;
  s.fins+=((flow-s.velocity)*2.1+shear*.82+.39*s.angular-s.fins)*(1-Math.exp(-3.2*dt));
}
function riverAnatomy(detailed=true) {
  const vertices=[], indices=[];
  const tau=Math.PI*2, clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const sq=x=>x*x;
  // Longitudinal stations measured from snout. Separate dorsal, abdominal
  // and transverse radii describe a compressed, slightly keel-bellied fish.
  const profile=[
    [0,.007,.008,.009,.017],[.012,.020,.022,.021,.014],
    [.047,.047,.044,.036,.006],[.092,.070,.064,.046,.001],
    [.155,.087,.089,.056,-.002],[.217,.103,.104,.062,-.002],
    [.304,.117,.114,.065,0],[.396,.118,.112,.063,.001],
    [.488,.102,.101,.054,.001],[.568,.083,.086,.041,0],
    [.650,.062,.060,.029,-.002],[.715,.045,.042,.019,-.003],
    [.774,.035,.036,.014,-.003],[.811,.036,.034,.010,-.004],
    [.829,.026,.025,.004,-.004],[.842,.001,.001,.001,-.003]
  ];
  function radius(x,k){
    let i=0;
    while(i<profile.length-2&&x>profile[i+1][0])i++;
    const a=profile[Math.max(0,i-1)], b=profile[i], c=profile[i+1], d=profile[Math.min(profile.length-1,i+2)];
    const h=c[0]-b[0],u=clamp((x-b[0])/h);
    const m=h*(c[k]-a[k])/(c[0]-a[0]),n=h*(d[k]-b[k])/(d[0]-b[0]);
    return b[k]+(c[k]-b[k])*ease(u)+u*(1-u)*((1-u)*m-u*n);
  }
  // Each element is a parametric patch. Vertex normals are the derivatives
  // of the sculpted surface, including gill lips, jaw and orbital depression.
  function grid(n,m,kind,fn,flip=1,split=null){
    const base=vertices.length/10;
    const points=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)points.push(fn(i/n,j/m,i,j));
    const at=(i,j)=>points[i*(m+1)+j];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const p=at(i,j),a=at(Math.max(i-1,0),j),b=at(Math.min(n,i+1),j),
        c=at(i,Math.max(j-1,0)),d=at(i,Math.min(m,j+1));
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-c[0],v=d[1]-c[1],w=d[2]-c[2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,k=flip/(Math.hypot(nx,ny,nz)||1);
      vertices.push(p[0]-.48,p[1],p[2],nx*k,ny*k,nz*k,p[3],p[4],kind,p[5]||0);
      if(i>=n||j>=m||split?.(i/n,j/m))continue;
      const t=base+i*(m+1)+j;
      indices.push(t,t+m+1,t+1,t+1,t+m+1,t+m+2);
    }
  }
  const front=x=>.182-.034*sq(x/.085)+.009*Math.sin(x*27);
  function flank(x,a,side){
    const sn=Math.sin(a), cs=Math.cos(a);
    const yy=radius(x,sn<0?1:2)*sn+radius(x,4);
    const y=yy+Math.max(sn,0)*.002*Math.sin(x*14);
    const eye=Math.exp(-sq((x-.077)/.029)-sq((y+.018)/.026));
    const g=x-front(y), lip=(.0055*Math.exp(-sq((g+.009)/.013))-.0046*Math.exp(-sq(g/.0045)))*ease((.093-Math.abs(y))/.024);
    const z=radius(x,3)*Math.max(0,cs)**.89*(1+.074*sn-.034*sn*sn)+cs*(lip-.011*eye);
    // A shallow hollow behind the gill plate separates cheek from shoulder.
    const hollow=.0036*Math.exp(-sq((g-.026)/.039)-sq((y-.011)/.049));
    return [x,y,(z-hollow*cs)*side,x,a,0];
  }
  for(const side of [1,-1]){
    // The upper and lower jaws diverge at the snout and meet behind the lip.
    for(const half of [-1,1])grid(detailed?148:82,detailed?32:17,0,(u,v)=>{
      const x=.842*(u*.47+u*u*.53),a=half*v*tau*.25;
      const p=flank(x,a,side),gap=(1-ease(x/.054))*(1-v);
      p[1]+=half*gap*.008; p[0]+=half===1?.005*gap:0;return p;
    },side*half);
    grid(9,4,1,(u,v)=>{
      const x=u*.054,p=flank(x,0,side);
      p[1]+=(2*v-1)*(1-ease(u))*.008;
      p[2]*=.84;return p;
    },side);
    // A convex cornea in a recessed orbit, with the iris carried by the globe.
    grid(detailed?14:7,detailed?32:16,2,(u,v)=>{
      const a=v*tau,b=(.001+.998*u)*Math.PI,r=.0195*Math.sin(b);
      return [.077+r*Math.cos(a),-.018+r*.95*Math.sin(a),side*(.036+.014*Math.cos(b)-.003*r*Math.cos(a)/.0195),r*Math.cos(a)/.0195,r*Math.sin(a)/.0195];
    },side);
    // Slightly everted labial tissue. The oral cleft remains open at all times.
    for(const lip of [-1,1])grid(14,6,3,(u,v)=>{
      const x=.052*u, a=(v-.5)*Math.PI;
      const p=flank(x,0,side),width=(1-ease(u));
      return [x+(lip===1?.005:0)*width,p[1]+lip*width*(.008+.0032*Math.sin(a)),p[2]+side*.004*width*Math.cos(a),u,v];
    },side*lip);
  }
  const solid=indices.length;
  // A fan joins every adjacent pair of curved rays. A small subset of the
  // outer webs is torn. The free ends carry progressively less stiffness.
  function fan(rays,kind,side,shape,seed) {
    const cuts=detailed?4:2,steps=detailed?12:6;
    grid(steps,rays*cuts,kind,(u,v)=>{
      const [x,y,z,X,Y,Z]=shape(v),ray=v*rays;
      const fray=.032*Math.abs(Math.sin(Math.PI*ray))+.026*Math.sin(7*ray+seed)
        +.08*Math.exp(-sq((ray-2.6)/.49));
      const t=u*(1-fray*sq(u)), bow=t*(1-t);
      return [x+(X-x)*t+.019*bow,y+(Y-y)*t+side*.007*bow,
        z+(Z-z)*t+.022*bow*Math.sin(v*4+seed)+.0018*Math.cos(ray*tau)*t,
        u,ray,side*t*t];
    },1,(u,v)=>u>.71&&Math.abs(v*rays-(rays-2.6))<.17);
  }
  fan(19,4,1,v=>{
    const a=2*v-1;
    return [.783+.02*Math.abs(a),.032*a-.003,0,.912+.094*Math.abs(a)**1.35-.012*v-.022*Math.abs(a)**11,
      -.004+.097*a+.014*a**3,.011*Math.sin(5*v)-.006];
  },5);
  fan(12,5,-1,v=>[.373+v*.154,-radius(.373+v*.154,1)*.92,0,.468+.116*v-.01*Math.cos(v*5),-.176+.078*v+.007*Math.cos(v*4),.012+.023*v],.4);
  fan(10,5,1,v=>[.567+.122*v,radius(.567+.122*v,2)*.94,0,.644+v*.080,.124-.076*v+.015*Math.sin(v*3),-.016*v],1);
  for(const side of [-1,1]){
    fan(9,6,side,v=>[.392+.042*v,.093,side*.018,.508+.017*v-.063*v*v,.134-.022*v+.011*Math.sin(v*3.1),side*(.022+.012*v)],1.2);
    fan(13,7,side,v=>[.182+.012*v,.029+.035*v,side*(.058-v*.013),
      .334-.094*v**1.7,.053+.028*v+.010*Math.sin(v*3.1),side*(.078-.018*v)],2.3);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),solid};
}
const riverFishVertex = `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec2 material;
uniform vec4 pose;
uniform vec4 flow;
uniform vec2 extent;
out vec3 local, nrm, point;
out vec2 st;
out float depth, caustic;
flat out int kind;
mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main() {
  vec3 p=position;
  local=p;st=uv;kind=int(material.x+.5);
  float tail=smoothstep(.03,.54,p.x);
  float pressure=flow.x+flow.y*(.38+1.3*p.x);
  p.y+=tail*tail*pose.w+material.y*pressure*(.23+.6*tail);
  p.z+=material.y*(flow.x*.39+flow.y*.26)+tail*pose.w*.35;
  vec3 n=normal;
  n.x-=n.y*pose.w*tail*4.8;
  mat2 roll=rotation(pose.x);
  p.yz=roll*p.yz;n.yz=roll*n.yz;
  mat2 pitch=rotation(pose.y);
  p.xz=pitch*p.xz;n.xz=pitch*n.xz;
  nrm=n;point=p;
  // Intersect the actual displaced fish with an oblique, moving free surface.
  // Snell's law applied to each submerged vertex gives the apparent offset.
  float a=dot(p.xy,vec2(23.,31.))+flow.z;
  float b=dot(p.xy,vec2(44.,-59.))-flow.z*1.52;
  float c=dot(p.xy,vec2(91.,11.))+flow.z*.86;
  float h=.057+sin(a)*.0031+sin(b)*.0015+sin(c)*.00072;
  depth=h-dot(p,vec3(0.,.48,.877))-pose.z;
  vec2 slope=vec2(.078,.095)*cos(a)+vec2(.065,-.079)*cos(b)+vec2(.058,.008)*cos(c);
  vec3 wn=normalize(vec3(-slope.x,.48-slope.y,.877));
  vec3 ray=refract(vec3(0.,0.,-1.),wn,.7502);
  p.xy+=max(0.,depth)*ray.xy/ray.z;
  caustic=.45*sin(a)+.34*sin(b)+.21*sin(c);
  gl_Position=vec4(p.xy*vec2(2.,-2.)/extent,-3.9*p.z,1.);
}`;
const riverFishFragment = `
in vec3 local, nrm, point;
in vec2 st;
in float depth, caustic;
flat in int kind;
uniform vec4 flow;
out vec4 outColor;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float ggx(vec3 n,vec3 h,float rough){
  float a=rough*rough,d=max(.0,dot(n,h));
  float q=d*d*(a*a-1.)+1.;
  return a*a/max(.0001,3.14159*q*q);
}
void main(){
  vec3 n=normalize(nrm);
  if(n.z<0.)n=-n;
  vec3 V=vec3(0,0,1),L=normalize(vec3(.39,.75,.55)),H=normalize(V+L);
  vec3 base=vec3(.34,.37,.31);
  float rough=.39,alpha=1.,spec=.028;
  vec2 uv=local.xy;
  float m=noise(uv*84.),grain=hash(floor(uv*1210.));
  float flecks=noise(uv*424.);
  if(kind==0){
    float belly=smoothstep(-1.32,.56,st.y);
    float silver=smoothstep(-1.32,-.37,st.y+.19*m);
    base=mix(vec3(.035,.053,.048),vec3(.36,.413,.373),silver);
    base=mix(base,vec3(.615,.581,.477),belly*belly);
    float x=st.x,y=local.y;
    float g=x-(.182-.034*pow(abs(y/.085),2.)+.009*sin(y*27.));
    float face=1.-smoothstep(-.005,.014,g);
    float line=smoothstep(.007,.03,g);
    float side=st.y*6.6+.74*sin(x*5.2)-.52;
    float fade=(1.-smoothstep(.42,1.3,fwidth(x*62.)))*line;
    vec2 p=vec2(x*62.+.95*st.y*st.y+sin(side*.7)*.18,side);
    // Scale rows crowd together on the taper of the caudal peduncle.
    p.x+=7.*smoothstep(.59,.82,x);
    p.y+=.31*(noise(uv*19.)-.5)+.095*m;
    // Staggered rows of overlapping cycloids. The exposed crescent has
    // a steep mineral lip, a shallow boss and a dark pocket underneath.
    float row=floor(p.y+.5);
    float v=p.y-row;
    float u=p.x+.5*mod(row,2.);
    float edge=u+.53*pow(abs(v)*2.,2.15);
    vec2 cell=vec2(floor(edge),row);
    float seed=hash(cell),r=fract(edge);
    float aa=clamp(fwidth(edge)*.41,.016,.29);
    float rim=1.-smoothstep(.016,.09+aa,abs(r-.87));
    float seam=1.-smoothstep(.03,.09+aa,min(r,1.-r));
    float boss=sin(3.14159*r);
    float scale=fade*(1.-.81*smoothstep(.34,1.35,abs(st.y)))*(.61+.43*m);
    float pore=1.-smoothstep(.04,.15+aa, length(vec2((r-.4)*.7,side-.15)));
    float abrasion=smoothstep(.82,.94,noise(vec2(x*16.,y*164.+sin(x*42.)*3.)));
    base*=1.+scale*(.49*(seed-.5)-.36*seam+.18*rim+.055*boss-.44*pore);
    n=normalize(n+scale*vec3(.19*(r-.5)-.146*rim+.09*(seed-.5),.135*v+.042*(hash(cell+3.)-.5),0.));
    n.xy+=(vec2(flecks,grain)-.5)*.064;
    n=normalize(n);
    float sheen=sin(17.*n.z+seed*3.+4.*m);
    base+=scale*vec3(.035*sheen,.016,-.027*sheen)*(.45+.55*silver);
    rough=mix(.51,.28,scale*(.35+.65*seed))+.096*(flecks-.5)+.086*abrasion;
    base=mix(base,vec3(.56,.426,.31),abrasion*.36);
    float socket=length((uv-vec2(-.403,-.018))*vec2(1.,1.09));
    vec3 head=mix(vec3(.113,.149,.112),vec3(.52,.492,.351),smoothstep(-.071,.041,y));
    head+=vec3(.046,.036,.012)*sin(26.*x-16.*y)+.15*(m-.5);
    head*=.36+.64*smoothstep(.017,.029,socket);
    head*=1.-.66*(1.-smoothstep(.001,.0035,length(uv-vec2(-.446,-.009))));
    base=mix(base,head,face);
    base=mix(base,vec3(.095,.038,.018),.48*exp(-abs(g-.0005)*225.));
    base*=1.-.68*exp(-abs(g)*380.);
    base+=vec3(.15,.128,.09)*exp(-abs(g+.007)*239.);
    base*=1.+.19*(flecks-.5)+.11*(grain-.5)+.16*(m-.5);
    // A soft contact shadow under the pectoral fin.
    vec2 fin=vec2((x-.246)*10.,(y-.055-.12*(x-.246))*37.);
    base*=1.-.36*exp(-dot(fin,fin));
  }else if(kind==2){
    float r=length(st),iris=atan(st.y,st.x);
    vec3 ring=mix(vec3(.173,.109,.052),vec3(.54,.435,.22),.48+.38*sin(iris*47.)+.14*m);
    base=mix(vec3(.016,.03,.032),ring,smoothstep(.37,.49,r));
    base=mix(base,vec3(.038,.041,.03),smoothstep(.74,.97,r));
    base=mix(base,vec3(.47,.54,.51),(.21+.21*m)*(1.-smoothstep(.08,.82,r)));
    rough=.26;spec=.048;
  }else if(kind==1){base=vec3(.046,.019,.016);rough=.63;}
  else if(kind==3){base=vec3(.41,.234,.162)*(.71+.31*st.y);}
  else{
    float ray=abs(fract(st.y+.5)-.5);
    float core=1.-smoothstep(.04,.14+min(.3,fwidth(st.y)*.5),ray);
    float root=1.-smoothstep(.0,.73,st.x);
    float splitting=smoothstep(.47,.59,st.x)*(1.-smoothstep(.025,.088,abs(ray-.18)));
    float ridges=core+.5*splitting;
    base=mix(vec3(.102,.063,.029),kind==4?vec3(.30,.206,.11):vec3(.49,.232,.082),1.-root);
    base*=.88+.23*m+.29*ridges;
    base+=vec3(.16,.104,.049)*(1.-abs(n.z))*(1.-root);
    alpha=clamp(.27+.43*root+.27*ridges+.15*grain+.14*(1.-st.x),.26,.94);
    n=normalize(n+vec3(.06,.13,0.)*sin(st.y*6.283));
    rough=.44+.13*m;
  }
  float nv=sat(dot(n,V)),nl=sat(dot(n,L));
  float fres=spec+(1.-spec)*pow(1.-nv,5.);
  float anis=.75+.25*pow(abs(dot(H,normalize(vec3(1.,.04,-n.x)))),2.);
  vec3 env=mix(vec3(.085,.124,.092),vec3(.81,.88,.92),smoothstep(-.54,.48,n.y*1.7+.23*n.z));
  float highlight=ggx(n,H,rough)*.024*anis*nl;
  float film=ggx(n,normalize(vec3(-.12,.21,1.)),mix(.20,.32,rough))*.004*nv;
  vec3 light=vec3(.35,.404,.44)+vec3(.8,.756,.645)*nl;
  vec3 col=base*light*(1.-fres)+env*fres+vec3(1.,.975,.902)*(highlight+film);
  float wet=smoothstep(-.003,.003,depth),d=max(0.,depth);
  float lens=exp(-abs(caustic-.25)*13.)*smoothstep(.002,.047,d);
  vec3 absorb=exp(-d*vec3(7.7,4.7,3.6));
  col=mix(vec3(.041,.107,.116),col*(.96+.34*lens),absorb);
  float surface=.073+.17*pow(.5+.5*caustic,2.);
  col=mix(col,vec3(.36,.48,.52),wet*surface);
  float margin=exp(-abs(depth)*422.)*(.46+.64*m);
  // A sky streak runs along wet, exposed scales. Its position follows the
  // changing normal, so the gleam dies in shadow and breaks at the water.
  float streak=.085*pow(sat(dot(n,normalize(vec3(.07,.22+caustic*.14,1.)))),58.);
  col+=(1.-wet)*streak*(.37+flecks)*vec3(.96,.977,1.);
  col+=smoothstep(.01,.06,d)*lens*vec3(.059,.095,.095);
  // The contact ridge reflects the sky most strongly on its lit side.
  col+=vec3(.29,.335,.318)*margin*(.27+.73*nl);
  col*=1.-.27*exp(-abs(depth-.004)*274.);
  col=mix(col,vec3(.099,.163,.17),flow.w*.76);
  outColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),alpha);
}`;

function riverFishGPU() {
  return studioGL(({gl,surface,software,program,vao,buffer,attributes})=>{
    const shader=program(riverFishVertex,riverFishFragment);
    const geometry=riverAnatomy(!software), layout=vao();
    buffer(geometry.vertices);attributes([3,3,2,2]);buffer(geometry.indices,gl.ELEMENT_ARRAY_BUFFER);
    return {draw(s,p) {
      // Fixed tiers keep a stable pixel footprint while the fish recedes.
      const res=Math.min(1536,Math.max(256,Math.ceil(p.size*(software?1.06:1.55)/128)*128));
      if(surface.width!==res){surface.width=res;surface.height=res/2}
      gl.viewport(0,0,res,res/2);
      gl.clearColor(0,0,0,0);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(layout);gl.useProgram(shader.p);
      gl.uniform2f(shader.u.extent,1.08,.54);
      gl.uniform4f(shader.u.pose,.235+s.roll,s.pitch,s.heave,s.bend);
      gl.uniform4f(shader.u.flow,s.fins,s.angular,s.time*1.4,s.departure>.98?1:s.departure);
      gl.disable(gl.BLEND);
      gl.drawElements(gl.TRIANGLES,geometry.solid,gl.UNSIGNED_SHORT,0);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES,geometry.indices.length-geometry.solid,gl.UNSIGNED_SHORT,geometry.solid*2);
      gl.bindVertexArray(null);
      return surface;
    }};
  },{alpha:true,antialias:true});
}

// Scan-convert the same anatomical surface when WebGL is unavailable.
// The depth buffer and colour image are allocated once, even during replay.
function riverFishCanvas() {
  const mesh=riverAnatomy(false),v=mesh.vertices,indices=mesh.indices;
  const canvas=document.createElement("canvas"),g=canvas.getContext("2d");
  const w=canvas.width=576,h=canvas.height=288,k=w/1.08;
  const image=g.createImageData(w,h),pixels=image.data,zbuf=new Float32Array(w*h);
  const a=new Float32Array(v.length);
  let stamp=-1;
  return {draw(s){
    const frame=Math.floor(30*s.time);
    if(frame===stamp)return canvas;
    stamp=frame;
    pixels.fill(0);zbuf.fill(-1);
    const co=Math.cos(.235+s.roll),si=Math.sin(.235+s.roll);
    for(let i=0;i<v.length;i+=10){
      const x=v[i],t=riverEase((x-.03)/.51),fin=v[i+9];
      const y=v[i+1]+t*t*s.bend+fin*(s.fins+s.angular*(.38+1.3*x))*(.23+.6*t);
      const z=v[i+2]+fin*(s.fins*.39+s.angular*.26)+t*s.bend*.35;
      const Y=co*y-si*z,Z=co*z+si*y+x*s.pitch;
      const wave=Math.sin(x*23+Y*31+s.time*1.4);
      const d=.057+wave*.0031-.48*Y-.877*Z-s.heave;
      a[i]=w/2+k*(x+Math.max(0,d)*.027*wave);a[i+1]=h/2+k*(Y+.14*Math.max(0,d));a[i+2]=Z;
      a[i+3]=.39*v[i+3]+.75*(v[i+4]*co-v[i+5]*si)+.55*(v[i+5]*co+v[i+4]*si);
      a[i+4]=d;a[i+5]=v[i+6];a[i+6]=v[i+7];a[i+7]=v[i+8];a[i+8]=wave;
    }
    for(let j=0;j<indices.length;j+=3){
      const l=indices[j]*10,m=indices[j+1]*10,n=indices[j+2]*10;
      const x=a[l],y=a[l+1],ux=a[m]-x,uy=a[m+1]-y,vx=a[n]-x,vy=a[n+1]-y;
      const den=ux*vy-vx*uy;if(Math.abs(den)<.002)continue;
      const x0=Math.max(0,Math.ceil(x+Math.min(0,ux,vx))),x1=Math.min(w-1,Math.floor(x+Math.max(0,ux,vx)));
      const y0=Math.max(0,Math.ceil(y+Math.min(0,uy,vy))),y1=Math.min(h-1,Math.floor(y+Math.max(0,uy,vy)));
      const kind=a[l+7];
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
        const b=((px-x)*vy-(py-y)*vx)/den,c=((py-y)*ux-(px-x)*uy)/den,aa=1-b-c;
        if(Math.min(aa,b,c)<-1e-5)continue;
        const id=py*w+px,z=aa*a[l+2]+b*a[m+2]+c*a[n+2];
        if(z<=zbuf[id])continue;
        zbuf[id]=z;
        const d=aa*a[l+4]+b*a[m+4]+c*a[n+4],u=aa*a[l+5]+b*a[m+5]+c*a[n+5],v=aa*a[l+6]+b*a[m+6]+c*a[n+6];
        const nl=aa*a[l+3]+b*a[m+3]+c*a[n+3],luma=.57+.49*Math.max(0,nl)+.22*Math.max(0,nl)**14;
        let r,g,bv,alpha=1;
        if(kind===0){
          const row=v*6.6+.74*Math.sin(u*5.2)-.52;
          const val=u*62+.95*v*v+.5*Math.round(row)+2.12*(row-Math.round(row))**2;
          const scale=val-Math.floor(val);
          const tone=riverEase((v+1.36)/1.77),body=riverEase((u-.17)/.046);
          const light=63+162*tone**.57+(scale<.14?-36:scale>.80?22:0)*body;
          const line=.182-.034*((py-h/2)/k/.085)**2;
          const head=.56+.44*riverEase(u/.18)-.44*Math.exp(-Math.abs(u-line)*277);
          r=light*head;g=r+6;bv=r+6-tone*21;
        }else if(kind===2){const r2=u*u+v*v;r=r2<.24?105:r2<.67?190:54;g=r-5;bv=r-24;}
        else if(kind===1||kind===3){r=97;g=59;bv=46;}
        else{r=152;g=112;bv=72;alpha=.67-.25*u+.2*Math.cos(v*6.283);}
        const wet=Math.exp(-Math.max(0,d)*4.5),lit=wet*luma,edge=Math.exp(-Math.abs(d)*480)*69;
        const pi=id*4;
        if(kind>3&&pixels[pi+3]===255){
          pixels[pi]=pixels[pi]*(1-alpha)+r*lit*alpha;
          pixels[pi+1]=pixels[pi+1]*(1-alpha)+g*lit*alpha;
          pixels[pi+2]=pixels[pi+2]*(1-alpha)+bv*lit*alpha;
          continue;
        }
        pixels[pi]=r*lit+50*(1-wet)+edge;pixels[pi+1]=g*lit+100*(1-wet)+edge;
        pixels[pi+2]=bv*lit+114*(1-wet)+edge;pixels[pi+3]=255*alpha;
      }
    }
    g.putImageData(image,0,0);return canvas;
  }};
}
