// A small collection of eroded solids, lit in a common frame. The two
// freshwater studios scatter them in world space with different seeds.
function mineralBed(seed, count=40, size=104) {
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const grid=Float32Array.from({length:65536},random);
  const clamp=x=>Math.max(0,Math.min(1,x)), lerp=(a,b,t)=>a+(b-a)*t;
  function noise(x,y){
    let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
    let p=(j&255)*256,q=((j+1)&255)*256,a=i&255,b=(i+1)&255;
    return lerp(lerp(grid[p+a],grid[p+b],u),lerp(grid[q+a],grid[q+b],u),v);
  }
  const fb=(x,y)=>.58*noise(x,y)+.26*noise(2.26*x-y*.77,2.1*y+x*.71)+.16*noise(x*5.7,y*5.3);
  function tile(w,h) {
    const c=document.createElement("canvas");c.width=w;c.height=h;return c;
  }
  const palette=[[70,65,57],[123,112,92],[76,77,69],[93,103,91],[119,101,83],[68,76,71],[91,82,75],[151,145,129],[97,93,76]];
  const h=new Float32Array(size*size);
  const stones=Array.from({length:count},(_,s)=>{
    const c=tile(size,size),ctx=c.getContext("2d"),im=ctx.createImageData(size,size);
    const color=palette[Math.floor(random()*palette.length)], tilt=(random()-.5)*.8;
    const k=2+random()*1.9,warp=.36+random()*.42,angle=random()*6.28,ar=.64+random()*.31;
    const ca=Math.cos(angle),sa=Math.sin(angle),seam=random(),shear=random()*.48-.24;
    for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){
      const u=(x/size-.5)*2.65,v=(y/size-.5)*2.65;
      const X=u*ca+v*sa,Y=(-u*sa+v*ca)/ar+shear*X;
      const mass=1-Math.abs(X)**k-Math.abs(Y)**k+(fb(X*1.72+s*8,Y*1.89)-.5)*warp+tilt*X*Y;
      h[i]=mass<0?0:Math.pow(mass,.57)+.26*(fb(3*X,4*Y+s*13)-.5)
        +.091*(fb(13*X+66,14*Y)-.5)+.028*(random()-.5);
    }
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
      const i=y*size+x,H=h[i];if(H<=0)continue;
      const u=x/size,v=y/size,dx=(h[i+1]-h[i-1])*size*.115,dy=(h[i+size]-h[i-size])*size*.115;
      const inv=1/Math.sqrt(1+dx*dx+dy*dy);
      const key=clamp((.36*dx+.64*dy+.67)*inv),dust=fb(u*12+s,v*13);
      const vein=Math.abs(u*ca+v*sa-seam+.17*(fb(u*6,v*7+s)-.5));
      const mica=(vein<.009+.021*dust&&s%3===0?37:0)+random()**18*23;
      const ao=.41+.59*clamp(H*1.6);
      const lum=(.31+.93*key)*ao*(.71+.36*dust+.24*random());
      const spec=(clamp((.25*dx+.34*dy+.9)*inv)**18)*32;
      for(let j=0;j<3;j++)im.data[i*4+j]=(color[j]+mica)*lum+spec;
      im.data[i*4+3]=255*clamp(H*13);
    }
    ctx.putImageData(im,0,0);return c;
  });
  const shadow=tile(100,100),g=shadow.getContext("2d"),fade=g.createRadialGradient(50,50,16,50,50,50);
  fade.addColorStop(0,"#080c0ae8");fade.addColorStop(.58,"#090d0b93");fade.addColorStop(1,"#070b0900");
  g.fillStyle=fade;g.fillRect(0,0,100,100);
  function put(g,x,y,w,h,idx){
    g.drawImage(shadow,x-w*.58,y-h*.51,w*1.31,h*1.26);
    g.drawImage(stones[idx%count],x-w*.5,y-h*.5,w,h);
  }
  return {stones,put,random,noise,fb,tile,shadow};
}

function riverSediment() {
  const {put,random:r,fb,tile}=mineralBed(719774,48,108);
  const width=2048,height=1024,atlas=tile(width,height),g=atlas.getContext("2d");
  g.fillStyle="#332f24";g.fillRect(0,0,width,height);
  function scatter(x,y,extent,fn){
    // Bake periodic boundaries only at the atlas edge. The shader blends
    // rotated, differently scaled samples along the channel.
    for(const i of [0,x<extent?1:x>width-extent?-1:0]){
      for(const j of [0,y<extent?1:y>height-extent?-1:0]){
        fn(x+i*width,y+j*height);
        if(y>=extent&&y<=height-extent)break;
      }
      if(x>=extent&&x<=width-extent)break;
    }
  }
  for(let i=0;i<47000;i++){
    const x=r()*width,y=r()*height,d=r()**3*6+.5;
    g.fillStyle=["#151c17b0","#b1987141","#494636b8","#75614a91","#2c2d20ba"][i%5];
    g.fillRect(x,y,d,d*.61);
  }
  for(const [total,lo,hi] of [[11500,4,23],[3100,14,54],[690,43,105],[96,78,214]]){
    for(let i=0;i<total;i++){
      const x=r()*width,y=r()*height,cluster=fb(x/218,y/165);
      if(hi>50 && cluster<.34+hi/1600)continue;
      const w=lo+(hi-lo)*r()**1.7,h=w*(.62+.54*r()),type=Math.floor(r()*48);
      scatter(x,y,w*1.1,(u,v)=>put(g,u,v,w,h,type));
    }
  }
  // Deposited leaves collect in pockets, with bent midribs and curled tips.
  for(let i=0;i<470;i++){
    const x=r()*(width-90)+45,y=r()*(height-90)+45;
    if(fb(x/87+19,y/96)<.48)continue;
    const l=7+r()**2*31,a=r()*6.28;
    g.save();g.translate(x,y);g.rotate(a);
    g.beginPath();g.moveTo(-l*.64,0);g.bezierCurveTo(-l*.18,-l*.3,l*.36,-l*.16,l*.46,1);
    g.quadraticCurveTo(-l*.07,l*(.17+.28*r()),-l*.64,0);
    g.fillStyle=["#805029","#69421d","#a08748","#896237","#352119"][i%5];g.fill();
    g.beginPath();g.moveTo(-l*.72,-2);g.quadraticCurveTo(0,l*.074,l*.43,0);
    g.strokeStyle="#342316c0";g.lineWidth=.86;g.stroke();g.restore();
  }
  // Root fibres and larger snaking, exposed roots carry their own underside.
  for(let i=0;i<24;i++){
    let x=135+r()*(width-270),y=162+r()*(height-324),a=r()*6.283;
    let w=2+r()*13;
    for(let j=0;j<21;j++){
      const X=x+Math.cos(a)*7,Y=y+Math.sin(a)*7;
      g.lineCap="round";
      for(const [off,k,col] of [[.45,1.37,"#0a0c0982"],[0,1,"#3e2e1f"],[-.21,.47,"#796445"],[-.36,.1,"#ae956b"]]){
        g.beginPath();g.moveTo(x,y+w*off);g.lineTo(X,Y+w*off);
        g.strokeStyle=col;g.lineWidth=w*k;g.stroke();
      }
      if(j%4===0){
        g.strokeStyle="#493623";g.lineWidth=Math.max(.6,w*.23);
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(r()-.5)*28,y+15,x+(r()-.5)*33,y+29);g.stroke();
      }
      a+=(r()-.5)*.76;x=X;y=Y;w*=.90;
    }
  }
  return atlas;
}
