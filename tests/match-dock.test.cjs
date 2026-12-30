const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),ts=require("typescript");
for(const ext of [".ts",".tsx"])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText.replaceAll("import.meta.url","require(\"node:url\").pathToFileURL(__filename).href"),f);
const {JSDOM}=require("jsdom");
const dom=new JSDOM("<!doctype html><html><body></body></html>",{url:"https://cesarena.test/"});
for(const key of ["window","document","HTMLElement","Event","sessionStorage","localStorage","navigator"]){const value=key==="window"?dom.window:dom.window[key];Object.defineProperty(global,key,{value,writable:true,configurable:true});}
global.IS_REACT_ACT_ENVIRONMENT=true;
const React=require("react"),{act}=React,{createRoot}=require("react-dom/client");
const MatchMenu=require("../app/MatchMenu.tsx").default;
const {MATCH_TABS,matchHasStarted}=require("../app/MatchDock.tsx");
const {Chess}=require("chess.js"),{ThreeChess}=require("../app/ThreeChess.ts");
const noop=()=>{};
function match(mode="local",serial=0,game=new Chess(),threeGame=new ThreeChess()){
 return {mode,serial,game,threeGame,watch:false,connected:false,locked:false,room:"test-room",turn:"White",message:"White to move",outcome:"",offer:false,error:"",timeControl:"10m",humanSide:"w",threeHumanSide:"w",difficulty:"medium",threeDifficulty:"medium",playerLocked:false,threePlayerLocked:false,conditionalEditing:false,setConditionalEdit:noop,threeEditing:false,threeRules:[],rules:[],ruleStatus:"",threeRuleStatus:"",reset:noop,move:noop,moveThree:noop,clear:noop,finish:noop,setOffer:noop,setThreeEdit:noop,chooseTimeControl:noop,setDifficulty:noop,setThreeDifficulty:noop,chooseThreeSide:noop,addRule:noop,addThreeRule:noop,removeRule:noop,removeThreeRule:noop};
}
function mount(){
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 return {host,render(m,frame="standard"){act(()=>root.render(React.createElement(MatchMenu,{key:m.serial,m,onMode:noop,sceneFrame:frame})))},
 click(selector){const el=typeof selector==="string"?host.querySelector(selector):selector;assert.ok(el,"missing button "+selector);act(()=>el.click());},
 tab(name){const el=[...host.querySelectorAll("#match-tab-strip button")].find(b=>b.textContent.endsWith(name));assert.ok(el,"missing tab "+name);act(()=>el.click());return host.querySelector("#match-panel");},
 close(){act(()=>root.unmount());host.remove();}};
}
function text(input,value){const nativeSetter=Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype,"value").set;act(()=>{nativeSetter.call(input,value);input.dispatchEvent(new dom.window.Event("input",{bubbles:true}));});}
function tabs(host){return [...host.querySelectorAll("#match-tab-strip button")].map(b=>b.textContent.slice(1));}

