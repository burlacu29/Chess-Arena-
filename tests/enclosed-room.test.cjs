const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const arabic=fs.readFileSync(require.resolve('../app/ArabicRoom.tsx'),'utf8');const yin=fs.readFileSync(require.resolve('../app/YinYangRoom.tsx'),'utf8');
test('Arabic and Yin use actual enclosed architecture instead of sky at every viewport',()=>{
 const a=arabic.split('export default function ArabicRoom')[1],y=yin.split('export default function YinYangRoom')[1];
 assert.match(a,/<ArabicLandscapeEnclosure m=\{m\}\/>/);assert.doesNotMatch(a,/<Sky\s*\/>/);
 assert.match(y,/<YinLandscapeEnclosure m=\{m\} angle=\{angle\}\/>/);assert.doesNotMatch(y,/<Panorama\s*\/>|<NaturalSky\s*\/>/);
 assert.match(arabic,/<Arch .*w=\{8\.3\} h=\{9\.0\}/);assert.match(yin,/w=\{7\.85\} h=\{5\.85\}/);
 assert.doesNotMatch(a+y,/usePhoneLandscape|matchMedia|scaleX|scaleY/);
 assert.match(a,/<ArabicCamera angle=\{angle\} three=\{three\}\/>/);assert.match(y,/<BoardCamera angle=\{angle\} scale=\{three\?THREE_CAMERA_SCALE:\.95\}/);
});
