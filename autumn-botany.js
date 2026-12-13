// The same blade, branch tip and ground surface drive contact and rendering.
// Lengths in metres. The two flexural modes vanish at the petiole.
const FarewellNature = (() => {
  "use strict";
  const {sin, cos, abs, PI, exp, pow, min, max, sqrt} = Math;
  const smooth = v => (v=max(0,min(1,v)),v*v*(3-2*v));
  function soil(x,z) {
    const d=x*x+z*z;
    const rise=smooth((d-1)/90);
    return .024*sin(x*2.7+z*.8)*cos(3*z-.8*x)+.013*sin(5.3*x-4.1*z)
      +.005*sin(z*11+x*13)*cos(z*9-x*8)
      +rise*(.42+.41*sin(.43*x+.25*z)+.27*cos(.67*z-.41*x)+.18*sin(z*1.6+x*.86));
  }
  function blade(u,v) {
    const s=max(0,(v-.107)/.893), side=u<0?-1:1, e=abs(u), a=sin(PI*s);
    const curve=.0085*sin(v*4.25)*v-.0028*sin(v*11);
    const stem=.0027*(1-.46*v);
    // Asymmetric beech blade. Each tooth ends at a lateral vein.
    const rib=8.35*s+.15*sin(s*11+side)+.25*side;
    const tooth=rib-Math.floor(rib);
    const notch=max(0,1-abs(s-.643)*45)+.31*max(0,1-abs(s-.254)*34);
    const width=s===0?stem:max(.00014,stem*(1-s)+.111*pow(a,.67)*(1.08-.33*s)
      *(1+.044*sin(s*19+side*2)+.016*sin(s*37+side))*(1+.057*(tooth**3-.28)*e**3)
      *(1-(side>0?.23*notch:.10*max(0,1-abs(s-.325)*90))*e**5));
    const x=curve+u*width;
    const y=.37*(.5-v)-.007*e*e*a*(.55*side+sin(7*s+u));
    const fold=.0042*sin((rib-1.42*e*(.32+.68*a))*2*PI)*e**1.25;
    const z=.012*sin(4.95*v)*v+.004*sin(9*v)*a+.0044*exp(-e*40)*a
      +a*(fold-.015*e+.013*u*s+e**5*(.010*sin(18*s+u)+.009*side*cos(10*s)));
    // z displacements per unit bending and torsional load, then local half-thickness.
    return [x,y,z, .039*v*v*(.75+.25*e),.037*u*v*a,
      s===0?stem*sqrt(max(0,1-u*u)):.00041+.00175*exp(-39*e)*(1-s)];
  }
  const supportPoints=[];
  for(let i=0;i<=36;i++)for(const u of [-1,-.72,-.36,0,.36,.72,1])supportPoints.push(blade(u,i/36));
  // Matrix columns, used by the CPU contacts and by the vertex shader.
  function axes(a) {
    if (Array.isArray(a[0])) return a;
    const x=cos(a[0]),y=cos(a[1]),z=cos(a[2]),sx=sin(a[0]),sy=sin(a[1]),sz=sin(a[2]);
    return [[z*y,sz*y,-sy],[z*sy*sx-sz*x,sz*sy*sx+z*x,y*sx],[z*sy*x+sz*sx,sz*sy*x-z*sx,y*x]];
  }
  function contact(p,a,bend,twist) {
    const [i,j,k]=axes(a);
    let floor=-1;
    for(const point of supportPoints){
      const x=point[0],y=point[1],z=point[2]+point[3]*bend+point[4]*twist;
      const X=p[0]+x*i[0]+y*j[0]+z*k[0],Z=p[2]+x*i[2]+y*j[2]+z*k[2];
      floor=max(floor,soil(X,Z)-x*i[1]-y*j[1]-z*k[1]+point[5]);
    }
    return floor+.003;
  }
  return {soil,blade,axes,contact};
})();
