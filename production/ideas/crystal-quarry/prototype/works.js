// 部屋に置く作品。id は works/<id>/ の名前、n は結晶の細かさ(一辺を何個の箱に分けるか)
const WORKS=[
 {id:'plane-partition-projection',title:'箱の山、平面の模様',ask:'箱を一つ積むと、模様のどこが変わる？',n:6,play:'pile'},
 {id:'plane-partition-state-space',title:'ありうる結晶のすべて',ask:'積み方を変えても、同じ山に着く？',n:2,play:'walk'},
 {id:'plane-partition-gibbs',title:'呼吸する結晶',ask:'一つずつ組み替えると、山はどう変わる？',n:8,play:'breathe'},
 {id:'lozenge-arctic-curve',title:'誰も描かなかった円',ask:'隅から真ん中へ、菱形の並びはどう変わる？',n:22,play:'circle'},
 {id:'lozenge-nonintersecting-paths',title:'結晶の中を流れる線',ask:'一本の線を曲げると、どの箱が動く？',n:5,play:'paths'},
 {id:'crystal-gaussian-free-field',title:'結晶に残る揺らぎ',ask:'一点を持ち上げると、周りはどこまで動く？',n:12,play:'lift'},
]
if(typeof module!=='undefined')module.exports=WORKS
