'use strict'
function snapshot(w,a){
 const count=Model.loops(a).length
 return Object.freeze({a:Object.freeze(a.slice()),count,loops:(a.length-count)%2===0,hole:!Model.shade(w,Model.hole(a),a.length)})
}
function moveRecord(w,before,i,j,type){
 const a=before.a
 if(i===j||a[i]==null||a[j]==null||a[i]===a.length-1||
   (type==='slide'?j!==Model.hole(a)||!Model.near(w,i,j):type!=='lift'||j===Model.hole(a)))throw Error('invalid move')
 return Object.freeze({before,after:snapshot(w,Model.swap(a,i,j)),type,i,j,v:a[i],u:a[j]})
}
const scenes=new Map()
let tab='',job={stop:true}
function halt(){job.stop=true;job={stop:false};return job}