test("real React match dock appears only after session starts or a legal first move, with exact approved order",()=>{
 const ui=mount();try{ui.render(match());assert.equal(ui.host.querySelector("#match-tab-strip"),null);assert.equal(ui.host.querySelector(".arena-dock-toggle"),null);
 ui.render(match("local",1));assert.deepEqual(tabs(ui.host),[...MATCH_TABS]);assert.deepEqual([...MATCH_TABS],["Moves","Captures","Options","Game Info","Chat"]);
 assert.equal(ui.host.querySelector(".arena-match-dock").dataset.started,"true");assert.equal(ui.host.querySelector("#match-panel"),null);
 ui.click(".arena-dock-toggle");assert.equal(ui.host.querySelector(".arena-match-dock").dataset.dockExpanded,"true");
 ui.tab("Moves");assert.match(ui.host.querySelector("#match-panel").textContent,/No moves yet/);ui.tab("Moves");assert.equal(ui.host.querySelector("#match-panel"),null);
 ui.click(".arena-dock-toggle");assert.equal(ui.host.querySelector(".arena-match-dock").dataset.dockExpanded,"false");
 const first=new Chess();first.move("e4");ui.render(match("local",0,first));assert.ok(ui.host.querySelector("#match-tab-strip"));
 assert.equal(matchHasStarted(0,0),false);assert.equal(matchHasStarted(0,1),true);
 }finally{ui.close()}
});
test("two-player and AI panels use actual history/captures, settings, and honest unavailable chat",()=>{
 const game=new Chess();for(const move of ["e4","d5","exd5"])game.move(move);
 for(const mode of ["local","ai"]){const ui=mount();try{ui.render(match(mode,2,game));
  assert.deepEqual(tabs(ui.host),[...MATCH_TABS]);let panel=ui.tab("Moves");assert.match(panel.textContent,/e4.*d5.*exd5/);
  panel=ui.tab("Captures");assert.match(panel.textContent,/White captured\s*♟/);assert.match(panel.textContent,/Black captured\s*—/);
  panel=ui.tab("Options");assert.doesNotMatch(panel.textContent,/Game settings|Board settings|Player Accounts|Coordinate notation/i);assert.equal(panel.querySelector('[aria-label="Game mode settings"]'),null);
  panel=ui.tab("Game Info");assert.match(panel.textContent,/3 half-moves/);assert.match(panel.textContent,/White to move/);
  panel=ui.tab("Chat");assert.match(panel.textContent,/cross-device multiplayer and chat are not connected/);assert.equal(panel.querySelector("textarea,input,button"),null);
 }finally{ui.close()}}
});
test("all three-player modes expose the identical five interactive tabs with third-army captures and real status",()=>{
 const three=new ThreeChess({pieces:{"0:e1":{type:"k",color:"w"},"1:e1":{type:"k",color:"b"},"2:e1":{type:"k",color:"g"},"0:f3":{type:"r",color:"w"},"1:c3":{type:"p",color:"g",pawnDir:-1,moved:true}}});
 three.move({from:"0:f3",to:"1:c3"});
 for(const mode of ["three","three-ai","three-coop-ai"]){const ui=mount();try{ui.render(match(mode,3,new Chess(),three),"wide");
  assert.deepEqual(tabs(ui.host),[...MATCH_TABS]);assert.equal(ui.host.querySelector(".arena-match-dock").dataset.matchFrame,"wide");
  let panel=ui.tab("Moves");assert.match(panel.textContent,/White/);assert.match(panel.textContent,/1:c3|R/);
  panel=ui.tab("Captures");assert.match(panel.textContent,/White captured\s*♟/);assert.match(panel.textContent,/Third captured\s*—/);
  panel=ui.tab("Options");assert.doesNotMatch(panel.textContent,/Game settings|Board settings|Player Accounts|Coordinate notation/i);assert.equal(panel.querySelector('[aria-label="Game mode settings"]'),null);
  panel=ui.tab("Game Info");assert.match(panel.textContent,/96-cell chess/);assert.match(panel.textContent,/1 moves/);assert.match(panel.textContent,/Third/);
  assert.equal(tabs(ui.host).includes("Notes"),false);
  panel=ui.tab("Chat");assert.match(panel.textContent,/not connected/);assert.equal(panel.querySelector("textarea,input,button"),null);
 }finally{ui.close()}}
});
test("Notes tab removed for all modes but previously saved note data remains untouched",()=>{
 sessionStorage.clear();sessionStorage.setItem("cesarena-match-notes:test-room:7","Remember this opening");
 const ui=mount();try{for(const mode of ["local","ai","three","three-ai","three-coop-ai"]){ui.render(match(mode,7));assert.equal(tabs(ui.host).includes("Notes"),false);assert.equal(sessionStorage.getItem("cesarena-match-notes:test-room:7"),"Remember this opening");}ui.render(match("local",8));assert.equal(sessionStorage.getItem("cesarena-match-notes:test-room:7"),"Remember this opening");assert.equal(sessionStorage.getItem("cesarena-match-notes:test-room:8"),null);}finally{ui.close()}
});
test("portrait dock below image and landscape slim dock inside scene never resize canvas",()=>{
 const matchSource=fs.readFileSync(require.resolve("../app/MatchMenu.tsx"),"utf8"),page=fs.readFileSync(require.resolve("../app/page.tsx"),"utf8"),css=fs.readFileSync(require.resolve("../app/mobile-pwa.css"),"utf8");
 assert.equal((page.match(/<MatchMenu key=\{match.serial\}/g)||[]).length,1);assert.match(page,/<\/section>\s*<MatchMenu key=\{match.serial\}/);
 assert.match(matchSource,/top:calc\(50dvh \+ 50vw \/ var\(--match-frame-aspect\) \+ 4px\)/);
 assert.match(matchSource,/max-height:max\(0px,calc\(50dvh - 50vw \/ var\(--match-frame-aspect\) - 8px\)\)/);
 assert.match(matchSource,/width:min\(112px,max\(70px,calc\(50vw - 50dvh \* var\(--match-frame-aspect\) - max\(5px,env\(safe-area-inset-right\)\) - 5px\)\)\)/);
 assert.match(matchSource,/data-dock-expanded=false\] \.strip/);assert.match(matchSource,/data-dock-expanded=true\] \.strip/);
 assert.match(css,/\[data-chrome-visible="false"\] >\.match/);assert.doesNotMatch(css,/\[data-chrome-visible="false"\] \.arena-clocks/);
 for(const [w,h] of [[320,640],[393,873],[430,932],[768,1024]])for(const aspect of [1.26,1.38]){const frameH=w/aspect,frameBottom=(h+frameH)/2,dockTop=frameBottom+4,dockHeight=(h-frameH)/2-8;assert.ok(dockTop>frameBottom&&dockHeight>=36&&dockTop+dockHeight<=h-4+1e-8);}
 for(const [w,h] of [[760,380],[873,393],[932,430],[1024,480]])for(const aspect of [1.26,1.38]){const sceneRight=(w+h*aspect)/2,dockRight=w-5,dockWidth=Math.min(112,Math.max(70,(w-h*aspect)/2-10));assert.ok(dockRight-dockWidth>=sceneRight+5&&dockWidth>=44);}
});

