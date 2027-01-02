// Playwright test helper: real touchscreen taps on what is painted.
// Synthetic events miss the case where a child of the button owns the touch.
// Use a page with hasTouch:true that has just opened dist/index.html.
export async function checkTouch(page) {
  await page.locator('nav button').nth(1).tap()
  const bits=()=>page.$$eval('#coins button',bs=>bs.map(b=>b.textContent).join(''))
  const box=await page.locator('#coins button span').first().boundingBox()
  const other=await page.locator('#coins button').first().boundingBox()
  const x=box.x+box.width/2,done=[]
  const start=await bits()
  for(const [where,y] of [['centre',box.y+box.height/2],['upper rim',other.y+3],['lower rim',other.y+other.height-3]]){
    await page.touchscreen.tap(x,y)
    const once=await bits()
    if([...once].filter((c,i)=>c!==start[i]).length!==1||once[0]===start[0])throw Error(where+' '+once)
    await page.touchscreen.tap(x,y)
    if(await bits()!==start)throw Error(where+' did not return')
    done.push(where)
  }
  const face=await page.evaluate(([x,y])=>document.elementFromPoint(x,y).tagName,[x,box.y+box.height/2])
  if(face!=='BUTTON')throw Error('touch is owned by '+face)
  return done
}
