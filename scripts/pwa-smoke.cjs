/* Local-only end-to-end software test. Run after npm run build/npm start;
 * requires Playwright and a Chromium capable of WebGL. */
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const ts=require("typescript");
const { chromium }=require("playwright");
const THREE=require("three");
for(const ext of [".ts",".tsx"]) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}
}).outputText,filename);
const {positionBoardCamera}=require("../app/BoardCamera.tsx");
const {classicBoardScale,roundTableFrameDrop}=require("../app/RoundTable.ts");
const base=process.env.QA_URL||"http://127.0.0.1:3031";
const output=process.env.QA_OUTPUT||path.join(process.cwd(),"pwa-qa");
fs.mkdirSync(output,{recursive:true});
async function run(){
 const vendor=process.env.QA_CHROMIUM_PACKAGE ? (await import(process.env.QA_CHROMIUM_PACKAGE)).default : null;
 const browser=await chromium.launch({executablePath:vendor?await vendor.executablePath():process.env.CHROMIUM||undefined,headless:true,
   args:[...(vendor?vendor.args:[]),"--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
 const reportPath=path.join(output,"report.json");
 const report=fs.existsSync(reportPath)?JSON.parse(fs.readFileSync(reportPath,"utf8")):{};
 try {
  for(const [key,options] of Object.entries({
      desktop:{viewport:{width:1366,height:900},deviceScaleFactor:1},
      landscape:{viewport:{width:873,height:393},screen:{width:873,height:393},isMobile:true,hasTouch:true,deviceScaleFactor:2},
      portrait:{viewport:{width:393,height:873},screen:{width:393,height:873},isMobile:true,hasTouch:true,deviceScaleFactor:2}
  })){
    if(process.env.QA_ONLY && key!==process.env.QA_ONLY)continue;
    const context=await browser.newContext(options);
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("requestfailed",r=>{if(r.url().startsWith(base))errors.push(r.url()+" "+r.failure()?.errorText)});
    await page.goto(base,{waitUntil:"domcontentloaded"});
    await page.locator(".arena-scene canvas").waitFor({state:"visible",timeout:60000});
    await page.waitForFunction(()=>document.querySelector(".match [role=status]")?.textContent?.includes("White to move"),{},{timeout:60000});
    await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,{},{timeout:60000});
    await page.waitForTimeout(3500);
    const stage=page.locator(".arena-scene");
    const canvas=stage.locator("canvas");
    const metrics=await page.evaluate(()=>{
      const r=sel=>{const x=document.querySelector(sel).getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height,bottom:x.bottom,right:x.right}};
      const c=document.querySelector(".arena-scene canvas");
      return {scene:r(".arena-scene"),controls:r(".arena-rotate"),menu:r(".arena-menu-slot nav > button"),selector:r("#chess-board-style"),viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,pixelWidth:c.width,pixelHeight:c.height,webgl:!!(c.getContext("webgl2")||c.getContext("webgl"))};
    });
    report[key]={metrics,errors};
    assert.ok(metrics.webgl,key+" WebGL active");
    if(key==="landscape"){
      assert.ok(Math.abs(metrics.scene.w-options.viewport.width)<2 && Math.abs(metrics.scene.h-options.viewport.height)<2,"full viewport canvas");
      assert.ok(metrics.menu.x<12 && metrics.selector.right>options.viewport.width-12,"edge controls");
    }else assert.ok(Math.abs(metrics.scene.w/metrics.scene.h-1.26)<.015,key+" same scene aspect ratio");
    assert.ok(metrics.scrollWidth<=metrics.viewport+2,key+" no horizontal overflow");
    if(options.hasTouch){
      if(key==="landscape")assert.ok(metrics.scene.bottom<=options.viewport.height+1,"full scene fits landscape viewport");
      assert.ok(metrics.menu.h>=44&&metrics.selector.h>=44,key+" touch targets");
      if(key!=="landscape")assert.ok(metrics.scene.y>=metrics.menu.bottom-1,key+" toolbar does not cover scene");
    }
    const nav=page.locator(".arena-menu"),trigger=nav.locator(":scope > button");
    await trigger.evaluate(el=>el.click());
    const main=nav.locator('[aria-label="Main menu"]');
    assert.equal(await main.getByRole("button",{name:"New Game"}).count(),1);
    for(const mode of ["Two players","Three players","Player vs AI"])assert.equal(await main.getByRole("button",{name:mode}).count(),0);
    await main.getByRole("button",{name:"New Game"}).evaluate(el=>el.click());
    const submenu=nav.locator('[aria-label="New Game options"]');
    for(const mode of ["Two players","Three players","Player vs AI"])assert.equal(await submenu.getByRole("button",{name:mode}).count(),1);
    report[key].submenu=true;
    if(process.env.QA_SCREENSHOTS==="1")await page.screenshot({path:path.join(output,key+"-submenu.png"),timeout:30000}).catch(e=>{report[key].screenshotWarning=String(e)});
    await submenu.getByRole("button",{name:"Two players"}).evaluate(el=>el.click());
    await page.waitForFunction(()=>document.querySelector('[aria-label="Match clocks"]')!==null);
    const clocks=page.locator(".arena-clocks time");assert.equal(await clocks.count(),2);
    assert.deepEqual(await clocks.allTextContents(),["10:00","10:00"]);
    report[key].clockInitial=true;
    // Verify real game moves through 3D ray picking, including touch taps.
    if(key!=="portrait"){
      const box=await canvas.boundingBox();
      const camera=new THREE.PerspectiveCamera(27.1,box.width/box.height,.1,1000);
      positionBoardCamera(camera,0,box.width,box.height,{scale:.95,showTableRim:true,frameDrop:roundTableFrameDrop});
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      const project=(x,y,z)=>{const v=new THREE.Vector3(x*classicBoardScale,y*classicBoardScale,z*classicBoardScale).project(camera);return {x:Math.round(box.x+(v.x+1)*box.width/2),y:Math.round(box.y+(1-v.y)*box.height/2)}};
      const e2=project(.5,.32,2.5),e4=project(.5,.08,.5);
      report[key].tapTargets={e2,e4};
      const tap=(p)=>options.hasTouch?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
      await tap(e2);await page.waitForTimeout(150);
      await tap(e4);
      await page.waitForFunction(()=>document.querySelector(".match [role=status]")?.textContent?.includes("Black to move"),{},{timeout:15000});
      report[key].move="e2→e4 accepted via actual "+(options.hasTouch?"touch":"mouse");
      await page.waitForFunction(()=>document.querySelector(".arena-clock-b time")?.textContent!=="10:00",{},{timeout:20000});
      assert.equal(await page.locator(".arena-clock-w time").innerText(),"10:00");
      assert.equal(await page.locator(".arena-clock-b").getAttribute("data-active"),"true");
      report[key].clockCountdown=true;
      if(process.env.QA_SCREENSHOTS==="1")await page.screenshot({path:path.join(output,key+"-match.png"),timeout:30000}).catch(e=>{report[key].screenshotWarning=String(e)});
      fs.writeFileSync(path.join(output,"report.json"),JSON.stringify(report,null,2)); console.log(key,report[key].move);
      const initialAngle=Number(await stage.getAttribute("data-orbit-angle"));
      await page.getByRole("button",{name:"Rotate right",exact:true}).evaluate(el=>el.click());
      await page.waitForTimeout(900);
      const rotatedAngle=Number(await stage.getAttribute("data-orbit-angle"));
      assert.ok(Math.abs(rotatedAngle-initialAngle-Math.PI/4)<.001); report[key].rotate45=true;
      assert.match(await page.locator(".match [role=status]").innerText(),/Black to move/);
      if(options.hasTouch){
        await page.getByRole("button",{name:"Reset view",exact:true}).evaluate(el=>el.click());
        await page.waitForTimeout(650);
        const startAngle=Number(await stage.getAttribute("data-orbit-angle"));
        const b=await stage.boundingBox(),x=b.x+b.width*.5,y=b.y+b.height*.36;
        const cdp=await context.newCDPSession(page);
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});
        for(let i=1;i<=5;i++)await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+i*12,y,id:1}]});
        await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        await page.waitForTimeout(900);
        const swipeAngle=Number(await stage.getAttribute("data-orbit-angle"));
        assert.ok(Math.abs(swipeAngle-startAngle)>.1,"touch swipe changes scene angle");report[key].swipe=true;
        assert.match(await page.locator(".match [role=status]").innerText(),/Black to move/);

        const installErrors=await cdp.send("Page.getInstallabilityErrors").catch(error=>({unsupported:String(error)}));
        report[key].installability=installErrors;
        const m=await (await page.request.get(base+"/manifest.webmanifest")).json();
        assert.equal(m.display,"standalone");assert.equal(m.orientation,"landscape");assert.equal(m.icons.length,3);
        for(const icon of m.icons){const res=await page.request.get(base+icon.src);assert.equal(res.status(),200);assert.match(res.headers()["content-type"],/image\/png/);}
        report[key].manifest=m;report[key].sw=await page.evaluate(async()=>({active:(await navigator.serviceWorker.getRegistration()).active.scriptURL,caches:await caches.keys()}));
        assert.deepEqual(report[key].sw.caches,[]);
        fs.writeFileSync(path.join(output,"report.json"),JSON.stringify(report,null,2));
        if(process.env.QA_STYLE_SWITCH==="1"){
        // Style switch reruns the same real scene component and keeps the ratio.
        const sceneResults={};
        for(const style of ["zen","futuristic","cosmic","yin"]){
          await page.locator("#chess-board-style").evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}));},style);
          await page.waitForTimeout(1600);
          const size=await page.locator(".arena-scene canvas").boundingBox();
          assert.ok(Math.abs(size.width-options.viewport.width)<2&&Math.abs(size.height-options.viewport.height)<2,style+" full viewport");

          sceneResults[style]={width:size.width,height:size.height};
        }
        report[key].otherStyles=sceneResults;
        await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:15000});
        await context.setOffline(true);
        const off=await page.goto(base,{waitUntil:"domcontentloaded"});
        assert.equal(off.status(),503);assert.match(await page.locator("body").innerText(),/No connection/);
        await context.setOffline(false);
        report[key].offlineMessage=true;
        }
      }
    }
    fs.writeFileSync(path.join(output,"report.json"),JSON.stringify(report,null,2));
    console.log("PASS",key,JSON.stringify(report[key]));
    await context.close();
  }
 } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
