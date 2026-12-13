// The Last Farewell • depth-tested woodland, leaf transmission and lens
function farewellRenderer() {
  return studioGL(({gl,surface,software,program,buffer,vao,attributes,texture,own})=>{
    const define=software?"#define LEAN 1\n":"";
    const camera=define+`
uniform mat3 view;
uniform vec3 eye;
uniform vec4 lens;
uniform vec3 twig;
uniform float time;
uniform float still;
uniform vec3 centre;
const vec3 sun=vec3(-.11948,.65713,-.74423);
const vec3 east=vec3(.98744,0.,-.15853);
const vec3 north=vec3(.10418,.75377,.64888);
vec3 lightSpace(vec3 p){
  p-=vec3(-.8,4.,-.8);
  return vec3(dot(east,p)*.117,dot(north,p)*.117,-dot(sun,p)*.06);
}
vec4 project(vec3 p){
  vec3 d=(p-eye)*view;
  return vec4(d.xy*lens.xy+lens.zw*d.z,d.z*1.001-.082,d.z);
}
vec3 sway(vec3 p,float nearTree){
  vec3 delta=p-vec3(.08,5.46,0.);
  float weight=clamp((p.y-3.2)/2.26,0.,1.)*clamp((p.x+2.10)/2.18,.15,1.);
  return p+nearTree*weight*(twig+vec3(.012,.002,.006)*still*
    (sin(1.63*time+delta.x*.62+delta.z)-sin(1.63*time)));
}
`;
    const lighting=`
uniform sampler2D shadeMap;
uniform highp sampler2DShadow shadows;
out vec4 color;
float gap(vec3 p) {
  vec2 q=vec2(dot(east,p),dot(north,p));
  // Wind shifts the small canopy gaps farther from their receiving surface.
  q+=twig.xz*(.6+.38*max(0.,4.7-p.y));
  vec3 n=texture(shadeMap,q*.076+twig.xz*.08).rgb;
  float small=texture(shadeMap,q*.223+twig.xz*.55).r;
  return smoothstep(.34,.66,n.r*.61+n.b*.29+.26*small+n.g*.12-.08);
}
float visible(vec3 p,vec3 n) {
#ifdef LEAN
  return 1.;
#else
  vec3 q=lightSpace(p+.007*n)*.5+.5;
  float outer=max(abs(q.x-.5),abs(q.y-.5));
  if(outer>.5)return 1.;
  q.z-=.00048;
  return mix(texture(shadows,q),1.,smoothstep(.41,.5,outer));
#endif
}
vec3 aerial(vec3 radiance,vec3 p,float z){
  vec3 ray=normalize(p-eye);
  float glare=pow(max(0.,dot(ray,sun)),6.);
  vec3 air=mix(vec3(.248,.319,.342),vec3(.94,.777,.39),.11+.77*glare);
  float extinction=1.-exp(-.054*max(0.,z-2.65));
#ifndef LEAN
  float beam=0.;
  float endZ=min(13.,z);
  // Integrate light through a fixed volume of the canopy shadow.
  for(int i=0;i<5;i++){
    vec3 q=lightSpace(eye+ray*(float(i)+.5)*(.2*endZ))*.5+.5;
    beam+=texture(shadows,q);
  }
  radiance+=vec3(1.,.72,.38)*beam*.0023*endZ*(.08+glare*2.);
#endif
  return mix(radiance,air,extinction);
}
vec3 displayRGB(vec3 light){
  vec3 c=max(light,vec3(0));
  return sqrt(c*1.08/(.98+.65*c));
}
`;
    const woodVertex=camera+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 bark;
layout(location=3) in vec4 data;
out vec3 P,N;
out vec2 uv;
out vec3 info;
void main(){
  P=sway(position,data.w);
  N=normal; uv=bark; info=data.xyz;
#ifdef LIGHT
  gl_Position=vec4(lightSpace(position),1.);
#else
  gl_Position=project(P);
#endif
}
`;
    const woodFragment=camera+lighting+`
uniform sampler2D barkMap, groundMap;
uniform mat3 turn;
float contactShade(vec3 p,vec2 slope,float penumbra) {
  vec2 i=turn[0].xz-slope*turn[0].y,j=turn[1].xz-slope*turn[1].y;
  float det=i.x*j.y-j.x*i.y;
  vec2 d=p.xz-centre.xz+slope*(centre.y-p.y);
  vec2 q=vec2(d.x*j.y-d.y*j.x,d.y*i.x-d.x*i.y)*sign(det)/max(.136,abs(det));
  float v=.5-q.y/.37;
  float width=.109*pow(max(0.,sin(clamp((v-.107)/.893,0.,1.)*3.141593)),.679);
  float sdf=max(abs(q.x)-width,abs(q.y+.0195)-.167);
  return (1.-smoothstep(-penumbra,penumbra,sdf))*smoothstep(.035,.18,abs(det));
}
in vec3 P,N;
in vec2 uv;
in vec3 info;
void main() {
  float z=1./gl_FragCoord.w;
  vec3 n=normalize(N+vec3(.00001)),v=normalize(eye-P);
  float tint=info.y,occ=info.z;
  vec3 base;
  float spec=.016;
  if(info.x<.5){
    vec4 depth=texture(barkMap,uv);
    vec3 world=texture(shadeMap,(P.xy+P.zy*.27)*.42).rgb;
    float moist=1.-smoothstep(.07,.92,P.y+.24*world.b);
    float moss=smoothstep(.56,.87,depth.a*.66+moist*.54+world.r*.49);
    float height=depth.b*.84+world.g*.16;
    vec3 brown=mix(vec3(.044,.029,.022),vec3(.237,.185,.126),height);
    base=brown*(.48+tint*.59)*(.37+height*.87);
    base=mix(base,vec3(.26,.281,.213)*(.4+.94*height),.63*depth.a*world.r);
    base=mix(base,vec3(.055,.078,.024)*(.5+1.4*world.g),moss);
    occ*=.56+.64*height;
    vec3 px=dFdx(P),py=dFdy(P);
    vec2 ux=dFdx(uv),uy=dFdy(uv);
    vec3 T=normalize(px*uy.y-py*ux.y+vec3(1.e-10));
    vec3 B=normalize(py*ux.x-px*uy.x+vec3(1.e-10));
    n=normalize(n+((depth.r-.5)*T+(depth.g-.5)*B)*1.78*sign(ux.x*uy.y-uy.x*ux.y));
    spec=(.006+moist*.061)*height;
  } else if(info.x<1.5){
    float ring=length(uv-.5);
    float grain=texture(shadeMap,uv).g;
    base=mix(vec3(.075,.035,.017),vec3(.315,.182,.087),
      smoothstep(.05,.4,ring)*(.77+.21*cos(ring*105.+grain*3.1)));
  } else if(info.x<2.5) {
    vec3 breakup=texture(shadeMap,uv*.176).rgb;
    vec3 dirt=texture(groundMap,uv*.43+.038*breakup.rb).rgb;
    vec3 litter=texture(groundMap,uv.yx*vec2(-.82,.82)+.026*breakup.gb).rgb;
    base=mix(dirt*dirt,litter*litter,.19+.42*breakup.b);
    base*=.69+.75*breakup.r;
    float loft=max(0.,centre.y-P.y);
    vec2 delta=(P.xz-centre.xz+sun.xz*loft/sun.y)*vec2(1.12,.84);
    float radius=.148+loft*.32;
    float shadow=.42*exp(-dot(delta,delta)/(radius*radius));
    // Resolve the blade silhouette only inside its projected footprint.
    if(loft<.68 && dot(delta,delta)<(.38+loft)*(.38+loft)){
      float occlusion=contactShade(P,vec2(0.),.017+loft*.92);
      float projected=contactShade(P,sun.xz/sun.y,.01+loft*.34);
      shadow+=.29*occlusion+.36*projected;
    }
    occ*=1.-min(.94,shadow)*exp(-loft*3.7);
    base*=1.32+.25*breakup.b;
    occ*=.45+.55*smoothstep(.26,.89,length(P.xz-vec2(-1.96,-.94)));
  } else {
    vec3 scale=texture(shadeMap,uv*3.8).rgb;
    base=mix(vec3(.048,.038,.024),vec3(.218,.186,.143),tint)*(.36+scale.g);
    n=normalize(n+.4*(scale-.5));
  }
  float direct=(.18+.82*gap(P))*visible(P,n);
  float facing=max(0.,dot(n,sun));
  float shine=spec*pow(max(0.,dot(normalize(v+sun),n)),21.)*direct;
  vec3 sky=mix(vec3(.251,.172,.12),vec3(.56,.60,.64),n.y*.5+.5);
  float side=pow(max(0.,dot(n,vec3(.748,.30,.591))),1.7);
  vec3 diffuse=sky*(.68+.72*side)+vec3(3.21,2.52,1.44)*direct*(facing+.39*side);
  color=vec4(displayRGB(aerial((base*diffuse+shine)*occ,P,z)),1.);
}`;
    const sprayVertex=camera+`
layout(location=0) in vec2 coord;
layout(location=1) in vec4 stem;
layout(location=2) in vec4 axis;
layout(location=3) in vec4 span;
layout(location=4) in vec4 flags;
out vec3 P,N;
out vec3 info;
out vec2 uv;
void main(){
  float v=coord.y,u=coord.x,len=stem.w;
  float f=flags.w;
  vec3 p=sway(stem.xyz,flags.x);
  float w=still*(sin(time*1.48+dot(p,vec3(.48,.19,.63)))+
    .51*sin(time*2.39+flags.z)+.28*sin(time*4.12+flags.z*2.3));
  vec3 d=axis.xyz,b=span.xyz,h=normalize(cross(b,d));
  float swayFactor=f==1.?.0:f==3.?.056:.168;
  float bend=flags.y*(.41+abs(u)*.18)+w*swayFactor;
  float edge=u*axis.w;
  vec3 vec=d*v+b*edge+h*(.12*abs(edge)+v*(1.-v)*bend);
  vec+=vec3(w*swayFactor,-flags.y,0.)*v*v;
  if(f==1.)vec.y=vec.y+flags.y*v*v+.13*abs(edge);
  P=p+len*vec;
  N=normalize(h-.22*u*b-d*(1.-2.*v)*bend);
  if(f==1.)N=normalize(vec3(.24*N.x,.9,.24*N.z));
  info=vec3(span.w,f,flags.z);
  uv=vec2(u,v);
#ifdef LIGHT
  gl_Position=vec4(lightSpace(P),1.);
#else
  gl_Position=project(P);
#endif
}
`;
    const sprayFragment=camera+lighting+`
uniform sampler2D veins;
in vec3 P,N,info;
in vec2 uv;
void main(){
  float tint=clamp(info.x,0.,1.),kind=info.y;
  float z=1./gl_FragCoord.w;
  float w=sin(uv.y*3.14159);
  float edge=abs(uv.x)/(.16+.96*w);
  vec3 n=normalize(N),v=normalize(eye-P);
  vec4 leaf=texture(veins,vec2(.5+uv.x*.48,uv.y*.88+.12));
  vec3 c=mix(vec3(.034,.079,.014),vec3(.484,.266,.041),smoothstep(.02,.53,tint));
  c=mix(c,vec3(.337,.086,.013),smoothstep(.51,.91,tint));
  float vein=leaf.g;
  if(kind<1.5){
    float serration=sin(uv.y*63.+info.z)*.038+.026*leaf.r;
    if(abs(uv.x)>.015+pow(w,.88)*(.91+serration))discard;
  }
  if(kind>2.5){
    vec3 spray=texture(shadeMap,uv*vec2(.19,.28)+info.z*.58).rgb;
    if(spray.r+spray.b*.66<.52+.42*edge)discard;
    c*=(.73+.88*spray.g)*(.76+.22*sin(info.z*4.));
  } else if(kind>1.5){
    c=mix(vec3(.032,.077,.012),vec3(.252,.143,.021),tint);
  } else if(kind>.5){
    c*=vec3(.51,.43,.33)*(.43+.62*w);
    c=mix(c,vec3(.036,.022,.012),leaf.b);
  }
  c*=.29+1.23*leaf.r+.32*vein;
  float sunlit=visible(P,n)*(.23+.77*gap(P));
  float front=abs(dot(n,sun));
  float back=max(0.,dot(-v,sun));
  vec3 lit=c*( .254+.15*v.y+vec3(2.36,1.83,.87)*(.26+.91*front)*sunlit);
  if(abs(kind-1.)>.3)lit+=c*vec3(1.31,1.07,.61)*back*(1.-.68*vein)*(.12+sunlit);
  color=vec4(displayRGB(aerial(lit,P,z)),1.);
}`;
    const leafVertex=camera+`
layout(location=0) in vec3 blade;
layout(location=1) in vec2 modes;
layout(location=2) in vec2 coord;
layout(location=3) in vec3 smoothN;
uniform mat3 turn;
uniform vec2 flex;
out vec3 P,N;
out vec2 uv;
void main(){
  vec3 bent=blade+vec3(0.,0.,dot(modes,flex));
  P=centre+turn*bent;
  N=turn*smoothN; uv=coord;
  gl_Position=project(P);
}`;
    const leafFragment=camera+lighting+`
uniform sampler2D veins;
in vec3 P,N;
in vec2 uv;
void main(){
  vec4 leaf=texture(veins,uv);
  vec2 stepSize=vec2(1.)/vec2(textureSize(veins,0));
  vec3 v=normalize(eye-P);
  vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
  vec3 face=normalize(N);
  float side=sign(dot(face,v));
  vec3 n=normalize(normal*.41+side*face*.59);
  vec2 relief=vec2(texture(veins,uv+vec2(stepSize.x,0)).g-texture(veins,uv-vec2(stepSize.x,0)).g,
                   texture(veins,uv+vec2(0,stepSize.y)).g-texture(veins,uv-vec2(0,stepSize.y)).g);
  vec3 detail=texture(shadeMap,uv*vec2(.57,.84)).rgb-.5;
  // Rotate vein relief with the lamina through the tumble.
  vec3 px=dFdx(P),py=dFdy(P);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec3 tangent=normalize(px*dy.y-py*dx.y+vec3(1.e-10));
  vec3 bitangent=normalize(py*dx.x-px*dy.x+vec3(1.e-10));
  float handed=sign(dx.x*dy.y-dy.x*dx.y);
  n=normalize(n-.28*handed*(relief.x*tangent+relief.y*bitangent)+.085*detail);
  if(leaf.a<.42)discard;
  float dry=leaf.b;
  float rib=(1.-smoothstep(.0,.012,abs(uv.x-.5)))*(1.-.49*uv.y);
  float vein=max(rib,leaf.g);
  vec3 albedo=mix(vec3(.345,.061,.012),vec3(.92,.44,.038),smoothstep(.06,.98,leaf.r));
  albedo=mix(albedo,vec3(.435,.268,.067),smoothstep(.64,.99,leaf.r));
  albedo=mix(albedo,vec3(.128,.047,.009),smoothstep(.04,.44,dry));
  albedo=mix(albedo,vec3(.804,.49,.158),.65*vein);
  if(side<0.)albedo=albedo*vec3(.92,.99,1.43)+vec3(.018,.021,.017);
  if(uv.y<.107){
    albedo=mix(vec3(.14,.051,.014),vec3(.565,.241,.043),.55*leaf.r+.42*vein);
    vein=.91;
  }
  float back=max(0.,-dot(n,sun)),front=max(0.,dot(n,sun));
  float falloff=.47+.53*gap(P);
  float cover=.5+.5*visible(P,n);
  float transmission=back*(1.-vein*.67)*(1.-dry*.7)*cover;
  float f0=.025+.18*pow(1.-max(0.,dot(n,v)),5.);
  float rough=.36+.43*dry+.12*vein;
  float gloss=f0*pow(max(0.,dot(n,normalize(v+sun))),2./(rough*rough));
  vec3 shade=vec3(.395,.38,.35)+vec3(1.,.79,.52)*front*falloff*1.72;
  shade+=vec3(2.07,1.71,.89)*transmission*(.73+.27*falloff);
  vec3 lit=albedo*shade+gloss+vec3(.114,.077,.034)*vein*vein*(1.12-.98*abs(uv.x-.5));
  color=vec4(displayRGB(lit),1.);
}`;
    const fullScreen=`
out vec2 st;
void main(){
  st=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(st*2.-1.,1.,1.);
}`;
    const skyFragment=camera+lighting+`
in vec2 st;
void main(){
  vec3 ray=normalize(view*vec3((st*2.-1.-lens.zw)/lens.xy,1.));
  float glow=pow(max(0.,dot(sun,ray)),13.);
  vec2 uv=ray.xz/(max(0.,ray.y)+.38);
  float wisp=texture(shadeMap,uv*.59+time*.0017).r;
  vec3 air=mix(vec3(.961,.851,.643),vec3(.244,.489,.631),smoothstep(.01,.87,ray.y));
  air+=wisp*.15+vec3(1.81,1.35,.76)*glow;
  color=vec4(displayRGB(air),1.);
}`;
    const lensFragment=define+`
uniform highp sampler2D scene,depth;
uniform vec2 pixel;
uniform float focus;
in vec2 st;
out vec4 color;
void main(){
  float z=texture(depth,st).r;
  // The lens circle of confusion is proportional to the difference in
  // dioptres, so the leaf and the sharp patch of soil travel together.
  float error=abs((1.001-(z*2.-1.))/.082-focus);
  vec3 base=texture(scene,st).rgb;
  float radius=min(error*error*12.7,6.9);
  vec3 sum=base*base;
  float total=1.;
  if(radius>.46){
    vec2 delta=vec2(.65,.76);
    for(int i=1;i<=13;i++){
      delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
      vec2 q=clamp(st+delta*sqrt(float(i)/13.)*pixel*radius,pixel,1.-pixel);
      float depthQ=texture(depth,q).r;
      float w=smoothstep(-.012,-.001,depthQ-z);
      vec3 c=texture(scene,q).rgb;
      sum+=w*c*c;total+=w;
    }
  }
  color=vec4(sqrt(sum/total),1.);
}`;
    // On CPU WebGL, retain a distant stand while the camera lingers near
    // the same perch. A wider frustum supplies real pixels for the pan.
    // The branch, hero, wind and terrain stay live. Descent uses full geometry.
    const reuseScreen=camera+`
uniform mat3 oldView;
uniform vec4 oldLens;
uniform vec3 travel;
out vec3 reprojection;
void main(){
  vec2 clip=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  vec3 ray=view*vec3((clip-lens.zw)/lens.xy,1.);
  vec3 d=(ray+travel)*oldView;
  reprojection=vec3(d.xy*oldLens.xy+d.z*(oldLens.zw+1.),2.*d.z);
  gl_Position=vec4(clip,1.,1.);
}`;
    const reuseFragment=`
uniform sampler2D grove,groveDepth;
uniform vec4 oldLens;
uniform mat3 oldView,view;
uniform vec3 travel;
in vec3 reprojection;
out vec4 color;
void main(){
  vec2 uv=reprojection.xy/reprojection.z;
  // Depth from the stored stand lets distant trunks meet the sloping soil.
  float depth=texture(groveDepth,uv).r;
  color=textureLod(grove,uv,depth<1. ? .5 : 2.38);
  gl_FragDepth=1.;
  if(depth<1.){
    float z=.041/(1.0005-depth);
    vec3 ray=oldView*vec3((uv*2.-1.-oldLens.zw)/oldLens.xy,1.);
    float currentZ=dot(view[2],z*ray-10.*travel);
    gl_FragDepth=clamp(1.0005-.041/max(.041,currentZ),0.,1.);
  }
}`;

    // SwiftShader can be vertex bound in the crowns. Outside the focus range
    // evaluate canopy extinction and incident light once per vertex. Close
    // bark and leaves keep their per-fragment relief and transmission.
    const distant=camera+`
out vec3 lit;
out vec2 pattern;
vec3 haze(vec3 c,vec3 p){
  vec3 ray=p-eye;
  float z=length(ray),s=max(dot(ray/z,sun),0.);
  vec3 fog=mix(vec3(.248,.319,.342),vec3(.94,.777,.39),.11+.77*pow(s,6.));
  vec3 light=mix(fog,c,exp(-.054*max(z-2.65,0.)));
  return sqrt(1.08*light/(.98+.65*light));
}
`;
    const farWood=distant+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 bark;
layout(location=3) in vec4 data;
void main(){
  vec3 n=normal;
  float diffuse=.29+.13*n.y+.59*max(0.,dot(n,sun))+.27*max(0.,n.x);
  float occlusion=.81+.18*sin(position.x*1.95+position.y*1.26);
  lit=haze(vec3(.135,.098,.067)*diffuse*data.z*(.6+data.y)*occlusion,position);
  pattern=bark;
  gl_Position=project(position);
}`;
    const farLeaves=distant+`
layout(location=0) in vec2 uv;
layout(location=1) in vec4 stem;
layout(location=2) in vec4 axis;
layout(location=3) in vec4 span;
layout(location=4) in vec4 flags;
void main(){
  float v=uv.y;
  vec3 p=stem.xyz+stem.w*(axis.xyz*v+span.xyz*uv.x*axis.w);
  p.y-=flags.y*v*v*stem.w;
  p.x+=still*.054*v*sin(time*1.48+dot(stem.xyz,vec3(.48,.19,.63)));
  vec3 c=mix(vec3(.04,.081,.017),vec3(.48,.263,.041),smoothstep(.02,.53,span.w));
  c=mix(c,vec3(.337,.086,.013),smoothstep(.51,.91,span.w));
  float falloff=.73+.22*sin(flags.z*4.);
  float cover=.78+.22*sin(dot(stem.xyz,vec3(.81,1.42,.45)));
  float warmth=abs(dot(cross(span.xyz,axis.xyz),sun))*.89;
  lit=haze(c*cover*falloff*(.37+(warmth+.56*v)*vec3(1.6,1.1,.55)),p);
  pattern=uv*vec2(.17,.33)+flags.z*.58;
  gl_Position=project(p);
}`;
    const farSurface=`
in vec3 lit;
in vec2 pattern;
uniform sampler2D shadeMap;
out vec4 color;
void main(){
  color=vec4(lit*(.82+.36*texture(shadeMap,pattern).g),1.);
}`;

    const programs={
      tree:program(woodVertex,woodFragment),
      spray:program(sprayVertex,sprayFragment),
      blade:program(leafVertex,leafFragment),
      sky:program(fullScreen,skyFragment)
    };
    if(!software){
      programs.lens=program(fullScreen,lensFragment);
      programs.cast=program("#define LIGHT\n"+woodVertex,"void main(){}");
      programs.castSpray=program("#define LIGHT\n"+sprayVertex,"void main(){}");
    }
    if(software){
      programs.reuse=program(reuseScreen,reuseFragment);
      programs.stand=program(farWood,farSurface);
      programs.tufts=program(farLeaves,farSurface);
    }
    const maps=autumnMaps(software);
    function upload(i,data,repeat=true){
      texture(i,null,repeat,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,maps.size,maps.size,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(data.buffer));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    upload(0,maps.canopy);upload(1,maps.bark);upload(2,maps.blade,false);
    texture(3,maps.earth);
    const samplers={shadeMap:0,barkMap:1,veins:2,groundMap:3,shadows:4,scene:5,depth:6,grove:7,groveDepth:8};
    for(const {p,u} of Object.values(programs)){
      gl.useProgram(p);
      for(const [name,unit] of Object.entries(samplers))if(u[name])gl.uniform1i(u[name],unit);
    }

    const forest=growWoodland(software);
    const trees=vao();
    buffer(forest.vertices);attributes([3,3,2,4]);
    buffer(forest.indices,gl.ELEMENT_ARRAY_BUFFER);
    const leaves=vao();
    // Five real facets following a folded blade. The group start is an offset
    // into the same instance buffer, so culled regions require no copies.
    const corners=[0,0,-.8,.26,0,.33,.79,.31,-1,.59,0,.62,.94,.58,0,1];
    const tris=[0,1,2,0,2,3,1,4,2,4,5,2,2,5,6,2,6,3,4,7,5,5,7,6];
    buffer(new Float32Array(corners));attributes([2]);
    buffer(new Uint16Array(tris),gl.ELEMENT_ARRAY_BUFFER);
    const instances=buffer(forest.leaves);attributes([4,4,4,4],1,1);
    const groups=forest.groups;
    // Unused CPU copies may be reclaimed after upload.
    forest.vertices=forest.leaves=forest.indices=null;

    const hero=vao();
    const bladeVertices=[],bladeIndices=[];
    const cols=software?18:38,rows=software?80:150;
    const V=(i,j)=>FarewellNature.blade((i/cols)*2-1,j/rows);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const p=V(i,j),x=V(Math.min(cols,i+1),j),y=V(i,Math.min(rows,j+1));
      const a=V(Math.max(0,i-1),j),b=V(i,Math.max(0,j-1));
      const dx=x[0]-a[0],dy=x[1]-a[1],dz=x[2]-a[2];
      const ex=y[0]-b[0],ey=y[1]-b[1],ez=y[2]-b[2];
      const nx=ey*dz-ez*dy,ny=ez*dx-ex*dz,nz=ex*dy-ey*dx;
      const len=Math.hypot(nx,ny,nz)||1;
      for(const sign of [1,-1])bladeVertices.push(p[0],p[1],p[2]+sign*p[5],p[3],p[4],i/cols,j/rows,nx/len,ny/len,nz/len);
      const n=(j*(cols+1)+i)*2,above=n-(cols+1)*2;
      if(j&&i)for(let k=0;k<2;k++)bladeIndices.push(above-2+k,n-2+k,n+k,n+k,above+k,above-2+k);
      if(j&&(i===0||i===cols))bladeIndices.push(n,above,n+1,n+1,above,above+1);
      if(i&&(j===0||j===rows))bladeIndices.push(n,n-2,n+1,n+1,n-2,n-1);
    }
    buffer(new Float32Array(bladeVertices));attributes([3,2,2,3]);
    buffer(new Uint16Array(bladeIndices),gl.ELEMENT_ARRAY_BUFFER);
    const empty=vao();
    const setDepth=(unit,t,w,h)=>{
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);
    };
    function framebuffer(){
      const fb=own(gl.createFramebuffer(),"deleteFramebuffer");gl.bindFramebuffer(gl.FRAMEBUFFER,fb);return fb;
    }
    const check=()=>{
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Woodland framebuffer incomplete");
    };
    function offset(base){
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      for(let j=0;j<4;j++)gl.vertexAttribPointer(j+1,4,gl.FLOAT,false,64,base*4+j*16);
    }
    const end=groups.at(-1),count=end.start+end.count;
    let fb=null,rgb,depth,cache,stand,standDepth,reference;
    const travel=new Float32Array(3);
    const guard=1.19;
    let cacheW,cacheH;
    if(software){
      cache=framebuffer();stand=texture(7,null,false,true);
      standDepth=texture(8,null,false,false);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    }
    gl.enable(gl.DEPTH_TEST);
    if(!software){
      framebuffer();
      const depthMap=texture(4,null,false,false);
      setDepth(4,depthMap,1536,1536);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check();
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.viewport(0,0,1536,1536);
      gl.useProgram(programs.cast.p);gl.bindVertexArray(trees);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
      gl.useProgram(programs.castSpray.p);gl.bindVertexArray(leaves);
      gl.drawElementsInstanced(gl.TRIANGLES,tris.length,gl.UNSIGNED_SHORT,0,end.base/16+end.instances);
      fb=framebuffer();rgb=texture(5,null,false,false);
      depth=texture(6,null,false,false);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    }
    let width=0,height=0;
    function resize(w,h){
      width=surface.width=w;height=surface.height=h;
      if(fb){
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D,rgb);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rgb,0);
        setDepth(6,depth,w,h);check();
      }
      if(software){
        cacheW=Math.ceil(w*guard);cacheH=Math.ceil(h*guard);
        gl.bindFramebuffer(gl.FRAMEBUFFER,cache);
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D,stand);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cacheW,cacheH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,stand,0);
        setDepth(8,standDepth,cacheW,cacheH);
        check();reference=null;
      }
      gl.viewport(0,0,w,h);
    }
    const view=new Float32Array(9),turn=new Float32Array(9),lens=new Float32Array(4);
    const delta=new Float32Array(3);
    return {draw(W,H,f,cx,cy,eye,right,up,forward,S,a,offsetTip,stillness){
      if(width!==W||height!==H)resize(W,H);
      view.set(right);view.set(up,3);view.set(forward,6);
      lens[0]=2*f/W;lens[1]=2*f/H;lens[2]=2*cx/W-1;lens[3]=1-2*cy/H;
      const axes=FarewellNature.axes(a);
      for(let i=0;i<3;i++){delta[i]=S.p[i]-eye[i];turn.set(axes[i],3*i)}
      const focus=Math.max(.31,forward[0]*delta[0]+forward[1]*delta[1]+forward[2]*delta[2]);
      const use=({p,u},vao)=>{
        gl.useProgram(p);gl.bindVertexArray(vao);
        if(u.view)gl.uniformMatrix3fv(u.view,false,view);
        if(u.eye)gl.uniform3fv(u.eye,eye);
        if(u.lens)gl.uniform4fv(u.lens,lens);
        if(u.twig)gl.uniform3fv(u.twig,offsetTip);
        if(u.centre)gl.uniform3fv(u.centre,S.p);
        if(u.still)gl.uniform1f(u.still,stillness);
        if(u.time)gl.uniform1f(u.time,S.t);
        if(u.turn)gl.uniformMatrix3fv(u.turn,false,turn);
        return u;
      };
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      const above=eye[1]>3.9&&forward[1]-(H-cy)*up[1]/f-W*Math.abs(right[1])/f>-.07;
      const low=eye[1]<.89&&forward[1]+cy*up[1]/f+W*Math.abs(right[1])/f<-.162;
      const perched=S.phase==="attached"||S.phase==="approach"||S.phase==="farewell";
      // During descent only the remote stands share a reprojection. The
      // woodland edge, subject, soil and litter still write current depth.
      const reuse=software&&(perched||!low);
      const drawRange=(start,end,distant=false)=>{
        const first=groups[start],last=groups[end-1];
        use(distant?programs.stand:programs.tree,trees);
        gl.drawElements(gl.TRIANGLES,last.start+last.count-first.start,gl.UNSIGNED_INT,first.start*4);
        use(distant?programs.tufts:programs.spray,leaves);offset(first.base);
        gl.drawElementsInstanced(gl.TRIANGLES,tris.length,gl.UNSIGNED_SHORT,0,(last.base-first.base)/16+last.instances);
      };
      const sky=()=>{
        gl.depthFunc(gl.LEQUAL);use(programs.sky,empty);gl.drawArrays(gl.TRIANGLES,0,3);
      };
      if(reuse){
        if(reference)for(let i=0;i<3;i++)travel[i]=(eye[i]-reference.eye[i])/10;
        // Rebuild if a corner ray could leave the cached field of view.
        const tilt=reference?Math.hypot(view[6]-reference.view[6],view[7]-reference.view[7],view[8]-reference.view[8]):1;
        const shift=Math.hypot(...travel);
        if(!reference || reference.perched!==perched || reference.cx!==cx ||
          (tilt+shift)*Math.max(lens[0],lens[1])>.115 ||
          Math.abs(lens[1]/reference.focal-1)>.055){
          const current=lens.slice();
          for(let j=0;j<4;j++)lens[j]/=guard;
          reference={cx,perched,focal:current[1],eye:eye.slice(),view:view.slice(),lens:lens.slice()};
          travel.fill(0);
          gl.viewport(0,0,cacheW,cacheH);
          gl.bindFramebuffer(gl.FRAMEBUFFER,cache);gl.clear(gl.DEPTH_BUFFER_BIT);
          drawRange(1,groups.length-(perched?2:3),!perched);sky();
          gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,stand);gl.generateMipmap(gl.TEXTURE_2D);
          gl.viewport(0,0,W,H);lens.set(current);
        }
      } else reference=null;
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.LESS);
      const u=use(programs.blade,hero);
      gl.uniform2f(u.flex,S.bow,S.twist);
      gl.drawElements(gl.TRIANGLES,bladeIndices.length,gl.UNSIGNED_SHORT,0);
      if(low||reuse||software){
        drawRange(0,1);
        if(!above)drawRange(groups.length-2,groups.length);
        if(reuse&&!perched)drawRange(groups.length-3,groups.length-2,true);
        if(!low&&!reuse){
          // All stands lie outside a 4 m clearing. Limit the submitted sectors
          // to the horizontal camera cone plus the widest branch spread.
          const yaw=Math.atan2(-forward[0],-forward[2]);
          const left=yaw-Math.atan((W-cx)/f)-.86;
          const rightmost=yaw+Math.atan(cx/f)+.86;
          const a=Math.max(0,Math.ceil((left+1.24)/.48));
          const b=Math.min(6,Math.floor((rightmost+1.24)/.48));
          if(b>=a)drawRange(1+a,2+b,true);
          drawRange(groups.length-3,groups.length-2,true);
        }
      }else drawRange(0,above?groups.length-2:groups.length);
      if(reuse){
        gl.depthFunc(gl.LEQUAL);
        const u=use(programs.reuse,empty);
        gl.uniform3fv(u.travel,travel);
        gl.uniform4fv(u.oldLens,reference.lens);gl.uniformMatrix3fv(u.oldView,false,reference.view);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }else sky();
      if(fb){
        gl.disable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        const u=use(programs.lens,empty);
        gl.uniform2f(u.pixel,1/W,1/H);
        gl.uniform1f(u.focus,1/focus);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      return surface;
    }};
  });
}
