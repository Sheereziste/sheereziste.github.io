// The Last Farewell • woody growth and forest floor
// Sections are parallel transported along splines. A collar replaces part of
// the parent surface, sharing its boundary vertices with the growing limb.
function growWoodland(lean=false) {

  const {sin,cos,min,max,abs,PI,floor,round,sqrt,hypot}=Math, TAU=2*PI;
  const {soil}=FarewellNature;
  let seed=54787;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+(b-a)*random(),clamp=(x,a,b)=>min(b,max(a,x));
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const mix=(a,b,t)=>mad(a,sub(b,a),t);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const length=v=>sqrt(dot(v,v)),unit=a=>mul(a,1/(length(a)||1));
  const plane=(v,n)=>unit(mad(v,n,-dot(v,n)));
  const vertices=[],indices=[],seams=[],leaves=[],groups=[];
  const stride=12;
  let barkTint=.4,main=true;
  const section=(p,n,u,v,type,tint,shade=1)=>{
    const start=vertices.length/stride;
    vertices.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,type,tint,shade,main?1:0);
    return start;
  };
  const at=i=>vertices.slice(i*stride,i*stride+3);
  const patch=(a,b,c,d)=>indices.push(a,b,d,b,c,d);
  const join=(p,q,n)=>{for(let j=0;j<n;j++)patch(p[j],p[j+1],q[j+1],q[j])};
  function interpolate(nodes,k) {
    const i=floor(k),s=k-i;
    const a=nodes[max(0,i-1)],b=nodes[i],c=nodes[min(i+1,nodes.length-1)],d=nodes[min(i+2,nodes.length-1)];
    return b.map((v,j)=>v+.5*s*(c[j]-a[j]+s*(2*a[j]-5*v+4*c[j]-d[j]+s*(3*(v-c[j])+d[j]-a[j]))));
  }
  // An n-sided section has a duplicated UV endpoint, welded for shading.
  function limb(nodes,n,steps,buds=[],collar=null,broken=false) {
    const count=steps*(nodes.length-1),centres=[],rings=[],frames=[];
    const seed=range(0,20),tint=barkTint+range(-.055,.055);
    const around=max(1,round(nodes[0][3]*15));
    let up,axial=seed;
    for(let i=0;i<=count;i++)centres.push(interpolate(nodes,i/steps));
    for(let i=0;i<=count;i++){
      const c=centres[i],r=max(.00065,c[3]);
      const dir=unit(sub(centres[min(count,i+1)],centres[max(0,i-1)]));
      if(!up)up=collar?sub(at(collar.rim[0]),collar.centre):abs(dir[0])<.9?[1,0,0]:[0,0,1];
      up=plane(up,dir);
      const side=cross(dir,up);
      if(i)axial+=length(sub(c,centres[i-1]));
      if(buds.length)frames.push([dir,up,side]);
      const row=[];
      for(let j=0;j<n;j++){
        const a=TAU*j/n;
        const w=a+.11*sin(axial*1.7+seed),root=main?max(0,1-abs(c[1])/.72):0;
        const fold=cos(w*5+axial)*.038+.037*sin(w*3+seed)+.066*cos(w*2-axial*.54)
          +.045*cos(9*w+sin(2.4*axial+seed))*sin(3*axial-w)+.019*sin(21*w+axial*5);
        const ridge=.13*root*(1+sin(a*7));
        const radius=r*(1+fold+ridge);
        const radial=add(mul(up,cos(a)),mul(side,sin(a)));
        let p=mad(c,radial,radius);
        if(broken&&i===count)p=mad(p,dir,r*range(-.18,.25));
        row.push(section(p,[0,0,0],j/n*around+seed+.048*sin(axial*2.7),axial*2.24,0,tint,
          (.82+.18*min(1,i/2))*(1-fold*.43)));
      }
      row.push(section(at(row[0]),[0,0,0],around+seed+.048*sin(axial*2.7),axial*2.24,0,tint,vertices[row[0]*stride+10]));
      seams.push([row[0],row[n]]);rings.push(row);
    }
    const holes=new Set(),children=[];
    for(const bud of buds){
      const k=round(bud.at*steps),c=centres[k], [dir,a,b]=frames[k];
      const tangent=unit(sub(bud.path[0],c));
      const angle=Math.atan2(dot(tangent,b),dot(tangent,a));
      const j=round(angle*n/TAU),r=bud.path[0][3];
      const dx=clamp(round(n*Math.asin(min(.94,r*1.32/c[3]))/TAU),1,floor(n*.223));
      let low=k-1,high=k+1;
      while(low>1&&length(sub(centres[low],c))<r*1.07)low--;
      while(high<count-1&&length(sub(centres[high],c))<r*1.43)high++;
      const rim=[],id=(y,x)=>rings[y][(x+n)%n];
      for(let y=low;y<high;y++)for(let x=j-dx;x<j+dx;x++)holes.add(y*n+(x+n)%n);
      for(let x=j-dx;x<j+dx;x++)rim.push(id(low,x));
      for(let y=low;y<high;y++)rim.push(id(y,j+dx));
      for(let x=j+dx;x>j-dx;x--)rim.push(id(high,x));
      for(let y=high;y>low;y--)rim.push(id(y,j-dx));
      // Centre the collar on the actual (noncircular) opening.
      const centre=mul(rim.reduce((sum,index)=>add(sum,at(index)),[0,0,0]),1/rim.length);
      children.push({bud,rim,centre,normal:unit(mad(tangent,dir,-dot(tangent,dir)))});
    }
    for(let i=0;i<count;i++)for(let j=0;j<n;j++){
      if(!holes.has(i*n+j))patch(rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]);
    }
    if(collar){
      const {centre,rim,normal}=collar,outer=rings[0],r=nodes[0][3];
      const distance=length(sub(centre,nodes[0]));
      // Copy the seam UVs into the local bark chart. Both boundaries share
      // normals, including the ridge on the compression side of the junction.
      let prior=[];
      for(let t=0;t<=5;t++){
        const row=[],k=t/5;
        for(let j=0;j<=n;j++){
          const idx=rim[j%n],p=at(idx),q=at(outer[j]),pin=sub(p,centre);
          const extension=add(mul(pin,.47),mul(normal,-distance*.43));
          const u=vertices[outer[j]*stride+6],v=vertices[outer[j]*stride+7];
          const root=mad(p,extension,-k*(1-k)**2);
          const pos=mix(root,q,k*k*(3-2*k));
          const swell=.086*sin(k*PI)**2+.09*Math.exp(-((k-.35)**2)/.012);
          const vertex=section(mad(pos,unit(pin),swell*r),[0,0,0],u,v-(1-k)*distance*2.24,0,tint,.72+.26*k);
          if(t===0)seams.push([idx,vertex]);
          if(t===5)seams.push([vertex,outer[j]]);
          row.push(vertex);
        }
        seams.push([row[0],row[n]]);
        if(t)join(prior,row,n);
        prior=row;
      }
    }
    if(broken||nodes.at(-1)[3]>.007){
      const cap=rings[count],c=centres[count],dir=unit(sub(c,centres[count-1]));
      const centre=section(mad(c,dir,-.39*c[3]),dir,.5,.5,1,tint,.5);
      const lip=[];
      for(let j=0;j<n;j++){
        const a=j/n*TAU;
        lip.push(section(mix(at(cap[j]),c,.18),dir,.5+.49*cos(a),.5+.49*sin(a),1,tint));
      }
      for(let j=0;j<n;j++){
        const k=(j+1)%n;patch(cap[j],cap[j+1],lip[k],lip[j]);indices.push(centre,lip[j],lip[k]);
      }
    }
    for(const child of children)limb(child.bud.path,child.rim.length,child.bud.steps||6,child.bud.buds,child,child.bud.broken);
  }
  // All leaves rotate about a real bud. Axis and span are perpendicular,
  // so an inclined leaf changes projected area as the camera passes.
  function leaf(p,axis,side,size,width,tint,state=0) {
    const d=unit(axis),b=plane(side,d);
    leaves.push(p[0],p[1],p[2],size,...d,width,...b,tint,main?1:0,range(.07,.32),random()*TAU,state);
  }
  function shoot(a,d,r,depth,scale,tint,bare=false) {
    const end=add(a,d),bend=mad(mix(a,end,.49),[range(-.16,.16),-.12,range(-.14,.14)],length(d));
    const nodes=[[...a,r],[...bend,.72*r],[...end,.31*r]];
    limb(nodes,main?6:4,main?3:1);
    if(depth>0){
      const theta=Math.atan2(d[2],d[0])+range(-.45,.45);
      for(let j=0;j<2;j++){
        const angle=theta+(j?-1:1)*range(.44,1.14);
        const dir=unit([cos(angle),range(-.46,1.1)+d[1],sin(angle)]);
        const start=j?end:interpolate(nodes,main?1.32:1).slice(0,3);
        shoot(start,mul(dir,length(d)*range(.46,.79)),r*(j?.53:.43),depth-1,scale,tint,bare||random()<.11);
      }
    }
    if(!bare&&depth<=1) {
      const n=(depth?3:6)-(lean?1:0);
      for(let j=0;j<n;j++){
        const start=interpolate(nodes,.46+j*1.52/(n-1)).slice(0,3),theta=j*2.39+range(-.41,.4);
        const v=add([cos(theta),range(-1.32,.42),sin(theta)],mul(unit(d),.72));
        leaf(start,v,[sin(theta),range(-.6,.6),-cos(theta)],scale*range(.52,1.17),range(.18,.37),tint+range(-.2,.22));
      }
    }
  }
  const wood=[[-1.95,-.22,-.92,.427],[-1.96,.14,-.94,.37],[-1.94,.46,-.91,.307],
    [-1.96,1.22,-.92,.251],[-2.05,2.38,-.94,.23],[-1.99,3.54,-1.03,.22],
    [-1.92,4.27,-.99,.214],[-1.89,4.94,-.94,.202],[-1.79,5.51,-.99,.183],
    [-1.78,6.11,-1.02,.16],[-1.64,6.89,-1.2,.132],[-1.5,7.77,-1.24,.105],
    [-1.68,8.52,-1.23,.07],[-1.38,9.37,-1.46,.027]];
  const twig=[[-1.47,5.108,-.725,.115],[-1.236,5.30,-.633,.094],[-.98,5.42,-.49,.077],
    [-.671,5.50,-.37,.056],[-.48,5.486,-.22,.037],[-.218,5.54,-.108,.019],
    [-.107,5.52,-.081,.013],[.003,5.49,-.021,.007],[.08,5.46,0,.0036]];
  const forks=[
    {at:7,path:twig,steps:lean?5:10,buds:[
      {at:1,path:[[-1.16,5.491,-.58,.043],[-1.09,5.69,-.61,.034],[-.882,5.89,-.59,.019],[-.72,6.175,-.51,.01]]},
      {at:2,path:[[-.91,5.36,-.30,.025],[-.844,5.31,-.207,.024],[-.767,5.30,-.196,.021]],broken:true},
      {at:3,path:[[-.60,5.59,-.48,.027],[-.48,5.763,-.526,.018],[-.29,5.89,-.68,.012],[-.205,6.03,-.74,.006]]},
      {at:5,path:[[-.188,5.611,-.124,.011],[-.14,5.69,-.143,.007],[-.089,5.741,-.172,.003]]}]},
    {at:8,path:[[-2.18,5.73,-1.065,.104],[-2.42,5.74,-1.24,.085],[-2.91,6.02,-1.26,.051],[-3.63,6.22,-1.31,.02]]},
    {at:9,path:[[-1.58,6.36,-1.32,.079],[-1.17,6.57,-1.43,.048],[-.78,6.62,-1.52,.022],[-.23,6.89,-1.69,.011]]},
    {at:6,path:[[-2.24,4.50,-.78,.086],[-2.85,4.77,-.615,.059],[-3.31,4.76,-.60,.022],[-3.84,4.95,-.55,.007]]},
    {at:5,broken:true,path:[[-1.946,3.599,-.747,.067],[-1.94,3.62,-.736,.07]]},
    {at:3,broken:true,path:[[-1.69,1.205,-.699,.046],[-1.66,1.201,-.69,.044]]}
  ];
  for(let i=0;i<7;i++){
    const a=TAU*i/7+.22,r=range(.063,.106),len=range(.72,1.53);
    const root=(l,h,k)=>{const x=-1.96+l*cos(a+l*.15),z=-.94+l*sin(a+.24*l);return [x,soil(x,z)+h,z,k]};
    forks.push({at:1,path:[root(.49,.069,r),root(.60,.044,r*.85),root(.64+len*.34,.02,r*.52),root(.69+len*.60,-.046,.012)]});
  }
  limb(wood,lean?36:64,lean?6:12,forks);
  for(const [x,y,z,dx,dy,dz,r] of [
    [-.72,6.17,-.51,.4,.18,.17,.011],[-.88,5.89,-.59,-.27,.14,.12,.009],
    [-.205,6.03,-.74,-.08,.14,-.11,.006],[-.089,5.741,-.172,.124,.23,-.13,.004],
    [-.48,5.763,-.526,-.162,-.067,-.225,.009],[-1.478,5.107,-.72,-.12,-.12,.16,.017],
    [-2.42,5.74,-1.24,.06,-.075,.53,.024],[-2.91,6.02,-1.26,.38,-.13,.20,.019],
    [-3.63,6.22,-1.31,-.45,.4,.42,.019],[-3.31,4.76,-.60,.06,.36,.25,.016],
    [-3.84,4.95,-.55,-.49,.16,.22,.006],[-.23,6.89,-1.69,.48,-.17,.23,.012],
    [-1.17,6.57,-1.43,-.09,.36,.21,.019]]){
    shoot([x,y,z],[dx,dy,dz],r,r>.01?3:2,range(.108,.214),range(.3,.88));
  }
  // Sectors retain compact vertex/index ranges for frustum culling.
  let start=0,base=0;
  function group(x,y,z,r,kind){
    groups.push({centre:[x,y,z],r,kind,start,count:indices.length-start,base,instances:(leaves.length-base)/16});
    base=leaves.length;start=indices.length;
  }
  group(-1.7,4.4,-.9,5.8,"beech");
  main=false;
  // Multi-aged stands. Taller trees shade out the understorey except at
  // openings. The circular distribution covers the entire pan, not a sky card.
  function tree(x,z,h,r,detail){
    const y=soil(x,z),dx=range(-.16,.16)*h,dz=range(-.13,.13)*h;
    barkTint=range(.12,.95);
    const nodes=[];
    const curve=range(-.034,.034)*h;
    for(let i=0;i<8;i++){
      const s=i/7;
      nodes.push([x+s*dx+curve*sin(s*4),y+s*h-r*.25,z+dz*s+curve*sin(s*7)*.41,r*(1.07-.93*s+(i?0:.46))]);
    }
    limb(nodes,detail?(lean?5:8):4,detail&&!lean?2:1);
    const count=(detail?8:4)+(lean?-1:1),offset=random()*TAU;
    const spread=range(.21,.41),tint=range(.04,.94);
    for(let i=0;i<count;i++){
      const t=range(2.2,3.8)+(3.3*i/count),u=min(6.96,t);
      const a=interpolate(nodes,u),theta=i*2.39+offset+range(-.4,.4);
      const l=h*spread*range(.44,1)*(1-.11*i/count),b=range(.27,.96);
      const d=[l*cos(theta),b*l,l*sin(theta)];
      const mid=mad(mad(a,d,.42),[sin(theta),-.4,cos(theta)],.16*l);
      const end=add(a,d),radius=a[3]*range(.26,.59);
      const path=[[...a.slice(0,3),radius],[...mid,radius*.61],[...end,radius*.15]];
      limb(path,detail?5:3,detail?2:1);
      const sprays=detail?3:2;
      for(let j=0;j<sprays;j++){
        const origin=j?interpolate(path,.94+(j-1)*.52).slice(0,3):end;
        const phi=theta+(j===2?-.88:.86)*range(.6,1.24);
        const tip=mad(origin,[cos(phi),range(-.09,.91),sin(phi)],.32*l);
        if(detail)limb([[...origin,radius*.28],[...tip,.001]],3,1);
        if(random()<.18)continue;
        // A whorl of folded, independently moving sprays around each shoot.
        const m=(detail?11:7)-(lean?3:0);
        const span=clamp(.056*h,.13,.95);
        for(let k=0;k<m;k++){
          const dir=phi+2.42*k;
          const p=detail?mix(origin,tip,k/(m-1)):origin;
          leaf(p,[cos(dir),range(-1,.50),sin(dir)],[sin(dir),range(-1,1),-cos(dir)],
            span*range(.55,1.62),range(.23,.48),tint+range(-.15,.17),3);
        }
      }
    }
  }
  for(let i=0;i<7;i++){
    const a=-1.24+i*.48;
    for(let j=0;j<(lean?10:17);j++){
      const theta=a+range(-.26,.26),d=range(4.6,33);
      tree(-sin(theta)*d,-cos(theta)*d,range(7.5,17),range(.095,.37),d<11);
    }
    for(let j=0;j<(lean?4:8);j++){
      const theta=a+range(-.35,.35),d=range(4.9,17);
      tree(-sin(theta)*d,-cos(theta)*d,range(1.6,5.6),range(.021,.071),true);
    }
    group(-sin(a)*17,8,-cos(a)*17,20,"stand");
  }
  // Nearby cover and the low canopy beyond the open patch below the beech.
  for(const [x,z,h] of [[-4,-2.36,5.12],[-3.2,-4.7,3.56],[2.12,-4.3,4.1],[-5,.85,3.1],[.6,-6.8,8.73]]){
    tree(x,z,h,h*.018,true);
  }
  group(-1.5,4,-3,8.4,"edge");

  const N=lean?68:144;
  const coord=i=>{const t=2*i/N-1;return 3.8*t+36*t**5};
  for(let z=0;z<=N;z++)for(let x=0;x<=N;x++){
    const X=coord(x),Z=coord(z),h=soil(X,Z),e=.02;
    const normal=unit([soil(X-e,Z)-soil(X+e,Z),e*2,soil(X,Z-e)-soil(X,Z+e)]);
    const q=section([X,h,Z],normal,X,Z,2,.4);
    if(z&&x)patch(q-N-2,q-1,q,q-N-1);
  }
  group(0,0,0,58,"soil");
  function stone(x,z,size){
    const h=soil(x,z),aspect=range(.45,1.22),rise=range(.33,.86),tint=random();
    const tip=section([x+.096*size,h+rise*size,z],[0,1,0],x,z,3,tint);
    let prior;
    for(let j=0;j<2;j++){
      const row=[];
      for(let i=0;i<6;i++){
        const a=i/6*TAU+.15*j,r=size*range(.78,1.12)*(j?.72:1);
        const p=[x+r*cos(a),h+size*(j?rise*range(.52,.92):-.3),z+r*aspect*sin(a)];
        const n=unit([cos(a),j?.65:.12,sin(a)]);
        row.push(section(p,n,p[0],p[2],3,tint,j?.92:.5));
      }
      if(prior)for(let k=0;k<6;k++){
        const l=(k+1)%6;patch(prior[k],row[k],row[l],prior[l]);indices.push(row[k],tip,row[l]);
      }
      prior=row;
    }
  }
  for(let i=0;i<(lean?240:530);i++){
    const a=random()*TAU,r=random()**1.3*4.8,x=r*sin(a),z=r*cos(a);
    const closest=abs(z)<1.9&&abs(x)<2.4;
    stone(x,z,(.006+.087*random()**3)*(closest?.42:1));
  }
  // Fallen limbs follow the terrain. Their ends sink into the duff.
  for(let i=0;i<(lean?24:60);i++){
    const theta=range(-2.2,2.4),l=range(2.5,10),r=range(.012,.068);
    const dir=range(-PI,PI),nodes=[];
    for(let j=0;j<5;j++){
      const x=l*sin(theta)+.31*j*cos(dir),z=-l*cos(theta)+.31*j*sin(dir)+.05*sin(j*2.6);
      nodes.push([x,soil(x,z)+r*range(-.6,.6),z,r*(1-.18*j)]);
    }
    limb(nodes,5,2,[],null,true);
  }
  for(let i=0;i<(lean?1090:3000);i++){
    const a=random()*TAU,l=random()**.68*6.4,x=l*sin(a),z=l*cos(a);
    const b=random()*TAU,s=range(.046,.18);
    const y=soil(x,z)+.004;
    const ax=s*cos(b),az=s*sin(b),slope=soil(x+ax,z+az)-y;
    leaf([x,y,z],[ax,slope+random()*.017,az],[az,0,-ax],s,range(.14,.37),range(.17,1.22),1);
  }
  for(let i=0;i<(lean?256:609);i++){
    const a=range(-2.4,2.28),l=range(.58,8),x=l*sin(a),z=-l*cos(a);
    const clearing=abs(z)<1.7&&abs(x)<2.4,green=range(.04,.72);
    const tall=range(.064,.41)*(clearing?.22:1);
    for(let k=0;k<(lean?6:11);k++){
      const b=random()*TAU,x1=x+range(-.06,.06),z1=z+range(-.06,.06);
      leaf([x1,soil(x1,z1)-.006,z1],[cos(b),range(.32,2.56),sin(b)],[sin(b),.1,-cos(b)],tall*range(.35,1.34),range(.013,.079),green,2);
    }
  }
  group(0,0,0,12,"litter");

  // Smooth the actual displaced faces. Reconcile normals across UV seams.
  const sums=new Float32Array(vertices.length);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*stride,b=indices[i+1]*stride,c=indices[i+2]*stride;
    if(vertices[a+8]!==0)continue;
    const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2];
    const u=vertices[c]-vertices[a],v=vertices[c+1]-vertices[a+1],w=vertices[c+2]-vertices[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    for(let k=i;k<i+3;k++){
      const j=indices[k]*stride;
      sums[j+3]+=nx;sums[j+4]+=ny;sums[j+5]+=nz;
    }
  }
  for(const [a,b] of seams)for(let k=3;k<=5;k++){
    const x=a*stride+k,y=b*stride+k;
    sums[x]=sums[y]=sums[x]+sums[y];
  }
  for(let i=0;i<vertices.length;i+=stride)if(vertices[i+8]===0){
    const x=sums[i+3],y=sums[i+4],z=sums[i+5],k=1/(hypot(x,y,z)||1);
    vertices[i+3]=x*k;vertices[i+4]=y*k;vertices[i+5]=z*k;
  }
  return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices),leaves:new Float32Array(leaves),groups};
}
