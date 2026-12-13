// Becoming Clear • a cloud deck in perspective, a wind sea and a shared sky.
// The two channels of the lattice hold successive z slices for trilinear noise.
(() => {
  "use strict";
  const vertex=`out vec2 vUV;
  void main(){
    vUV=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
    gl_Position=vec4(vUV*2.-1.,0.,1.);
  }`;
  const common=`in vec2 vUV;
  out vec4 color;
  uniform sampler2D uNoise;
  uniform float t,clearing,rain,aspect,horizon,quality;
  uniform vec2 touch;
  float noise3(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy+.5;
    vec2 n=textureLod(uNoise,uv/256.,0.).rg;
    return mix(n.r,n.g,f.z);
  }
  float fb(vec3 p){
    float n=.532*noise3(p);p=p.yzx*2.03+vec3(19.1,7.3,13.);
    n+=.264*noise3(p);p=p.zxy*2.01+vec3(3.,11.,17.);
    n+=.135*noise3(p);return n+.069*noise3(p*2.1+15.);
  }
  float sat(float a){return clamp(a,0.,1.);}
  float sq(float a){return a*a;}
  float span(){return mix(1.06,1.94,smoothstep(.4,1.92,aspect));}
  vec3 tone(vec3 light){return sqrt(max(vec3(0.),light*1.14/(1.+light*.69)));}
  `;
  const skyShader=common+`
  // Altitude, storm fetch and shear define a continuous low ceiling. Holes
  // open at different rates as the column loses its moisture.
  vec3 wind(vec3 p){
    float h=smoothstep(.54,2.1,p.y);
    return p+vec3(t*(.021+.023*h),-.062*sin(.16*t+p.x),-.017*t*h);
  }
  float deck(vec3 p,vec3 q,float field){
    float fetch=noise3(vec3(q.x*.62,q.z*.38,9.));
    float shelf=.81+.16*(fetch-.5)+.39*(noise3(q*.81+9.)-.5);
    float base=smoothstep(shelf-.235,shelf+.235,p.y+.51*(field-.5));
    float tower=smoothstep(.43,.75,field)*(.22+.35*fetch);
    float top=1.-smoothstep(1.57+tower,2.29+tower,p.y);
    float reach=1.-smoothstep(4.05,7.23,p.z+.41*abs(p.x));
    float window=exp(-sq((p.x-.465*p.z)*.74)-sq((p.z-3.45)*.38));
    float erosion=.116*window+clearing*(.34+.25*window+.32*noise3(q*.63+7.));
    return sat((field-.27-erosion+.055*rain)*4.1)*base*top*reach;
  }
  float density(vec3 p){
    vec3 q=wind(p);
    vec3 warp=vec3(noise3(q*1.12+9.),noise3(q*1.63+18.),noise3(q*1.24+4.))-.5;
    q+=.29*warp;
    float f=fb(q*1.56+vec3(12.,4.,8.));
    f+=.21*(noise3(q*16.)-.5)+.095*(noise3(q*36.)-.5);
    return deck(p,q,f);
  }
  float optical(vec3 p){
    vec3 q=wind(p);
    float f=.68*noise3(q*1.56+vec3(12.,4.,8.))+.32*noise3(q*4.29);
    return deck(p,q,f);
  }
  void main(){
    vec2 uv=vUV;
    vec3 ray=vec3((uv.x-.5)*span(),max(.025,uv.y*.675),1.);
    vec3 sun=normalize(vec3(.269*span(),.209,1.));
    float mu=dot(normalize(ray),sun);
    float forward=.082/pow(max(.061,1.51-1.44*mu),1.38);
    vec3 warm=vec3(1.,.823,.577);
    vec3 farAir=mix(vec3(.27,.355,.435),vec3(.69,.722,.691),clearing);
    vec3 blue=mix(vec3(.058,.093,.162),vec3(.085,.253,.441),clearing);
    vec3 air=mix(farAir,blue,pow(uv.y,.63));
    float wisps=fb(vec3(ray.x*5.+t*.037,ray.y*9.,7.+ray.x*2.));
    air+=smoothstep(.48,.78,wisps)*(.094+.18*clearing);
    air+=warm*forward*(.20+.22*clearing);
    float start=max(.85,.36/ray.y),end=min(7.21,2.53/ray.y);
    float stride=max(.047,(end-start)/mix(13.,35.,quality));
    float z=start+.42*stride;
    vec3 lit=vec3(0.);float throughput=1.;
    for(int k=0;k<48;k++){
      if(z>end||throughput<.009)break;
      vec3 p=ray*z;
      float d=density(p);
      float ds=stride*mix(1.51,.79,smoothstep(.012,.29,d));
      if(d>.004){
        float depth=optical(p+sun*.16)*1.12+optical(p+sun*.46)*1.79;
        if(quality>.45)depth+=optical(p+sun*.96)*2.12;
        float direct=exp(-depth*1.42);
        float scatter=.27*exp(-depth*.36)+.11*exp(-depth*.121);
        float high=smoothstep(.47,1.74,p.y);
        vec3 ambient=mix(vec3(.005,.014,.032),vec3(.166,.211,.292),high);
        float silver=(1.-d)*direct*forward;
        vec3 illum=ambient+mix(vec3(.54,.716,.965),warm,.36+clearing*.54)
          *((direct*.64+scatter)*(.237+.84*high+.33*clearing)+silver*.42);
        float extinction=1.-exp(-d*ds*length(ray)*4.66);
        lit+=throughput*extinction*illum;
        throughput*=1.-extinction;
      }
      z+=ds;
    }
    vec3 c=lit+throughput*air;
    // Rain shafts descend from the cloud base and drift with lower-level wind.
    float x=uv.x+.041*uv.y;
    float field=fb(vec3(x*13.+t*.052,uv.y*1.77,8.2));
    float streak=noise3(vec3(x*131.+t*.21,uv.y*2.4+t*.61,9.));
    float shaft=rain*exp(-sq((x-touch.x)*2.7))*(1.-smoothstep(.09,.49+.20*field,uv.y));
    float veil=shaft*smoothstep(.09,.70,.79*field+.21*streak);
    c=mix(c,mix(vec3(.019,.051,.098),vec3(.25,.343,.412),field),veil*.95);
    float gap=exp(-sq((uv.x-.77)*5.)-sq((uv.y-.18)*4.));
    c+=warm*gap*(.08+.54*clearing)*(.16+.84*throughput);
    c=mix(c,farAir,.42*exp(-uv.y*17.));
    color=vec4(tone(c),1.);
  }`;
  const sceneShader=common+`
  uniform sampler2D sky,prior,impulses;
  uniform float blend,rough;
  float ridge(float x,float seed){
    return fb(vec3(x*5.1,seed,4.))*.70+noise3(vec3(x*21.,seed,9.))*.21+noise3(vec3(x*75.,seed,2.))*.05;
  }
  vec3 air(vec2 p,float blur){
    p=clamp(p,vec2(.001),vec2(.999));
    return mix(textureLod(prior,p,blur).rgb,textureLod(sky,p,blur).rgb,blend);
  }
  void main(){
    vec2 uv=vec2(vUV.x,1.-vUV.y);
    float h=horizon;
    vec3 c;
    if(uv.y<h){
      c=air(vec2(uv.x,1.-uv.y/h),0.);
      if(uv.y>h-.133)for(int i=0;i<3;i++){
        float k=float(i),dist=abs(uv.x-.52);
        float edge=pow(sat(dist*2.),1.81);
        float peak=h-.001-edge*(.134-k*.028)*ridge(uv.x+k*.37,7.+k*3.);
        vec3 hills=mix(vec3(.33,.42,.465),vec3(.118,.214,.251),k*.5);
        hills=mix(hills,air(vec2(uv.x,.02),1.),.66-.13*k-.21*clearing);
        c=mix(c,hills,smoothstep(peak-.002,peak+.002,uv.y)*(.43+k*.178));
      }
    }else{
      float p=(uv.y-h)/(1.-h),z=1./(.032+.74*p);
      vec2 world=vec2((uv.x-.5)*z*span(),z)*vec2(2.72,2.4);
      float gust=noise3(vec3(world*.74,t*.178));
      vec2 slope=vec2(0.);
      float swell=0.;
      // Group waves, crossing swell and shorter fetch-limited capillaries.
      // Screen-space wavelength cuts off unresolved harmonics at the horizon.
      float footprint=max(length(dFdx(world)),length(dFdy(world)));
      for(int i=0;i<14;i++){
        float k=float(i);
        float angle=i<3?.69+k*1.94:.95+.84*sin(k*2.39);
        vec2 dir=vec2(cos(angle),sin(angle));
        float f=1.27*exp2(k*.643);
        float fade=1.-smoothstep(.72,3.54,f*footprint);
        // Long waves bend across wind patches. Short waves ride their slopes.
        float packet=dot(world,dir.yx*vec2(-1.,1.))*.33+.19*t+k;
        float phase=f*dot(world,dir)+.74*sin(packet)+sqrt(f*(.74+.00002*f*f))*t+5.73*k;
        float a=(.039+.028*rough)*pow(.921,k)*fade;
        slope+=dir*cos(phase+.34*swell)*a*(.79+.21*sin(.51*packet+.71*k));
        swell+=sin(phase)*a;
      }
      vec2 chop=vec2(noise3(vec3(world*51.,.68*t)),noise3(vec3(world*68.+9.,.52*t)))-.5;
      vec2 small=vec2(noise3(vec3(uv*vec2(178.,592.),t*.78)),noise3(vec3(uv*vec2(211.,443.),t*.54)))-.5;
      slope=(.69+.67*gust)*slope+chop*(.06+.066*rough)*smoothstep(.07,.69,p);
      slope+=small*(.066+.062*rough)*smoothstep(.006,.22,p);
      vec3 impact=texture(impulses,vec2(uv.x,p)).rgb;
      slope+=(impact.rg-128./255.)*.38;
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 eye=normalize(vec3(-world.x/2.72,.59,-world.y/2.4));
      vec3 ray=reflect(-eye,n);
      vec2 reflected=vec2(.5+ray.x/(max(.26,ray.z)*span()),abs(ray.y)*1.48);
      float fresnel=.022+.978*pow(1.-sat(dot(eye,n)),5.);
      vec3 light=air(reflected,1.26+rough*2.56+gust*.84);
      vec3 skyFill=air(vec2(uv.x,.41),4.);
      vec3 deep=mix(vec3(.038,.104,.143),vec3(.093,.225,.261),clearing);
      c=mix(deep+skyFill*.124,mix(light,skyFill,.24+rough*.13),fresnel);
      float azimuth=(reflected.x-.77)*span();
      float spec=exp(-sq(azimuth*8.)-sq((reflected.y-.31)*7.));
      float rip=pow(sat(.66+chop.y*.71+.31*impact.b),3.);
      c+=vec3(1.,.844,.605)*spec*(.08+clearing*.92)*(.16+.88*rip);
      c+=(swell*.099+chop.x*.031+small.y*.06)*smoothstep(.01,.63,p)+impact.b*.105;
      c=mix(c,air(vec2(uv.x,.012),1.),exp(-p*22.)*.93);
    }
    float haze=exp(-sq((uv.y-h)/.017));
    c=mix(c,air(vec2(uv.x,.016),1.),haze*(.23+.46*rain));
    color=vec4(clamp(c,0.,1.),1.);
  }`;
  // Accumulate gradients before lighting so intersecting waves reinforce or
  // cancel each other. The same impacts launch the visible secondary drops.
  function waveField(){
    const w=448,h=192,data=new Uint8ClampedArray(w*h*4);
    const neutral=new Uint32Array(data.buffer);
    return ripples=>{
      neutral.fill(0xff008080);
      for(const r of ripples){
        const radius=(1.15+11.2*Math.sqrt(r.t))*(.2+r.z*r.z);
        const ratio=.18+.315*r.z;
        const x=r.x*w,y=r.depth*h;
        const amp=66*(1-r.t/1.48)**2*r.z;
        const sx=radius+1,sy=sx*ratio+1;
        for(let j=Math.max(0,Math.floor(y-sy));j<=Math.min(h-1,y+sy);j++)
          for(let i=Math.max(0,Math.floor(x-sx));i<=Math.min(w-1,x+sx);i++){
            const a=i-x,b=(j-y)/ratio,d=Math.sqrt(a*a+b*b)+.01;
            const front=radius-d;
            if(front<-.95||front>4.9)continue;
            const q=Math.cos(2.42*front)*amp/(1+front*front*.74);
            const k=(j*w+i)*4;
            data[k]+=q*a/d;data[k+1]+=q*b/d;data[k+2]+=Math.max(0,q);
          }
      }
      return data;
    };
  }
  globalThis.createFrame003Cinema=()=>{
    let cost=16,frames=0;
    const renderer=studioGL(({gl,surface,software,program,texture,own,vao})=>{
      const clouds=program(vertex,skyShader),ocean=program(vertex,sceneShader);
      vao();
      let seed=971003;
      const bytes=new Uint8Array(256*256*2);
      for(let i=0;i<65536;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;bytes[i*2]=seed>>>24}
      for(let i=0;i<65536;i++)bytes[2*i+1]=bytes[2*(((i+37)&255)+((i+4352)&65280))];
      texture(0,null,true,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,bytes);
      const skies=[texture(1,null,false),texture(2,null,false)];
      texture(3,null,false,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,448,192,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      const waves=waveField();
      const fbo=own(gl.createFramebuffer(),"deleteFramebuffer");
      let w=0,h=0,sw=0,sh=0,idx=0,last=-Infinity,scale=1;
      function allocate(W,H,horizon){
        const ratio=Math.min(1,(software?536:1920)/W,(software?414:1240)/H)*scale;
        const x=Math.max(2,Math.round(W*ratio)),y=Math.max(2,Math.round(H*ratio));
        if(w===x&&h===y)return;
        surface.width=w=x;surface.height=h=y;
        sw=Math.round(w*(software?.7:.73));sh=Math.round(h*horizon*(software?.73:.79));
        for(let i=0;i<2;i++){
          gl.activeTexture(gl.TEXTURE1+i);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        surface.dataset.passes=sw+"×"+sh+" sky, "+w+"×"+h+" ocean";
        last=-Infinity;
      }
      function use({p,u},s,clear,horizon,aspect,low){
        gl.useProgram(p);
        if(u.uNoise)gl.uniform1i(u.uNoise,0);
        if(u.quality)gl.uniform1f(u.quality,software?.0:scale);
        gl.uniform1f(u.t,s.t*(low?.075:1));
        gl.uniform1f(u.clearing,clear);gl.uniform1f(u.aspect,aspect);
        if(u.rain)gl.uniform1f(u.rain,s.rain);
        if(u.touch)gl.uniform2f(u.touch,s.x,s.y);
        if(u.horizon)gl.uniform1f(u.horizon,horizon);
        return u;
      }
      return {draw(s,W,H,horizon,low,force,ripples){
        if(frames>0&&frames%60===0){
          if(cost>29)scale=Math.max(.78,scale-.08);
          if(cost<19)scale=Math.min(1,scale+.04);
        }
        allocate(W,H,horizon);
        const q=Math.max(0,Math.min(1,(1-s.moisture)/.91)),clear=q*q*(3-2*q);
        const interval=low?.32:software?.23:.092;
        const reset=force||s.t<last||!Number.isFinite(last);
        if(reset||s.t-last>=interval){
          idx=1-idx;
          gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,sw,sh);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,skies[idx],0);
          use(clouds,s,clear,horizon,W/H,low);
          gl.drawArrays(gl.TRIANGLES,0,3);
          if(reset){
            gl.activeTexture(gl.TEXTURE1+1-idx);
            gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,sw,sh);
            gl.generateMipmap(gl.TEXTURE_2D);
          }
          gl.activeTexture(gl.TEXTURE1+idx);gl.generateMipmap(gl.TEXTURE_2D);last=s.t;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
        gl.activeTexture(gl.TEXTURE3);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,448,192,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(waves(ripples).buffer));
        const u=use(ocean,s,clear,horizon,W/H,low);
        gl.uniform1i(u.sky,1+idx);gl.uniform1i(u.prior,2-idx);gl.uniform1i(u.impulses,3);
        gl.uniform1f(u.blend,Math.min(1,(s.t-last)/interval));
        gl.uniform1f(u.rough,s.roughness);
        gl.drawArrays(gl.TRIANGLES,0,3);
        return surface;
      }};
    });
    if(renderer)renderer.observeCost=ms=>{frames++;cost=cost*.92+Math.min(ms,95)*.08};
    return renderer;
  };
})();
