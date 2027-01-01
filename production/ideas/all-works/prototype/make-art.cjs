// 絵そのものに強い色や質感のある作品は、公開中の見本の絵を正方形に切って使う。残りは figures.js の図を palette.js の色で描く。
// 使い方: node make-art.cjs <quivarium の dist>  (sharp が要る)
const sharp=require('sharp'),fs=require('fs'),D=process.argv[2]
const cut={ // x, y, 一辺, 地の色, 重ね方 (multiply は紙の地を色に置き換える)
'soaring-tracks':[240,30,560],'longer-light':[60,0,600],'star-cards':[20,-100,600,'#f7d774','multiply'],'pleated-geodesics':[120,0,400,'#f0c9a0','multiply'],
'surface-cuts':[8,-50,700,'#f7cf52','multiply'],'rain-connect':[136,14,368],'sand-echo':[136,14,368],'emerging-boundaries':[200,200,500],
'lozenge-arctic-curve':[55,0,722,'#e9b9a0','multiply'],'affine-weyl-a2':[145,10,360,'#bcd9c4','multiply'],'relator-sculpture':[46,0,549],'spin-domains':[142,16,364],
'torus-threads':[125,0,400,'#f19a86','multiply'],'shear-weave':[130,15,370],'symmetry-spectrometer':[88,32,300],'cascading-light':[110,0,400],'crystal-gaussian-free-field':[100,76,178]}
;(async()=>{for(const [id,[x,y,s,bg='#ffffff',blend='over']] of Object.entries(cut)){
 let f=`${D}/assets/gallery-previews/${id}.jpg`;if(!fs.existsSync(f))f=`${D}/works/${id}/preview.png`
 const m=await sharp(f).metadata(),pad=Math.max(0,-y)
 const img=await sharp(f).ensureAlpha().extend({top:pad,bottom:Math.max(0,y+s-m.height),left:0,right:Math.max(0,x+s-m.width),background:'#0000'}).toBuffer()
 const sq=await sharp(img).extract({left:x,top:y+pad,width:s,height:s}).resize(440,440).toBuffer()
 await sharp({create:{width:440,height:440,channels:3,background:bg}}).composite([{input:sq,blend}]).jpeg({quality:82}).toFile(`${__dirname}/art/${id}.jpg`)}
 fs.writeFileSync(__dirname+'/art.js','// make-art.cjs が作る\nglobalThis.ART='+JSON.stringify(Object.keys(cut))+'\n')
})()
