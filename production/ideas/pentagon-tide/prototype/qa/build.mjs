// node qa/build.mjs, from prototype/. Never place fixtures in the deployed dist.
import {mkdtemp,copyFile,cp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=await mkdtemp(join(tmpdir(),'pentagon-tide-'));
await cp('dist',dir,{recursive:true,dereference:true});
for(const name of ['stress.html','w375.html','w390.html','w1280.html','w812.html','flat.html','control.html','sampler.mjs'])await copyFile('qa/'+name,join(dir,name));
const html=await readFile('dist/index.html','utf8');
const early=await readFile('qa/early-test.txt','utf8');
await writeFile(join(dir,'early.html'),html.replace('<script type="module" src="app.js"></script>',early.trimEnd()));
const flat=await readFile('qa/flat.html','utf8');
await writeFile(join(dir,'standalone.html'),html.replace('</body>',flat.slice(flat.indexOf('<pre>'))+'</body>'));
console.log(dir);
