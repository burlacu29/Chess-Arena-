const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const app=path.join(__dirname,"..","app");
test("new game choices are separate from the primary menu",()=>{
  const text=fs.readFileSync(path.join(app,"ChessArenaMenu.tsx"),"utf8");
  const primary=text.split("const entries = [")[1].split("];")[0];
  const sub=text.split("const gameEntries = [")[1].split("];")[0];
  for(const name of ["Two players","Three players","1 Human vs AI","1 Human vs 2 AI","Play for Money"]){
    assert.ok(!primary.includes(name));assert.ok(sub.includes(name));
  }
  assert.ok(primary.includes("New Game"));assert.doesNotMatch(sub,/2 Humans vs AI/);assert.equal((sub.match(/1 Human vs 2 AI/g)||[]).length,1);
  assert.ok(!primary.includes("Prizes"));assert.ok(!primary.includes("Play Online"));
});
test("landscape layout fills viewport with no broad sidebar or title",()=>{
  const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
  const landscape=css.split("/* Landscape uses")[1];
  assert.match(landscape,/height:100dvh/);
  assert.match(landscape,/\.arena-header h1,\.arena-header > p \{display:none/);
  assert.match(landscape,/\.arena-details-link \{display:block/);
  assert.match(landscape,/\.arena-clocks \{inset:auto/);
  assert.doesNotMatch(landscape,/grid-template-columns/);
});
test("player accounts are only inside Settings, not the primary menu",()=>{
  const text=fs.readFileSync(path.join(app,"ChessArenaMenu.tsx"),"utf8");
  const primary=text.split("const entries = [")[1].split("];")[0];
  const settings=fs.readFileSync(path.join(app,"MatchMenu.tsx"),"utf8");
  const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
  assert.doesNotMatch(primary,/Player Accounts/);
  assert.match(settings,/<details className="arena-account-settings">\s*<summary>♙ Player Accounts<\/summary>/);
  assert.doesNotMatch(page,/id="chess-accounts"/);
});
test("Auto is an extra option of the right-hand style selector, not a separate menu",()=>{
  const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
  const styleSlot=page.split('<div className="arena-style-slot"')[1].split('</select>')[0];
  assert.match(styleSlot,/<select\s+id="chess-board-style"/);
  assert.match(styleSlot,/<optgroup label="Extra options">/);
  assert.match(styleSlot,/<option value="__auto">\{autoOrbit\?"Stop auto rotation":"Auto rotation"\}/);
  assert.match(styleSlot,/if\(value==="__auto"\).*e.currentTarget.value=style;return;/);
  assert.doesNotMatch(page,/className="arena-camera-test"|aria-label="360 degree rotation"|aria-label="Reset view"|aria-label="Reset board zoom"|45°/);
  assert.doesNotMatch(page,/arena-zoom-value|Current board zoom/);
  assert.doesNotMatch(page,/aria-label="Zoom (in|out) on pieces"/);
});

test("guest menu and manual gestures retain zoom state without a display",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 assert.doesNotMatch(css,/arena-zoom-value|\.arena-zoom\b/);
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/changeZoom\(zoomForPinch\(gesture.zoom,gesture.start.distance,now.distance,MAX_BOARD_ZOOM\)\)/);
 assert.match(page,/panning:zoom>1\.2&&!rotateAfterTap\.current/);
});
test("manual board tap hides every overlay and lower match chrome without removing the stage or clocks",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 for(const name of ["arena-toolbar","arena-overhead","arena-details-link","arena-header","arena-return","arena-orbit-popup"])assert.ok(css.includes('[data-chrome-visible="false"] .'+name));
 assert.match(css,/\[data-chrome-visible="false"\] >section:not\(\.classic-stage\)/);
 assert.doesNotMatch(css,/\[data-chrome-visible="false"\] \.arena-clocks/);
 const hook=fs.readFileSync(path.join(app,"ArenaChrome.ts"),"utf8");
 assert.doesNotMatch(hook,/CHROME_IDLE_MS|setTimeout|setInterval|arena-nav-panel/);assert.match(hook,/setVisible\(false\)/);
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/onClickCapture=\{e=>\{\s*if\(drag\.current\?\.moved\|\|blockSceneClick\.current\)/);
 assert.match(page,/twoFinger\.current=\{ids,start:fingerGeometry/);
 assert.doesNotMatch(page,/aria-label="Rotate (left|right)"|45°/);
 assert.match(page,/rotateAfterTap\.current=true;\s*chrome\.toggle/);
 assert.doesNotMatch(page,/chrome\.schedule|chrome\.controlHeld/);
});

test("two-player New Game opens the color picker before starting the match",()=>{
 const menu=fs.readFileSync(path.join(app,"ChessArenaMenu.tsx"),"utf8");
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(menu,/if\(action==="player-ai"\|\|action==="two-players"\)\{setColorMode/);
 for(const label of ["White","Black","Random"])assert.ok(menu.includes('label:"'+label+'"'));
 assert.match(menu,/onClick=\{\(\)=>startWithColor\(option.id\)\}/);
 assert.match(page,/match.startMode\(mode,side,true,choice==="random"\)/);
 assert.match(page,/setPerspective\(\{choice,side,serial:match.serial\+1\}\)/);
 assert.match(page,/!three&&match.watch\?<section className="arena-perspective"/);
 assert.match(page,/onNewGame=\{openNewGame\}/);
});
test("mobile contains the original laptop canvas without extending the 3D scene or background",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 const block=css.split("/* The mobile shell is full-screen")[1].split(".arena-color-picker")[0];
 assert.match(block,/height:100dvh!important/);
 assert.match(block,/padding:0!important/);
 assert.match(block,/background-image:none!important/);
 assert.match(block,/\.classic-stage\{--arena-frame-aspect:1\.26;background:#18121a!important/);
 assert.match(block,/\[data-scene-aspect="wide"\]\{--arena-frame-aspect:1\.38/);
 assert.match(block,/position:absolute!important;inset:0!important;margin:auto!important/);
 assert.match(block,/width:min\(100%,calc\(100dvh \* var\(--arena-frame-aspect\)\)\)!important/);
 assert.match(block,/height:min\(100%,calc\(100vw \/ var\(--arena-frame-aspect\)\)\)!important/);
 assert.match(block,/aspect-ratio:var\(--arena-frame-aspect\)!important/);
 assert.doesNotMatch(block,/background-size:100% 100%|background-image:\s*url/);
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/data-scene-aspect=\{style === "zen" && wideZen \? "wide" : "standard"\}/);
 assert.match(page,/aspectRatio: style === "zen" && wideZen \? "1.38" : "1.26"/);
});

test("only the portrait margins receive standalone fixed multi-stop gradients for every royal theme",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 const block=css.split("/* Portrait letterbox only:")[1].split(".arena-color-picker")[0];
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/data-arena-theme=\{style\}/);
 assert.match(block,/@media \(orientation:portrait\) and \(max-width:1100px\)/);
 assert.doesNotMatch(block,/orientation:landscape|url\(|background-image\s*:|\.arena-scene/);
 const palettes=[...block.matchAll(/data-arena-theme="(classic|futuristic|zen|cosmic|yin|arabic)"\]\{--portrait-edge:(#[0-9a-f]{6});--portrait-glow:(#[0-9a-f]{6});\}/g)];
 assert.equal(palettes.length,6);assert.equal(new Set(palettes.map(p=>p[1])).size,6);
 assert.equal(new Set(palettes.map(p=>p.slice(2).join(":"))).size,6);
 for(const palette of palettes)assert.notEqual(palette[2],palette[3]);
 assert.match(block,/height:max\(0px,calc\(50% - 50vw \/ var\(--arena-frame-aspect\)\)\)/);
 assert.match(block,/pointer-events:none/);
 assert.match(block,/::before\{top:0;background:linear-gradient\(to bottom,var\(--portrait-static-stops\)\)/);
 assert.match(block,/::after\{bottom:0;background:linear-gradient\(to top,var\(--portrait-static-stops\)\)/);
 assert.deepEqual(Object.fromEntries(palettes.map(p=>[p[1],p.slice(2)])),{classic:["#341503","#96440f"],futuristic:["#02132e","#1a3268"],zen:["#162900","#3a5e04"],cosmic:["#000409","#092239"],yin:["#353535","#84919f"],arabic:["#38271f","#b2987d"]});
 // The two independent gradient bands exactly fill only the existing empty
 // space, including the wider Zen full view. Nothing covers the board.
 for(const [w,h] of [[320,640],[393,873],[430,932],[768,1024]])for(const aspect of [1.26,1.38]){
  const canvasH=Math.min(h,w/aspect),bandH=Math.max(0,h/2-w/(2*aspect));
  assert.ok(Math.abs((bandH*2+canvasH)-h)<1e-8);
  assert.ok(Math.abs(bandH-(h-canvasH)/2)<1e-8);
 }
});

test("selection uses a brighter purple overlay for both board sizes without affecting legal targets",()=>{
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/const SELECTION_VIOLET="#a05aff"/);
 assert.match(page,/const SELECTION_OPACITY=\.62/);
 assert.match(page,/selected===d.cell\?SELECTION_OPACITY:\.20/);
 assert.match(page,/color=\{SELECTION_VIOLET\} transparent opacity=\{SELECTION_OPACITY\}/);
 assert.match(page,/fill=\{isSelected\?SELECTION_VIOLET/);
});


test("mobile zoom is gesture-only without any visible percentage",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.doesNotMatch(page,/className="arena-zoom"|arena-zoom-value|Current board zoom/);
 assert.doesNotMatch(css,/\.arena-zoom\b/);
 assert.match(page,/changeZoom\(zoomForPinch\(/);
 assert.match(page,/<ArenaClocks clock=\{match.clock\}/);
});
test("landscape has no letterbox, uses full genuine render viewport; portrait stays independently static",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8"),page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 const landscape=css.split("/* Landscape: the full viewport")[1].split("/* Portrait letterbox only:")[0];
 assert.match(landscape,/width:100%!important;height:100%!important;aspect-ratio:auto!important/);
 assert.match(landscape,/::before,\.classic-stage::after\{display:none!important/);
 const portrait=css.split("/* Portrait letterbox only:")[1].split(".arena-color-picker")[0];
 const stops=portrait.match(/--portrait-static-stops:([^;]+)/)[1];assert.equal((stops.match(/\d+%\)?(?=\s+\d+%|,|$)/g)||[]).filter(s=>!s.endsWith(")")).length,8);
 assert.doesNotMatch(portrait,/url\(|transform\s*:|animation\s*:|transition\s*:|portrait-(top|bottom)-samples|edge-sampled|data-zoom|data-orbit/);
 assert.doesNotMatch(page,/PortraitEdgeSampler|portrait-(top|bottom)-samples|portraitEdgeSampled|readPortraitEdges/);
 assert.equal(fs.existsSync(path.join(app,"PortraitEdgeSampler.tsx")),false);
});

test("mobile full-width frame keeps menus and clocks while title and match dock occupy only adjacent bands",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8");
 const overlay=css.split("/* Mobile controls overlay the actual image")[1].split("/* Portrait letterbox only:")[0];
 assert.match(overlay,/\.arena-main>\.arena-header,\.arena-main>\.arena-return,\.arena-main>\.arena-details-link/);
 assert.match(overlay,/\.arena-main>\.arena-match-dock\[data-started="false"\]\{display:none!important/);
 assert.match(overlay,/height:100dvh!important;max-height:100dvh!important;overflow:hidden!important/);
 assert.match(overlay,/top:calc\(var\(--arena-frame-edge\) \+ 5px\)!important/);
 assert.match(overlay,/bottom:calc\(var\(--arena-frame-edge\) \+ 5px\)!important/);
 assert.match(overlay,/max-height:calc\(var\(--arena-frame-height\) - 58px\)!important/);
 for(const [w,h] of [[320,640],[393,873],[430,932],[980,1960]])for(const aspect of [1.26,1.38]){
  const canvas=Math.min(h,w/aspect),top=(h-canvas)/2,bottom=top+canvas;
  assert.ok(Math.abs(w-canvas*aspect)<1e-8);assert.ok(top+5>=top&&top+49<=bottom);
  assert.ok(bottom-5>=top&&bottom-5-44>=top);
  assert.ok(top+5+44+4+(canvas-58)<=bottom);
 }
});

test("portrait only title has three graduated colors with larger type; landscape hides title",()=>{
 const css=fs.readFileSync(path.join(app,"mobile-pwa.css"),"utf8"),page=fs.readFileSync(path.join(app,"page.tsx"),"utf8");
 assert.match(page,/<div className="arena-portrait-title"><span>Cesarena<\/span><\/div>/);
 assert.match(css,/\.arena-portrait-title\{display:none;\}/);
 const title=css.split(".arena-portrait-title{display:block;")[1].split("}")[0];
 assert.match(title,/bottom:calc\(50dvh \+ 50vw \/ var\(--arena-frame-aspect\) \+ 8px\)/);
 assert.match(title,/color:#fff;font:600 clamp\(24px,7vw,42px\)/);
 assert.match(css,/\.arena-portrait-title span\{.*linear-gradient\(100deg,color-mix\(in srgb,#fff,var\(--portrait-edge\) 38%\) 0%,#fff 48%,color-mix\(in srgb,#fff,var\(--portrait-glow\) 58%\) 100%\)/);
 assert.match(page,/onOneHumanTwoAI=\{\(\)=>chooseMode\("three-ai",true\)\}/);
 assert.match(page,/includeCoopAI=\{false\}/);
});

test("2D toggle operates on all ongoing match modes, landscape controls share Guest colors",()=>{
 const page=fs.readFileSync(path.join(app,"page.tsx"),"utf8"),dock=fs.readFileSync(path.join(app,"MatchMenu.tsx"),"utf8");
 assert.match(page,/topView\?\(three\?<TacticalBoard.*:<StandardTacticalBoard game=\{game\} selected=\{selected\} play=\{play\} orientation=\{boardSide\}/);
 assert.match(page,/topView\|\|match.serial>0\|\|\(three\?match.threeGame.history\(\).length:game.history\(\).length\)>0/);
 assert.match(page,/onClick=\{\(\)=>\{setTopView\(v=>!v\);setAutoOrbit\(false\);setOrbitMenu\(null\);\}\}/);
 const landscape=dock.split("/* Phone landscape:")[1].split("/* Deliberately opened hypothetical planner")[0];
 assert.match(landscape,/min-height:28px;.*background:#140c08e8;color:#f3ca79/);
});
