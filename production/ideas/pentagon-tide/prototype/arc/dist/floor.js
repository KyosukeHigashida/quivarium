// Coordinates of the lower path in Corollary 1.5 of Liao, Lin, Sun & Wang.
// The viewport is an isometry followed by one uniform scale.
export const clamp=x=>Math.min(1,Math.max(0,x));
const h=Math.sqrt(3)/2;
export function pair(r){
  if(!Number.isFinite(r)||r<0||r>1)throw RangeError('Expected 0 ≤ r ≤ 1');
  const a=[(1-r)/2,-h*(1-r)];
  const phi=Math.atan2(-a[1],1-a[0]);
  const w=[-r*Math.sin(phi/2),r*Math.cos(phi/2)];
  const P=[[0,0],a,[1,0],[1+w[0],w[1]],w];
  const C=[.5+w[0],w[1]];
  const Q=P.map(([x,y])=>[2*C[0]-x,2*C[1]-y]);
  const U=[1,0],V=[2*w[0]-a[0],2*w[1]-a[1]];
  return {P,Q,U,V,C,edges:r===0?3:r===1?4:5};
}
export const orient=([x,y])=>[-.5*x+h*y,-h*x-.5*y];
export const shift=(points,x,y)=>points.map(([a,b])=>[a+x,b+y]);
export function turn(points,[u,v],t){
  const angle=Math.PI*t,c=Math.cos(angle),s=Math.sin(angle);
  return points.map(([x,y])=>[u+c*(x-u)-s*(y-v),v+s*(x-u)+c*(y-v)]);
}
export function layout(width,height,r,zoom=0){
  const {P,Q,U,V,C,edges}=pair(r);
  const unit=Math.min(width*.374,height*.425,242);
  const size=unit*(1-zoom)+Math.min(width,height)*.299*zoom;
  const [cx,cy]=orient(C);
  const origin=[width*.5-cx*size*zoom,height*.5+size*(.57*(1-zoom)-cy*zoom)];
  const proj=point=>orient(point).map((n,i)=>origin[i]+n*size);
  const p=P.map(proj),q=Q.map(proj),pivot=proj(C);
  const u=orient(U).map(x=>x*size),v=orient(V).map(x=>x*size);
  // Invert the period matrix at the four viewport corners. Include all cells
  // whose vertices can reach the viewport, even for the oblique triangle limit.
  const det=u[0]*v[1]-v[0]*u[1];
  const index=([x,y])=>[(x*v[1]-y*v[0])/det,(y*u[0]-x*u[1])/det];
  const corners=[[0,0],[width,0],[0,height],[width,height]].map(index);
  const cells=[...p,...q].map(index);
  const limits=k=>[Math.ceil(Math.min(...corners.map(a=>a[k]))-Math.max(...cells.map(a=>a[k]))-1e-7),
    Math.floor(Math.max(...corners.map(a=>a[k]))-Math.min(...cells.map(a=>a[k]))+1e-7)];
  return {p,q,u,v,pivot,size,edges,I:limits(0),J:limits(1)};
}

// Signed displacement in half-turns. Positive angles run clockwise on canvas.
export function sweep([x,y],[u,v]){
  return Math.atan2(x*v-y*u,x*u+y*v)/Math.PI;
}
export function arcPoint(p,center,t){
  return turn([p],center,t)[0];
}
