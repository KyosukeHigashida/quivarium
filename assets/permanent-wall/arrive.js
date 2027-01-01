// 入口から泳いできた魚を、壁の用意ができるまで同じ場所に描いておく。続きは wall.js が受け取る。
(()=>{
 if(!document.documentElement.classList.contains('arrive'))return
 const a=globalThis.permanentArrival,c=document.querySelector('#arrival'),g=c.getContext('2d'),d=Math.min(2,devicePixelRatio||1)
 c.width=innerWidth*d;c.height=innerHeight*d;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px'
 const path=new Path2D('M .08 0 C .013 -.132 -.21 -.177 -.40 -.135 Q -.7 -.086 -1 0 Q -.7 .086 -.40 .135 C -.21 .177 .013 .132 .08 0Z')
 for(const [x,y,r,len,red] of a.fish){g.setTransform(d,0,0,d,0,0);g.translate(x,y);g.rotate(r);g.scale(len,len);g.fillStyle=red?'#d64019':'#1a211f';g.fill(path)}
})()
