'use strict'
const FRONT = {
  INK: '#22231f',
  RED: '#d34025',
  BLUE: '#224fc5',
  PAPER: '#f9f8f3',
  GOLD: '#e5a93c',
  SKY: '#a9bdf0',
  hole: '#e9e7df',
  mark: '#d34025',
  light: '#ecebe3',
  dark: '#6b6e68',
  tile: '#fffefa',
  edge: '#a9aba3',
  blank: '#224fc5',
}
// 裏の盤は、表の絵を裏返した色
const BACK = {
  INK: '#f1eee2',
  RED: '#5fc3b4',
  BLUE: '#e9a860',
  PAPER: '#1b1c25',
  GOLD: '#4b5fa8',
  SKY: '#7a4a66',
  hole: '#0a0b0f',
  mark: '#ffcf6b',
  light: '#b9b7ab',
  dark: '#3c3e49',
  tile: '#1b1c25',
  edge: '#6f7180',
  blank: '#ffcf6b',
}
const HUES = [
    '#ff8f73',
    '#8fb0ff',
    '#6fd6b4',
    '#d79bff',
    '#f48fb8',
    '#9fdcf0',
    '#c6d86c',
    '#ffffff',
    '#c9a27a',
  ],
  GOLDEN = '#ffcf6b'
// 裏の裏。駒の線は表の絵を彫ったもので、席に帰ると表の色が灯る
const DEEP = {
  ...BACK,
  INK: '#eef1ff',
  PAPER: '#121d4f',
  hole: '#0b1338',
  line: '#7d94e4',
  plate: '#1a2866',
  blank: '#ffffff', // 空きと、その通り道の糸
}
// 追いかける三枚（選んだ駒、6、8）
const CAST = ['#f0b43c', '#f0674a', '#a9c3f7']
// 輪のつなぎ替えに使う二色
const RINGS = ['#ffcf6b', '#5fc3b4']
const World = {
  deepPaper: '#121d4f',
  deepLift: '#2b3d8c',
  deepSoft: '#b7c2ee',
  deepRule: '#36458f',
  backPaper: '#14151c',
  shadow: '#0005',
  white: '#fff',
  backRule: '#3a3c48',
  backSoft: '#b6b5ad',
  closed: '#e4e2d8',
  backClosed: '#2b2d38',
  closedEdge: '#5b5d6a',
  backEdge: '#8b8c96',
  softInk: '#50534c',
  line: '#cfcec5',
}
for (const [group, values] of Object.entries({ World, FRONT, BACK, DEEP }))
  for (const [key, value] of Object.entries(values))
    document.documentElement.style.setProperty('--' + group + '-' + key, value)
