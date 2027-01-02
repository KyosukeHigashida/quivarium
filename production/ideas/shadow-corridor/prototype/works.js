// 回廊の並び。一部屋は 2列×2段で、左上に部屋の名前、残りに作品が入る。
globalThis.ROOMS=[
 {name:'かたち',works:[
  {id:'hanoi',title:'ハノイの塔の配置',draw:'hanoi'},
  {id:'torus-threads',title:'トーラスの糸',draw:'torus'},
  {id:'plane-partition-projection',title:'箱の山、平面の模様',draw:'boxes'}]},
 {name:'動き',works:[
  {id:'longer-light',title:'遠回りの光',draw:'light'},
  {id:'soaring-tracks',title:'天翔ける轍',draw:'wheels'},
  {id:'collective-rhythm',title:'同じリズムへ',draw:'rhythm'}]},
 {name:'数',works:[
  {id:'fibonacci-square-sum',title:'正方形で育つ長方形',draw:'growing'},
  {id:'quadratic-residues',title:'二重に巡る数',draw:'residues'},
  {id:'pascal-light',title:'足し算が彫る三角形',draw:'pascal'}]},
]
