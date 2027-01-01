// works.js を作る。題名と一文はリポジトリの work.json から読むので、ここには並びと影の図の名前だけを書く。
// 使い方: node make-works.mjs <quivarium のチェックアウト>
import fs from 'node:fs'
const repo=process.argv[2]
const wall=[
['数',{'fibonacci-square-sum':'growing','pascal-light':'pascal','quadratic-residues':'residues','fibonacci-recurrence':'bars','multi-euclidean-algorithm':'euclid','radix-crystallization':'radix','lattice-balance':'lattice'}],
['敷き詰めとパズル',{'hanoi':'hanoi','sliding-puzzle-invariant':'tworings','domino-tiling-space':'dominoes','mutilated-chessboard':'corners','polyomino-classification':'minoes','robot-space':'robot'}],
['形と曲がり',{'torus-threads':'torus','surface-cuts':'doubled','pleated-geodesics':'ruffle','soaring-tracks':'wheels','holonomy-memory':'carry','sectional-curvature':'slices','ricci-curvature':'tube','scalar-curvature':'balls','curvature-contraction':'saddle','local-gluing':'glue','parity-ring':'hexring','midpoint-loom':'loom'}],
['対称性',{'affine-weyl-a2':'mirrors','symmetry-seed':'seed','shear-weave':'weave','symmetry-spectrometer':'spectrum','relator-sculpture':'groupstar'}],
['波と動き',{'longer-light':'light','fourier-circle-limit':'whiskers','fourier-decomposition':'epicycles','fourier-shift-eigenvectors':'shifted','fourier-line-transform':'packet','harmonic-oscillator-universality':'oscillators','even-odd-decomposition':'halves','motion-functions':'velocity','resistance-bridge':'bridge'}],
['偶然と結晶',{'plane-partition-projection':'boxes','plane-partition-gibbs':'breathing','lozenge-arctic-curve':'frozen','lozenge-nonintersecting-paths':'strands','plane-partition-schur-process':'interlace','plane-partition-state-space':'statespace','lozenge-entropy-surface':'contours','crystal-gaussian-free-field':'hump','nonintersecting-random-matrices':'squeeze','arctic-edge-airy':'edge','dimer-cluster-mutation':'swap','dimer-spectral-amoeba':'tentacles','tropical-amoeba-degeneration':'skeleton','spin-domains':'domains'}],
['集まりと流れ',{'collective-rhythm':'rhythm','emerging-boundaries':'neighbours','opinion-constellations':'opinions','cascading-light':'cascade','traffic-pulse':'jam','probability-carrier':'deliver','rain-connect':'percolate','sand-echo':'sandpile'}],
['ことばと論理',{'logic-proof-studio':'proofnet','logic-proof-reduction':'detour','logic-algebra':'hasse','logic-truth-worlds':'truth','logic-connectives':'connect','logic-picture-statements':'scene','logic-quantifiers':'allbutone','logic-satisfiability':'satisfy','star-cards':'cards'}]]
const rooms=wall.map(([name,list])=>({name,works:Object.entries(list).map(([id,draw])=>{const w=JSON.parse(fs.readFileSync(`${repo}/works/${id}/work.json`));return {id,draw,title:w.title,line:w.description,tags:[w.field,...w.tags||[]],date:w.date||''}})}))
const ids=rooms.flatMap(r=>r.works.map(w=>w.id)),all=fs.readdirSync(repo+'/works')
const odd=[...all.filter(x=>!ids.includes(x)),...ids.filter((x,i)=>!all.includes(x)||ids.indexOf(x)!==i)];if(odd.length)throw Error('並びと作品が合わない: '+odd)
fs.writeFileSync(new URL('works.js',import.meta.url),'// make-works.mjs が作る。手で直さない\nglobalThis.ROOMS='+JSON.stringify(rooms,null,1)+'\n')
console.log(ids.length,'作品')
