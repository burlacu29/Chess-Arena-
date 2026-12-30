const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const arabic=fs.readFileSync(require.resolve('../app/ArabicRoom.tsx'),'utf8');const yin=fs.readFileSync(require.resolve('../app/YinYangRoom.tsx'),'utf8');
test('Arabic restores original sky through its openings and extends only exterior walls; Yin remains enclosed',()=>{
 const a=arabic.split('export default function ArabicRoom')[1],y=yin.split('export default function YinYangRoom')[1];
 assert.match(a,/<Sky\s*\/>/);assert.doesNotMatch(a,/<ArabicLandscapeEnclosure/);
 assert.match(arabic,/FLOOR\+9\.0\+2\.35\+7\.5,WALL_Z\+\.50/);
 assert.doesNotMatch(arabic,/dim=\{\[4\.03,6\.12,\.18\]\}/);
 assert.match(y,/<YinLandscapeEnclosure m=\{m\} angle=\{angle\}\/>/);assert.doesNotMatch(y,/<Panorama\s*\/>|<NaturalSky\s*\/>/);
 assert.match(arabic,/<Arch .*w=\{8\.3\} h=\{9\.0\}/);assert.match(yin,/w=\{7\.85\} h=\{5\.85\}/);
 assert.doesNotMatch(a+y,/usePhoneLandscape|matchMedia|scaleX|scaleY/);
 assert.match(a,/<ArabicCamera angle=\{angle\} three=\{three\}\/>/);assert.match(y,/<BoardCamera angle=\{angle\} scale=\{three\?THREE_CAMERA_SCALE:\.95\}/);
});
