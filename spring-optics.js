// The Obstructed Spring. All optics read the mass model without writing to it.
function springGlass({bank,floor,margin,rock,heights,hydration,shore,outlets}){
  return studioGL(({gl,surface,software,program,vao,buffer,attributes,texture})=>{
    const common=`
    uniform vec4 viewport;
    uniform vec2 origin;
    uniform float t,focus,pressure;
    const vec2 extent=vec2(1600.,1000.);
    const vec2 rockOrigin=vec2(675.,205.),rockSize=vec2(680.,510.);
    vec2 screen(vec2 world){return (world*viewport.z+origin)/viewport.xy;}
    vec2 clip(vec2 world){return (screen(world)*2.-1.)*vec2(1.,-1.);}
    float sq(float x){return x*x;}
    `;
    const plane=common+`
    out vec2 world;
    void main(){
      vec2 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      world=(uv*viewport.xy-origin)/viewport.z;
      gl_Position=vec4((uv*2.-1.)*vec2(1.,-1.),.92,1.);
    }`;
    const pool=program(plane,common+`
    in vec2 world;
    uniform sampler2D bank,ground,margin,stone,noiseMap,coast;
    uniform vec4 waves[6];
    out vec4 color;
    vec2 field(vec2 q){
      return texture(noiseMap,q*vec2(.041,.052)).rg-.5;
    }
    void main(){
      vec2 p=world,uv=p/extent;
      float bankY=texture(coast,vec2(uv.x,.5)).r;
      float distance=p.y-bankY;
      vec2 canopy=field(uv*1.62+t*.0031);
      vec2 shift=vec2(5.3,1.3)*canopy*smoothstep(0.,172.,-distance);
      vec3 background=textureLod(bank,uv+shift/extent,.39+1.07*focus+smoothstep(450.,650.,-distance)).rgb;
      vec4 rocks=texture(margin,uv);
      if(distance> -3.){
        vec2 q=vec2(p.x,p.y*2.89);
        vec2 n=field(q*.003+vec2(-.031,.017)*t);
        vec2 m=field(q*.011+vec2(.033,.06)*t+.19*n);
        vec2 cap=field(q*.024-.033*t+.34*m);
        vec2 slope=.36*n+.155*m+.069*cap;
        float foam=0.;
        for(int i=0;i<6;i++){
          vec4 r=waves[i];
          if(r.w<.01)continue;
          vec2 offset=(p-r.xy)*vec2(1.,3.39);
          float d=length(offset);
          float travel=61.*sqrt(r.z+.004);
          float x=d-travel;
          float ripple=cos(x*.971)*exp(-sq(x/(6.+5.6*r.z)))*r.w;
          slope+=offset/(d+.01)*ripple*.346;
          foam+=max(0.,ripple)*.094;
        }
        float upstream=length((p-vec2(755.,636.))*vec2(.63,1.62));
        slope+=pressure*sin(.34*upstream-t*5.)*exp(-upstream*.018);
        float depth=smoothstep(0.,450.,distance);
        vec3 bed=textureLod(ground,uv+slope*vec2(.009,.011),1.14+.68*depth).rgb;
        float caustic=pow(max(0.,1.-abs(m.x+n.y+.45*cap.x)),12.);
        bed*=vec3(.62,.89,.86)*(.86+.35*caustic);
        vec3 water=mix(bed,vec3(.042,.214,.216),.28+.32*depth);
        vec2 reflection=vec2(p.x,666.-(p.y-652.)*1.61)+slope*vec2(85.,164.);
        vec4 mirror=textureLod(stone,(reflection-rockOrigin)/rockSize,2.1);
        vec3 leaves=textureLod(bank,vec2(uv.x,.28)+slope*.38,3.8).rgb;
        vec3 sky=mix(leaves,vec3(.71,.846,.829),smoothstep(.38,.93,uv.x+cap.x*1.12));
        float incident=clamp(.27+.6*depth-.83*slope.y,.03,1.);
        float fresnel=.022+.96*pow(1.-incident,5.);
        vec3 reflected=mix(sky,mirror.rgb,mirror.a);
        water=mix(water,reflected,.098+.65*fresnel);
        float occlusion=exp(-sq((p.x-1016.)/269.)-sq((p.y-659.)/66.));
        water*=1.-.73*occlusion;
        float facet=exp(-sq((slope.y-.12)/.048)-sq((slope.x+.065)/.17));
        water+=vec3(.82,.94,.87)*(foam+.155*facet*(.55+cap.x));
        water+=vec3(.06,.127,.122)*(.41+.75*n.y);
        background=mix(background,water,smoothstep(-3.,2.,distance+slope.y*7.));
      }
      vec3 c=mix(background,rocks.rgb,rocks.a)*(.98+.25*canopy.x);
      float warmth=exp(-sq((p.x-266.)/517.)-sq((p.y-158.)/347.));
      color=vec4(c+vec3(.099,.083,.045)*warmth,1.);
    }`);
    const boulder=program(common+`
    layout(location=0) in vec3 point;
    layout(location=1) in float damp;
    out vec2 uv;
    out vec3 pos;
    out float wet;
    void main(){
      wet=damp;uv=point.xy/rockSize;
      vec2 world=point.xy+rockOrigin;
      // The camera arcs towards the seep. Anchor the fracture exits to their
      // measured world positions while the upper faces reveal their depth.
      float turn=focus*(1.-smoothstep(474.,564.,world.y));
      world+=vec2(.077,.024)*point.z*turn;
      pos=vec3(world,point.z);
      gl_Position=vec4(clip(world),.67-point.z*.005,1.);
    }`,common+`
    uniform sampler2D stone,noiseMap;
    in vec3 pos;
    in vec2 uv;
    in float wet;
    out vec4 color;
    void main(){
      vec4 texel=texture(stone,uv);
      if(texel.a<.5)discard;
      vec2 p=pos.xy;
      vec2 q=texture(noiseMap,p*.005+vec2(t*.012,-.004*t)).rg-.5;
      float waterline=650.+sq((p.x-1018.)*.016)+q.x*6.+1.78*sin(.116*p.x+t);
      if(p.y>waterline)discard;
      vec3 n=normalize(cross(dFdy(pos),dFdx(pos)));
      float fleck=texture(noiseMap,uv*5.7).g;
      vec3 h=normalize(vec3(-.263+.07*focus,-.395,.865));
      // Seepage fills the finer pores before an uninterrupted film forms.
      float film=smoothstep(.15,.83,wet+.24*(fleck-.5));
      float glint=pow(max(0.,dot(n,h)),mix(12.,76.,film));
      float filterLight=smoothstep(-.26,.39,q.x+.28*q.y);
      vec3 c=texel.rgb*(.787+.41*filterLight)*(.931+.14*fleck);
      c*=1.-film*(.10+.08*(1.-fleck));
      c+=glint*film*vec3(.164,.204,.186)*(.28+filterLight);
      c*=1.-.17*smoothstep(0.,.16,pressure)*wet;
      c=mix(c,vec3(.108,.241,.204),.38*smoothstep(waterline-19.,waterline,p.y));
      c+=.12*exp(-sq(waterline-p.y-1.7));
      color=vec4(c,1.);
    }`);
    // At the neck, volume is transferred from the stem to the bulb. The
    // detached ellipsoid preserves a²b as the first shape mode decays.
    const drops=program(common+`
    uniform vec4 bounds;
    out vec2 q;
    void main(){
      q=vec2((gl_VertexID&1)==0?-1.07:1.07,gl_VertexID<2?-1.62:1.09);
      gl_Position=vec4(clip(bounds.xy+q*bounds.zw),0.,1.);
    }`,common+`
    uniform vec4 bounds;
    uniform sampler2D image;
    uniform float neck;
    in vec2 q;
    out vec4 color;
    float profile(float y){
      float bulb=sqrt(max(0.,1.-y*y));
      if(neck<0.)return bulb;
      float stem=mix(.56,.034,neck)+.34*sq(y+1.087);
      float curve=mix(stem,bulb,smoothstep(-1.04,-.29,y));
      return y< -1.51?0.:curve;
    }
    void main(){
      float r=profile(q.y);
      if(abs(q.x)>=r)discard;
      float z=sqrt(max(.0,r*r-q.x*q.x));
      vec3 normal=normalize(vec3(q.x,-r*(profile(q.y+.009)-profile(q.y-.009))/.018*bounds.z/bounds.w,z+.001));
      float F=.0204+.9796*pow(1.-normal.z,5.);
      vec3 transmitted=refract(vec3(0.,0.,-1.),normal,1./1.333);
      vec2 inside=bounds.xy+q*bounds.zw+transmitted.xy*bounds.z*(5.+6.*z);
      vec2 reflected=bounds.xy+reflect(vec3(0.,0.,-1.),normal).xy*93.;
      vec3 lens=texture(image,screen(inside)*vec2(1.,-1.)+vec2(0.,1.)).rgb;
      vec3 env=texture(image,screen(reflected)*vec2(1.,-1.)+vec2(0.,1.)).rgb;
      float highlight=pow(max(0.,dot(normal,normalize(vec3(-.37,-.46,.86)))),51.);
      float focusLight=exp(-sq((q.y-.64)/.16)-sq((q.x-.26)/.54));
      float secondary=pow(max(0.,dot(normal,normalize(vec3(.58,.41,.6)))),36.);
      vec3 c=mix(lens*vec3(.97,1.18,1.14),env+vec3(.10,.15,.14),F);
      c+=vec3(.92,1.,.945)*(highlight*(.47+.48*env.g)+.24*secondary+.25*z*focusLight);
      color=vec4(c,1.);
    }`);
    const empty=vao(),mesh=vao(),vertices=[],triangles=[];
    const step=software?5:3,cols=Math.ceil(679/step)+1;
    for(let j=0;j<=Math.ceil(509/step);j++)for(let i=0;i<cols;i++){
      const x=Math.min(679,i*step),y=Math.min(509,j*step),k=y*680+x,v=j*cols+i;
      vertices.push(x,y,heights[k],hydration[k]/255);
      const left=Math.max(0,(i-1)*step),above=Math.max(0,(j-1)*step)*680;
      if(i&&j&&(heights[k]>0||heights[above+left]>0||heights[above+x]>0||heights[y*680+left]>0)){
        triangles.push(v-cols-1,v-cols,v,v-cols-1,v,v-1);
      }
    }
    const count=triangles.length;
    buffer(new Float32Array(vertices));attributes([3,1]);
    buffer(new Uint32Array(triangles),gl.ELEMENT_ARRAY_BUFFER);
    texture(0,bank,false);texture(1,floor,false);texture(2,margin,false);texture(3,rock,false);
    const field=new Uint8Array(256*256*2);
    let seed=49222;
    for(let i=0;i<field.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;field[i]=seed>>>24}
    texture(4,null,true,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,field);
    gl.generateMipmap(gl.TEXTURE_2D);
    texture(5,null,false,false);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,1600,1,0,gl.RED,gl.FLOAT,Float32Array.from({length:1600},(_,i)=>shore(i)));
    texture(6,null,false,false);
    const names=["bank","ground","margin","stone","noiseMap","coast","image"];
    for(const {p,u} of [pool,boulder,drops]){
      gl.useProgram(p);
      names.forEach((name,unit)=>{if(u[name])gl.uniform1i(u[name],unit)});
    }
    const waves=new Float32Array(24);
    let w=0,h=0;
    return {draw(width,height,view,state,still){
      if(w!==width||h!==height){
        surface.width=w=width;surface.height=h=height;
        gl.viewport(0,0,w,h);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      function use({p,u},geometry){
        gl.useProgram(p);gl.bindVertexArray(geometry);
        gl.uniform4f(u.viewport,w,h,view.scale,0);gl.uniform2f(u.origin,view.x,view.y);
        if(u.t)gl.uniform1f(u.t,still?0:state.t);
        if(u.focus)gl.uniform1f(u.focus,still?0:state.camera);
        if(u.pressure)gl.uniform1f(u.pressure,state.pressure);
        return u;
      }
      gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
      use(boulder,mesh);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
      const u=use(pool,empty);
      waves.fill(0);
      for(let j=0;j<Math.min(6,state.ripples.length);j++){
        const r=state.ripples[j];
        waves[4*j]=r.x;waves[4*j+1]=r.y;waves[4*j+2]=r.age;
        waves[4*j+3]=Math.sqrt(r.volume/.04)*Math.exp(-r.age*1.03)*(still?.21:1);
      }
      gl.uniform4fv(u.waves,waves);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.DEPTH_TEST);
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
      const g=use(drops,empty);
      const bead=(x,y,r,stretch,neck)=>{
        if(r<.1)return;
        gl.uniform4f(g.bounds,x,y,r/Math.sqrt(stretch),r*stretch);
        gl.uniform1f(g.neck,neck);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      };
      for(let i=0;i<3;i++){
        const o=outlets[i],fraction=state.fracture[i]/state.threshold[i];
        const radius=11.25*Math.cbrt(state.fracture[i]/.04);
        const neck=Math.pow(fraction,7),stretch=.818+.146*fraction+.28*neck;
        bead(o.x,o.y+1.18*radius*stretch,radius,stretch,neck);
      }
      for(const d of state.drops){
        const stretch=1+.253*Math.exp(-d.age*3.4)*Math.cos(d.age*28);
        bead(d.x,d.y,11.25*Math.cbrt(d.volume/.04),stretch,-1);
      }
      return surface;
    }};
  },{alpha:true});
}