test("Conditional Moves is always available on own turn and on opponent turn with legal hypothetical board",()=>{
 const {createConditionalLine,conditionalReply}=require("../app/ConditionalMoves.ts");
 for(const own of [true,false]){
 const g=new Chess();if(!own)g.move("e4");const before=g.fen();let line,opened=false;
 const ui=mount();try{const m=match("ai",9,g);m.setConditionalEdit=value=>{opened=value};m.addRule=(expected,reply,prep)=>{line=createConditionalLine(g,expected,reply,prep);return true;};ui.render(m);
 const panel=ui.tab("Options"),first=panel.querySelector(".groups button");assert.equal(first.textContent,"Conditional Moves");assert.equal(first.disabled,false);ui.click(first);assert.equal(opened,true);
 m.conditionalEditing=true;ui.render(m);const dialog=ui.host.querySelector('[role="dialog"]');assert.ok(dialog);
 const save=[...dialog.querySelectorAll("button")].find(b=>b.textContent==="Save branch");assert.equal(save.disabled,true);
 const choose=(label,value)=>{const input=dialog.querySelector('[aria-label="'+label+'"]');assert.ok(input);assert.ok([...input.options].some(o=>o.value===value));act(()=>{input.value=value;input.dispatchEvent(new dom.window.Event("change",{bubbles:true}));});};
 if(own){ui.click(dialog.querySelector('[data-square="e2"]'));ui.click(dialog.querySelector('[data-square="e4"]'));assert.equal(dialog.querySelector('[aria-label="Planned first move"]').value,"e2e4");}
 else assert.equal(dialog.querySelector('[aria-label="Planned first move"]'),null);
 choose("Expected opponent move","e7e5");choose("Conditional reply","g1f3");assert.equal(save.disabled,false);ui.click(save);
 assert.equal(g.fen(),before);assert.equal(line.expectedSan,"e5");assert.equal(line.replySan,"Nf3");const base=new Chess();base.move("e4");const next=new Chess();next.move("e4");next.move("e5");assert.deepEqual(conditionalReply([line],base,next).reply,{from:"g1",to:"f3"});
 }finally{ui.close()}
 }
});
test("three-player Options exposes real conditional moves for Human vs 2 AI and labels unsupported modes",()=>{
 const {createThreeLine}=require("../app/ThreeConditional.ts");
 for(const mode of ["three","three-coop-ai","three-ai"]){const ui=mount();try{const m=match(mode,10);m.threeEditing=mode==="three-ai";let line;m.addThreeRule=(expected,reply,prep)=>{line=createThreeLine(m.threeGame,"w",expected,reply,prep);return true;};ui.render(m);
 const panel=ui.tab("Options"),button=[...panel.querySelectorAll("button")].find(b=>b.textContent.includes("Conditional Moves"));assert.ok(button);
 if(mode!=="three-ai"){assert.equal(button.disabled,true);assert.match(panel.textContent,/Human vs 2 AI local game only/);assert.equal(panel.querySelector('[aria-label="Expected AI moves"]'),null);}
 else{assert.equal(button.disabled,false);
  function fill(label,value){const input=panel.querySelector(`[aria-label="${label}"]`),set=Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,"value").set;act(()=>{set.call(input,value);input.dispatchEvent(new dom.window.Event("input",{bubbles:true}));});}
  fill("Planned first move","0:e2-0:e4");fill("Expected AI moves","1:e2-1:e4,2:e2-2:e4");fill("Conditional reply","0:d2-0:d3");
  ui.click([...panel.querySelectorAll("button")].find(b=>b.textContent==="Save conditional reply"));assert.equal(line.expected.length,3);assert.deepEqual(line.reply,{from:"0:d2",to:"0:d3"});
 }
 }finally{ui.close()}}
});
test("Guest New Game launches one human versus two AI and hides two-humans option",()=>{
 const Menu=require("../app/ChessArenaMenu.tsx").default;
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);let started=0;
 try{act(()=>root.render(React.createElement(Menu,{onOneHumanTwoAI:()=>started++})));
 act(()=>host.querySelector("nav>button").click());
 act(()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("New Game")).click());
 const buttons=[...host.querySelectorAll("button")];assert.equal(buttons.filter(b=>b.textContent.includes("1 Human vs 2 AI")).length,1);assert.equal(buttons.some(b=>b.textContent.includes("2 Humans vs AI")),false);
 act(()=>buttons.find(b=>b.textContent.includes("1 Human vs 2 AI")).click());assert.equal(started,1);
 }finally{act(()=>root.unmount());host.remove();}
});
test("standard 2D board uses same game, legal move callback and current orientation across view switches",()=>{
 const Board=require("../app/StandardTacticalBoard.tsx").default,g=new Chess();let selected=null,side="w";
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const play=cell=>{if(g.get(cell)?.color===g.turn())selected=cell;else if(selected){g.move({from:selected,to:cell});selected=null;}};
 const render=()=>act(()=>root.render(React.createElement(Board,{game:g,selected,play,orientation:side,lastMove:g.history({verbose:true}).at(-1)})));
 const click=cell=>act(()=>host.querySelector('[data-cell="'+cell+'"]').dispatchEvent(new dom.window.MouseEvent("click",{bubbles:true})));
 try{render();assert.equal(host.querySelectorAll("[data-cell]").length,64);assert.equal(host.querySelector("[data-cell]").dataset.cell,"a8");click("e2");render();assert.equal(host.querySelector('[data-cell="e4"]').dataset.target,"true");click("e4");render();assert.deepEqual(g.history(),["e4"]);assert.match(host.querySelector('[data-cell="e4"]').getAttribute("aria-label"),/white pawn/);
 act(()=>root.render(null));assert.deepEqual(g.history(),["e4"]);side="b";render();assert.equal(host.querySelector("[data-cell]").dataset.cell,"h1");assert.match(host.querySelector('[data-cell="e4"]').getAttribute("aria-label"),/white pawn/);
 }finally{act(()=>root.unmount());host.remove();}
});
test("Options contains only match actions, with settings centralized in Guest",()=>{
 const ui=mount();try{ui.render(match("local",8));const panel=ui.tab("Options");
 assert.deepEqual([...panel.querySelectorAll(".groups h3")].map(x=>x.textContent),["Play ahead","Match"]);
 const names=[...panel.querySelectorAll(".groups button")].map(x=>x.firstChild.textContent);
 assert.deepEqual(names,["Conditional Moves","Offer draw","Declare draw","Resign","Cancel game","Analyze the board"]);
 for(const removed of ["Game DB","Annotate","Study","Share & help","PGN","Printer friendly","How to move?"])assert.equal(panel.textContent.includes(removed),false);
 }finally{ui.close()}
});
test("Guest Settings keeps real time controls and notation, with no account placeholder or duplicate section",()=>{
 const Menu=require("../app/ChessArenaMenu.tsx").default,{GameModeSettings}=require("../app/MatchMenu.tsx");
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);let enabled=false;
 function Harness(){const [notation,setNotation]=React.useState(false);return React.createElement(Menu,{settings:React.createElement(GameModeSettings,{m:match("local",1),onMode:noop,includeCoopAI:false,notation,onNotation:v=>{enabled=v;setNotation(v)}})});}
 try{act(()=>root.render(React.createElement(Harness)));act(()=>host.querySelector("nav>button").click());act(()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Settings")).click());const region=host.querySelector('[aria-label="Settings"]');
 assert.ok(region);assert.equal(host.querySelectorAll('[aria-label="Game mode settings"]').length,1);assert.equal(region.querySelectorAll('[aria-label="Time control"]').length,1);
 assert.doesNotMatch(region.textContent,/Account|Registration/);const toggle=region.querySelector('input[type="checkbox"]');assert.ok(toggle);act(()=>toggle.click());assert.equal(enabled,true);
 }finally{act(()=>root.unmount());host.remove();}
});
test("live AI controller pauses during planning, resumes, and executes only the matching legal branch",async()=>{
 const {useMatch}=require("../app/MatchMenu.tsx"),{chooseAIMove}=require("../app/ChessAI.ts");
 Object.defineProperty(global,"location",{value:dom.window.location,configurable:true});
 sessionStorage.clear();localStorage.clear();window.confirm=()=>true;
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);let current;
 const chosen=new Map();
 const engine=(fen,difficulty)=>{if(!chosen.has(fen))chosen.set(fen,chooseAIMove(fen,difficulty));return chosen.get(fen);};
 global.Worker=class{postMessage({id,fen,difficulty}){const move=engine(fen,difficulty);setTimeout(()=>this.onmessage?.({data:{id,move}}),5)}terminate(){}};
 function Harness(){current=useMatch();return null}
 const sleep=ms=>act(async()=>{await new Promise(r=>setTimeout(r,ms))});
 try{
 act(()=>root.render(React.createElement(Harness)));act(()=>current.startMode("ai","w",true));act(()=>current.setDifficulty("easy"));
 act(()=>current.setConditionalEdit(true));assert.equal(current.conditionalEditing,true);assert.equal(current.playerLocked,true);assert.deepEqual(current.game.history(),[]);
 const g=new Chess();g.move("e4");const ai=engine(g.fen(),"easy"),expected=ai.from+ai.to+(ai.promotion||"");g.move(ai);const best=g.moves({verbose:true})[0],reply=best.from+best.to+(best.promotion||"");
 act(()=>assert.equal(current.addRule(expected,reply,"e2e4"),true));assert.deepEqual(current.game.history(),[]);
 act(()=>current.setConditionalEdit(false));act(()=>current.move("e2","e4"));
 act(()=>current.setConditionalEdit(true));await sleep(550);assert.deepEqual(current.game.history(),["e4"]);assert.equal(current.thinking,false);
 act(()=>current.setConditionalEdit(false));await sleep(560);assert.equal(current.game.history().length,3);assert.equal(current.game.history()[2],best.san);
 }finally{act(()=>root.unmount());host.remove();delete global.Worker;dom.window.close();}
});
