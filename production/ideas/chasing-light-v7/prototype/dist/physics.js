// 特殊相対論の計算だけ。描画も文章も知らない。光速 = 1、長さは光秒、時間は秒。
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>clamp(x)**2*(3-2*clamp(x))
const REST=3 // 船のまん中から、天井・前・後ろまでの距離 (船で測る)

// z=0 は A が止まっている見方、z=1 は B が止まっている見方。間は速度をなめらかにつなぐ。
// tm は船のまん中の時計の時刻。width は A の記録で使う「まん中から壁まで」の仮の長さ。
function frame(course,z,tm,width=null){
 const v=Math.tanh(Math.atanh(course)*(1-z)),k=Math.sqrt(1-v*v),t=tm/k
 const l=width===null?REST*k:mix(width,REST*k,ease(z/.4))
 return {v,k,t,l,top:REST/k,up:2*REST/k,front:l/(1-v),rear:l/(1+v)}
}
// 船のまん中を原点にした、その瞬間の光の位置
const upAt=(m,s=m.t)=>({a:0,y:REST-Math.abs(REST-m.k*s)})
const frontAt=(m,s=m.t)=>(s<m.front?s:2*m.front-s)-m.v*s   // 前の鏡で折り返す
const frontStop=(m,s=m.t)=>s<m.front?s-m.v*s:m.l            // 前の壁に届いたら終わり
const rearStop=(m,s=m.t)=>s<m.rear?-s-m.v*s:-m.l
// A が測る長さを width としたとき、前へ出た光がまん中へ戻る時刻
const frontReturn=(v,width)=>width/(1-v)+width/(1+v)

// 時空図。船で測った (x,t) を、船が速さ v で動いて見える人の記録へ。
function seenFrom(v,x,t){const g=1/Math.sqrt(1-v*v);return {x:g*(x+v*t),t:g*(t+v*x)}}
function toShip(v,X,T){return seenFrom(-v,X,T)}
