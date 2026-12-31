import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
await mkdir('dist/base',{recursive:true});
for(const name of ['model.js','style.css'])await copyFile('original/'+name,'dist/base/'+name);
// Preserve the original renderer, camera, controls, and event handlers.
const source=await readFile('original/view.js','utf8');
const anchor='return { destroy()';
if(!source.includes(anchor))throw Error('check upstream');
await writeFile('dist/base/view.js',source.replace(anchor,`return { locate(row,column,prime) {
    if (+control.value !== prime) {
      control.value=String(prime);
      data=rows(ROWS,prime); cacheOverview();
    }
    select(row,column);
  }, destroy()`));
