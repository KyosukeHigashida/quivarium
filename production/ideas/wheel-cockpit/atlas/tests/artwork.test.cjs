// Run next to the unmodified focus build. No browser or fixtures required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const reference=fs.readFileSync(path.resolve(__dirname,'../../focus/dist/index.html'),'utf8');
const build=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8');
for(const [a,b] of [
 ['variation','worldStart'],['dashboard','compare'],['makeThroat','openLook'],
 ['onboardCar','wildTick'],['portrait','openGarage']
]){
 const start=reference.indexOf('function '+a+'('),end=reference.indexOf('function '+b+'(',start);
 assert.ok(start>0&&end>start,a);
 const segment=reference.slice(start,end);
 assert.ok(build.includes(segment),a+' must be kept verbatim');
 console.log(a,Buffer.byteLength(segment),'bytes OK');
}
const originalCSS=reference.slice(reference.indexOf('<style>'),reference.indexOf('</style>'));
assert.ok(originalCSS.length>512 && build.includes(originalCSS));
const camera=(source)=>source.slice(source.indexOf('function seatCamera('),source.indexOf('function onboardCar('));
assert.equal(camera(build).replace('ride=surfaceAtlas.active()?surfaceAtlas.aboard():aboard()', 'ride=aboard()'),camera(reference));
console.log('Original CSS and camera pose OK');
