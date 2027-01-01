import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const repo=path.resolve(process.argv[2]), out=path.resolve(process.argv[3])
const {permanent}=await import(pathToFileURL(repo+'/scripts/permanent.mjs'))
const read=p=>fs.readFileSync(p,'utf8'), write=(p,v)=>fs.writeFileSync(out+'/'+p,v)
fs.cpSync(repo+'/dist',out,{recursive:true})
const featured=permanent.map(([id])=>id)
const entries=fs.readdirSync(out+'/works').map(id=>{
 const {title,field}=JSON.parse(read(repo+'/works/'+id+'/work.json'))
 const photo='assets/gallery-previews/'+id+'.jpg'
 return {id,title,field,url:'works/'+id+'/',image:fs.existsSync(out+'/'+photo)?photo:'works/'+id+'/preview.png'}
}).sort((a,b)=>a.field.localeCompare(b.field,'ja'))
const source=[...featured.map(id=>entries.find(w=>w.id===id)),...entries.filter(w=>!featured.includes(w.id)),
 {title:'曲水',url:'garden.html'},{title:'収蔵庫',url:'archive.html'}]
const groups=JSON.parse(read(new URL('groups.json',import.meta.url)))
const byId=new Map(source.map(w=>[w.id||w.url,w]))
const items=groups.flatMap(([group,...ids])=>ids.map(id=>{
 if(!byId.has(id))throw Error('Unknown gallery work '+id)
 return {...byId.get(id),group}
}))
if(new Set(items.map(w=>w.url)).size!==source.length)throw Error('Duplicate or missing gallery entry')
if(items.length!==72||items[0].id!=='hanoi'||items[1].id!=='logic-proof-studio'||items[2].id!=='emerging-boundaries')throw Error('Check panel order')
write('garden.html',read(out+'/index.html'))
for(const file of ['garden.html','permanent.html','archive.html',...entries.map(w=>w.url+'index.html')]){
 const back=file.startsWith('works/')?'../../':'./'
 const html=read(out+'/'+file).replace('await mount(root);','await mount(root); document.documentElement.dataset.mounted="true";')
 .replace('</head>',`<script>
 if(window.parent!==window&&location.search.includes("embedded=1"))document.documentElement.classList.add("in-orbit")
 </script><style>.in-orbit .site-header,.in-orbit .back{display:none}.in-orbit body{overscroll-behavior:contain}.in-orbit main.wrap{padding-top:12px}</style></head>`)
 write(file,html.replace('</head>','<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style></head>').replace(/<\/body>|<\/html>/,`<script>
 if(location.search.includes('orbit=1')){
 const a=document.querySelector('.back')||document.createElement('a')
 if(!a.isConnected){a.style.cssText='position:fixed;bottom:12px;left:12px;z-index:10000;writing-mode:horizontal-tb;background:#261730eb;color:#ffebd9;padding:12px;font:14px serif';document.body.append(a)}
 a.href='${back}index.html#'+location.search.split('at=')[1];a.textContent='← 影の原郷へ'
 a.onclick=e=>{if(document.referrer.startsWith(location.origin+'/')&&history.length>1){e.preventDefault();history.back()}}
 }
 </script>$&`))
}
write('index.html',read(new URL('space.html',import.meta.url)).replace('/*PORTAL_JS*/',()=>read(new URL('portal.js',import.meta.url))).replace('/*PORTAL_CSS*/',()=>read(new URL('portal.css',import.meta.url))).replace('/*CATALOG*/',JSON.stringify(items).replaceAll('<','\\u003c')))

// Compile the gallery to a single ink mask. No work modules are imported by the gallery.
const {default:sharp}=await import('sharp')
const w=384,h=240,tiles=[]
for(const [i,item] of items.slice(3,70).entries()){
 const data=await sharp(out+'/'+item.image).resize(w,h,{fit:'contain',background:'#00000000'}).ensureAlpha().raw().toBuffer()
 // Find the dominant opaque shade, ignoring transparent letterboxing.
 const hist=new Map()
 let peak=0,paper=[0,0,0]
 for(let j=0;j<data.length;j+=16){
  if(data[j+3]<200)continue
  const key=(data[j]>>4)*256+(data[j+1]>>4)*16+(data[j+2]>>4)
  const count=(hist.get(key)||0)+1
  hist.set(key,count)
  if(count>peak){peak=count;paper=[data[j],data[j+1],data[j+2]]}
 }
 const original=Buffer.from(data)
 let bright=0
 for(let j=0;j<data.length;j+=4){
  const v=Math.max(Math.abs(data[j]-paper[0]),Math.abs(data[j+1]-paper[1]),Math.abs(data[j+2]-paper[2]))/255
  data[j+3]*=Math.min(1,Math.max(0,(v-.035)*2.3))
  if(data[j+3]>160)bright++
  data[j]=255;data[j+1]=155+86*v;data[j+2]=129+75*v
 }
 // On high-coverage prints reveal edges instead of flooding the whole plane.
 if(bright>w*h*.26){
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const j=4*(y*w+x)
   let edge=0
   for(const k of [-4,4,-4*w,4*w])for(let d=0;d<3;d++)
    edge=Math.max(edge,Math.abs(original[j+d]-original[j+d+k]))
   data[j+3]=Math.min(255,original[j+3]/255*edge*3+data[j+3]*.085)
  }
 }
 tiles.push({input:data,raw:{width:w,height:h,channels:4},left:i%8*w,top:Math.floor(i/8)*h})
}
await sharp({create:{width:8*w,height:9*h,channels:4,background:'#00000000'}}).composite(tiles).webp({quality:80,alphaQuality:82}).toFile(out+'/ink.webp')
