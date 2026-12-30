const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../app/CosmicRoom.tsx"),"utf8");
test("Cosmic floor and corrected horizon are gated exclusively to coarse phone landscape",()=>{
 assert.match(source,/\(pointer: coarse\) and \(orientation: landscape\) and \(max-width: 1100px\) and \(max-height: 600px\)/);
 assert.match(source,/\{phoneLandscape&&<CosmicLandscapeDeck\/>\}/);
 assert.match(source,/enabled&&height>0\?Math.max\(1,width\/height\/1.26\):1/);
 assert.match(source,/float frameX=\(uv0.x-.5\)\*horizontalScale/);
 assert.match(source,/if\(horizontalScale>1.0\)/);
 assert.match(source,/phoneLandscape\?<meshPhysicalMaterial.*:<primitive object=\{foot\}/);
});
test("landscape floor touches pedestal and cannot intercept board input",()=>{
 assert.match(source,/const floorY=-3.238/);
 assert.match(source,/position=\{\[0,floorY,0\]\} rotation=\{\[-Math.PI\/2,0,0\]\} raycast=\{\(\)=>\{\}\}/);
 assert.match(source,/float contact=smoothstep\(7.10,8.05,r\)/);
 assert.match(source,/<BoardCamera angle=\{angle\} scale=\{three\?THREE_CAMERA_SCALE:\.95\} showTableRim frameDrop=\{three\?THREE_FRAME_DROP:roundTableFrameDrop\}\/>/);
 assert.match(source,/<sphereGeometry args=\{\[globeRadius,64,48\]\}\/\>/);
});

test("phone landscape deck is opaque metal, with real thickness, panel seams, low light strips and no haze",()=>{
 const deck=source.split("function CosmicLandscapeDeck()")[1].split("function CrystalTable(")[0];
 assert.match(deck,/<cylinderGeometry args=\{\[13.65,13.82,.25,160\]\}/);
 assert.match(deck,/float joint=min/);assert.match(deck,/float strip=narrowLine/);
 assert.match(deck,/gl_FragColor=vec4\(max\(metal,vec3\(0.\)\),1.\)/);
 assert.doesNotMatch(deck,/transparent|depthWrite=\{false\}|float fade|gl_FragColor=.*fade/);
});
