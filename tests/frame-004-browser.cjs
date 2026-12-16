// Regression test for Frame 004's local photographic render and poem interaction.
const assert=require("node:assert/strict");
const { chromium, webkit }=require("playwright");
const fs=require("node:fs");
(async()=>{
  fs.mkdirSync("test-results",{recursive:true});
  for(const [name,engine,options] of [
    ["mobile-webkit",webkit,{viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,colorScheme:"dark"}],
    ["desktop-chromium",chromium,{viewport:{width:1440,height:900},deviceScaleFactor:1,colorScheme:"light"}]
  ]){
    const browser=await engine.launch({headless:true});
    try{
      const context=await browser.newContext(options),page=await context.newPage(),errors=[];
      page.on("pageerror",e=>errors.push(String(e)));
      await page.goto("http://127.0.0.1:8123/frame-004.html");
      await page.waitForFunction(()=>document.querySelector("#ink").dataset.renderer==="photographic-water",{},{timeout:20000});
      assert.equal(await page.locator("#ink").getAttribute("data-fit"),"cover");
      if(fs.existsSync("frame-004-fullscreen.webp")){
        assert.equal(await page.locator("#ink").getAttribute("data-artwork"),"fullscreen-cinematic","The new artwork must load, not a fallback");
      }
      const bounds=await page.locator("#ink").boundingBox(),vp=page.viewportSize();
      assert(Math.abs(bounds.width-vp.width)<2 && Math.abs(bounds.height-vp.height)<2,"Canvas covers the entire viewport");
      const pixels=await page.evaluate(()=>{
        const canvas=document.querySelector("#ink"),c=canvas.getContext("2d");
        const a=c.getImageData(0,0,canvas.width,canvas.height).data;
        const sampled=new Set();
        for(let i=0;i<a.length;i+=997*4)sampled.add(a[i]+","+a[i+1]+","+a[i+2]);
        return sampled.size;
      });
      assert(pixels>100,"Photographic canvas contains varied real pixels");
      const engine=await page.locator("#ink").getAttribute("data-water-engine");
      assert(["webgl2-surface","canvas-surface"].includes(engine),"Live water engine must be active");
      assert.equal(await page.locator("#ink").getAttribute("data-cascade"),"advected-film");
      assert.equal(await page.locator("#ink").getAttribute("data-guide-rings"),"off");
      assert.equal(await page.locator("#ink").getAttribute("data-artwork-cleanup"),"local-reconstruction");
      const hintBounds=await page.locator("#journey-hint").boundingBox();
      assert(hintBounds&&hintBounds.width<=1.1&&hintBounds.height<=1.1,"No visible tapping instructions");
      assert(fs.existsSync("frame-004-flow-film.webp"),"The filmed water atlas must be bundled");
      await page.waitForFunction(()=>document.querySelector("#ink").dataset.flowFootage==="loaded",{},{timeout:20000});
      // Sample projected artwork coordinates, even if cover crops the image
      // or adaptive resolution changes the backing canvas.
      const sample=()=>page.evaluate(()=>{
        const a=document.querySelector("#ink"),[ox,oy,dw,dh]=JSON.parse(a.dataset.photoView);
        function region(x,y,ww,hh){
          const tile=document.createElement("canvas");tile.width=48;tile.height=48;
          const out=tile.getContext("2d");out.drawImage(a,ox+x*dw,oy+y*dh,ww*dw,hh*dh,0,0,48,48);
          return Array.from(out.getImageData(0,0,48,48).data.filter((_,i)=>i%4===0));
        }
        return {time:Number(a.dataset.filmTime),rock:region(.66,.40,.08,.025),fall:region(.46,.492,.06,.045),impact:region(.485,.548,.10,.018),water:region(.54,.62,.10,.035)};
      });
      const first=await sample();
      await page.waitForFunction(t=>Number(document.querySelector("#ink").dataset.filmTime)>t+.25,first.time,{timeout:15000});
      const second=await sample();
      await page.screenshot({path:"test-results/"+name+"-initial.png"});
      const changed=(a,b)=>a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>4?1:0),0)/a.length;
      const rockChange=changed(first.rock,second.rock),fallChange=changed(first.fall,second.fall),impactChange=changed(first.impact,second.impact),waterChange=changed(first.water,second.water);
      console.log(name+": "+engine+", fall "+fallChange.toFixed(3)+", impact "+impactChange.toFixed(3)+", pool "+waterChange.toFixed(3)+", rock "+rockChange.toFixed(3));
      assert(fallChange>.035,"Falling sheet must visibly change");
      assert(impactChange>.035,"Impact foam must visibly change");
      assert(rockChange<.12,"Rock should remain stationary");
      const {width,height}=page.viewportSize();
      if(options.hasTouch)await page.touchscreen.tap(Math.round(width*.48),Math.round(height*.65));
      else {await page.mouse.move(width*.5,height*.65);await page.mouse.down();await page.waitForTimeout(2100);await page.mouse.up();}
      await page.waitForFunction(()=>document.querySelector("#emerging-poem").dataset.progress==="2",{},{timeout:15000});
      assert.equal(await page.locator("#verse-one").innerText(),"O life, you spared no stone against my clarity,");
      await page.locator("#studio-fa").click();
      assert.equal(await page.locator("#verse-two").innerText(),"چو چشمه اشک می ریزم در انسداد سنگ");
      await page.screenshot({path:"test-results/"+name+"-poem.png"});
      await page.locator("#living-reset").click();
      assert.equal(await page.locator("#emerging-poem").getAttribute("data-progress"),"0");
      assert.deepEqual(errors,[]);
      console.log(name+": photo loaded, "+pixels+" sampled colors, both original verses revealed, RTL and reset passed");
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exit(1)});
