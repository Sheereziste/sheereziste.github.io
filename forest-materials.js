// Original maps in growth coordinates. Generated once per context, sampled
// through the complete mip chain. No downloaded bark or leaf photographs.
function autumnMaps(lean) {
  "use strict";
  let state=801091;
  function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const {sin,cos,abs,min,max,sqrt,floor,exp,PI}=Math;
  const sat=x=>min(1,max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
  const size=lean?384:768,N=size*size;
  // Periodic value noise is generated with smooth interpolation at each
  // lattice scale. Growth distortion and rationally unrelated UV densities
  // break up repetition when bark is seen along an entire limb.
  function layer(nx,ny){
    const values=Float32Array.from({length:nx*ny},()=>rand()*2-1);
    const out=new Float32Array(N);
    for(let i=0;i<size;i++){
      const v=i*ny/size,y=floor(v),ty=smooth(v-y),a=y*nx,b=(y+1)%ny*nx;
      for(let j=0;j<size;j++){
        const u=j*nx/size,x=floor(u),k=(x+1)%nx,tx=smooth(u-x);
        out[i*size+j]=(values[a+x]*(1-tx)+values[a+k]*tx)*(1-ty)+(values[b+x]*(1-tx)+values[b+k]*tx)*ty;
      }
    }
    return out;
  }
  const shade=layer(7,8),wet=layer(23,22),coarse=layer(57,46),fine=layer(161,187),grit=layer(362,339);
  const canopy=new Uint8ClampedArray(N*4);
  for(let i=0;i<N;i++){
    canopy[i*4]=(shade[i]*.73+wet[i]*.42+.18*coarse[i]+.13*fine[i]+.057*grit[i]+1)*127;
    canopy[i*4+1]=(coarse[i]*.59+.42*fine[i]+.23*grit[i]+1)*127;
    canopy[i*4+2]=(wet[i]*.73+.46*coarse[i]+.27*fine[i]+1)*127;
    canopy[i*4+3]=255;
  }
  function bark(){
    const primary=layer(23,5),ridges=layer(61,14),striations=layer(147,39),cracks=layer(41,63);
    const heights=new Float32Array(N),out=new Uint8ClampedArray(N*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x;
      const drift=shade[i]*.017+.007*wet[i]+.0035*coarse[i]+.0017*fine[i];
      const q=y*size+(x+size+Math.round(size*drift))%size;
      const f=abs(primary[q]+ridges[q]*.26+striations[q]*.103+.042*grit[i]);
      const narrow=abs(ridges[q]+striations[q]*.29+fine[i]*.11);
      const fracture=abs(cracks[q]+.28*striations[q]+.14*grit[i]);
      const flake=smooth((.145-fracture)*9)*smooth((coarse[i]+.35)*1.3);
      const h=.39*smooth(f*3.1)+.26*smooth(narrow*3.72)+.089*striations[q]+.074*grit[i]
        -.16*flake-.14*exp(-f*34)+.093*fine[i]+.088*coarse[i]+.036*rand();
      heights[i]=h;
      const colony=smooth((wet[i]*.6+coarse[i]*.4+fine[i]*.29+grit[i]*.21-.34)*6.7);
      out[i*4+2]=255*(.086+h*.82+shade[i]*.158+wet[i]*.085+.08*flake);
      out[i*4+3]=255*colony*(.67+.29*fine[i]+.19*rand());
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x;
      out[4*i]=128+172*(heights[y*size+(x+size-1)%size]-heights[y*size+(x+1)%size]);
      out[4*i+1]=128+143*(heights[(i+N-size)%N]-heights[(i+size)%N]);
    }
    return out;
  }
  // Veins branch outwards from the midrib. Smaller areoles share edges in a
  // warped cellular field. Thickness and pigment are independent of lighting.
  function blade(){
    const out=new Uint8ClampedArray(N*4);
    const blemishes=[[-.67,.52,.064,.012],[-.715,.545,.021,.005],[.94,.584,.12,.021],[.63,.812,.052,.009]];
    const cells=Array.from({length:128*128},()=>[.13+.74*rand(),.13+.74*rand()]);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,v=y/size,u=x/size*2-1,e=abs(u),side=u<0?-1:1;
      const s=max(0,(v-.107)/.893),a=sin(PI*s);
      const rib=8.35*s+.15*sin(s*11+side)+.25*side-1.42*e*(.32+.68*a);
      const along=rib+.19*e*(1-e)+.036*coarse[i]+.011*fine[i];
      const sep=abs(along-Math.round(along));
      const first=1-smooth(e*29/(1.32-s*.76));
      const second=(1-smooth(sep*18/(1.52-.87*e)))*smooth(s*13);
      const r=along*5.7+side*e*1.7+.13*coarse[i];
      const third=(1-smooth(abs(r-Math.round(r))*8))*(.8+.2*wet[i]);
      const X=e*(12+13*a)+.46*coarse[i]+.55*wet[i],Y=r*1.86+1.5*e;
      let d1=4,d2=4;
      for(let j=floor(Y)-1;j<=floor(Y)+1;j++)for(let k=floor(X)-1;k<=floor(X)+1;k++){
        const p=cells[((j+128)%128)*128+(k+128)%128],dx=p[0]+k-X,dy=p[1]+j-Y;
        const d=dx*dx+dy*dy;
        if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d;
      }
      const mesh=1-smooth((sqrt(d2)-sqrt(d1))*7);
      const degradation=smooth((e*.50+.18*shade[i]+.31*wet[i]+.13*coarse[i]+.07*fine[i]+.035*grit[i]-.49)*10);
      const patch=.41+.17*cos(PI*s)+.14*(1-e)*second-.10*degradation+.152*shade[i]+.082*wet[i]+.063*coarse[i]+.057*fine[i]+.034*grit[i]+.036*rand();
      const vein=max(first,.93*second,.35*third,.25*mesh);
      const dry=.33*degradation+.22*smooth((e-.93)*14)+.49*smooth((coarse[i]+fine[i]*.6+grit[i]*.39-1.28)*9);
      let hole=0;
      for(const [U,V,A,B] of blemishes){
        if(abs(v-V)>B*1.5)continue;
        const d=((u-U)/A)**2+((v-V)/B)**2+.21*grit[i]+.19*fine[i];
        hole=max(hole,1-smooth((d-.77)*2.1));
      }
      out[i*4]=255*sat(patch);
      out[i*4+1]=255*vein;
      out[i*4+2]=255*sat(dry+.46*hole);
      out[i*4+3]=255*(1-hole);
    }
    return out;
  }
  function earth(){
    const c=document.createElement("canvas");c.width=c.height=size;
    const g=c.getContext("2d"),im=g.createImageData(size,size);
    for(let i=0;i<N;i++){
      const f=.66+.24*shade[i]+.19*wet[i]+.18*coarse[i]+.23*fine[i]+.32*grit[i]+.36*(rand()-.5);
      const moss=smooth((wet[i]+fine[i]*.41+shade[i]*.5-.56)*3);
      im.data.set([106*f-moss*9,79*f+moss*9,53*f,255],i*4);
    }
    g.putImageData(im,0,0);
    // Needles, crumbling shells and splinters under the fresher surface litter.
    for(let i=0;i<N*.036;i++){
      const x=rand()*size,y=rand()*size,a=rand()*6.28,r=.45+8*rand()**3,w=.25+rand()**3*1.6;
      if(x<r||x+r>size||y<r||y+r>size)continue;
      g.save();g.translate(x,y);g.rotate(a);
      g.fillStyle="rgba(13,9,6,.42)";g.fillRect(-r*.76,-w*.16,1.58*r,w*1.38);
      g.fillStyle=["#765429","#553421","#947245","#413228","#925329","#725237","#ac8055"][i%7];
      g.globalAlpha=rand()*.65+.16;
      g.beginPath();g.moveTo(-r*.86,0);g.lineTo(-r*.52,-w*.84);g.lineTo(r,-.2*w);
      g.lineTo(r*.7,w*.48);g.lineTo(-r*.64,w*.29);g.fill();g.restore();
    }
    return c;
  }
  return {size,canopy,bark:bark(),blade:blade(),earth:earth()};
}
