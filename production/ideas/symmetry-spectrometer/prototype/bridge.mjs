// Keep the upstream editor in original/. Only exchange its input on a view change.
import {readFileSync,writeFileSync} from 'node:fs';
const src=readFileSync('original/view.js','utf8');
const hook='return { destroy()';
if(!src.includes(hook))throw Error('editor changed');
writeFileSync('dist/original/view.js',src.replace(hook,`return {
    exportInk(){stop();return source.slice();},
    importInk(ink){
      stop(); pointer=null; previous=null; stroke=null; latestStroke=null; brushCursor=null; cursor=-1;
      if(ink.some((x,i)=>x!==source[i])){
        source=Array.from(ink);parts=decompose(source);undoStack.length=0;undo.disabled=true;
        layer='source'; mode='paint'; gains=unitGains();selectedType='E';
      }
      refresh('同じ原画で比較しています。');
    },
    destroy()`));
