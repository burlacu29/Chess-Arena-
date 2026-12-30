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
 assert.match(source,/float contact=smoothstep\(7.1,8.05,r\)/);
 assert.match(source,/<BoardCamera angle=\{angle\} scale=\{three\?THREE_CAMERA_SCALE:\.95\} showTableRim frameDrop=\{three\?THREE_FRAME_DROP:roundTableFrameDrop\}\/>/);
 assert.match(source,/<sphereGeometry args=\{\[globeRadius,64,48\]\}\/\>/);
});
