// Playwright test helper. Inject only into the isolated inspection page.
// Sweep a sample through the three handles and check the painted pixels.
export async function checkBead(page) {
  const result=await page.evaluate(()=>{
    const panel=document.querySelector('#board')
    setMode(3)
    paused=true
    machine(false)
    document.querySelector('#sd').value=.75
    vars()
    draw()
    const scale=panel.width/W
    const readings=[]
    for(const z of [-1,0,1]){
      const x=geometry.cx+z*geometry.unit*sd
      const floor=geometry.floor
      particleZ=z
      dissolve=1
      for(const delta of [-9,-6,0,6,9]){
        const y=(z?geometry.sy:geometry.y)+delta
        if(y<8||y>=floor-6)continue
        particleTime=1.95*Math.sqrt((y-8)/(floor-14))
        draw()
        const [red,green]=ctx.getImageData(Math.floor(x*scale),Math.floor(y*scale),1,1).data
        readings.push([z,delta,red,green])
      }
    }
    return readings
  })
  if(result.length<10||result.some(([, ,red,green])=>red<200||green<145))
    throw Error('Bead occluded: '+JSON.stringify(result))
  return result.length
}
