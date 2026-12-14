import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage()
page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
page.on('pageerror',e=>console.log(e))
await mkdir('qa/screens',{recursive:true})
const [route='',sizes='1440,390',prefix='home']=process.argv.slice(2)
await page.goto((process.env.BASE||'http://127.0.0.1:5173/')+'#/'+route)
await page.waitForTimeout(350)
for (const width of sizes.split(',').map(Number)){
  await page.setViewportSize({width,height:width>600?1000:850})
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(300)
  await page.screenshot({path:'qa/screens/'+prefix+width+'.png'})
}
await browser.close()
