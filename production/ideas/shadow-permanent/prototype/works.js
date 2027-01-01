// 展示の並び。上の段は左端に展示の名前、残りに作品。次の段は左端から作品が入る。
// 一つの部屋は 9作くらいまで。部屋を分けるときは、ここに {name, works} を足す。
globalThis.ROOMS=[
 {name:'常設展',works:[
  {id:'hanoi',title:'ハノイの塔の配置',ask:'円盤を一枚動かすと、地図のどこへ進む？',draw:'hanoi'},
  {id:'logic-proof-studio',title:'証明の工房',ask:'丸と三角の順を入れ替えるには、どうつなぐ？',draw:'proof'},
  {id:'emerging-boundaries',title:'境界の生まれる街',ask:'一人ずつ引っ越すと、街の模様はどう変わる？',draw:'town'},
  {id:'longer-light',title:'遠回りの光',ask:'近道と遠回り、先に着く光はどっち？',draw:'light'},
  {id:'soaring-tracks',title:'天翔ける轍',ask:'まっすぐ走り続けると、どこへ着く？',draw:'wheels'}]},
]
