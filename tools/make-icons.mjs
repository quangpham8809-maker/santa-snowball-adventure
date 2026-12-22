// Draws the Android icons from the game's own Santa, using the installed Chrome.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const art=n=>'data:image/svg+xml;base64,'+fs.readFileSync(`src/assets/art/${n}.svg`).toString('base64')
const flake=(x,y,s)=>`<img src="${art('icon_flake')}" style="left:${x}%;top:${y}%;width:${s}%;transform:translate(-50%,-50%)">`
const santa=size=>`<img src="${art('head_santa')}" style="left:50%;top:60%;width:${size}%;transform:translate(-50%,-50%)"><img src="${art('hat_santahat')}" style="left:50%;top:HAT%;width:${size}%;transform:translate(-50%,-50%)">`
const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage()
async function draw(file,px,inside,shape=''){
 await page.setViewportSize({width:px,height:px});await page.setContent(`<style>*{margin:0}body{background:transparent}div{position:relative;width:${px}px;height:${px}px;overflow:hidden;${shape}}img{position:absolute}</style><div>${inside}</div>`);await page.waitForTimeout(60)
 await page.screenshot({path:file,omitBackground:true})
}
const res='android/app/src/main/res/mipmap-',bg='background:radial-gradient(circle at 50% 35%,#6f8df0,#3d57b8 75%);',figure=(k,flakes)=>flakes+santaAt(k)
function santaAt(k){return santa(k).replace('HAT',String(HAT(k)))}
function HAT(k){return 60+k*Number(process.env.HAT??-.3)}
for(const [d,s] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})){
 await draw(`${res}${d}/ic_launcher_foreground.png`,108*s,figure(48,flake(24,34,9)+flake(77,30,7)))
 await draw(`${res}${d}/ic_launcher.png`,48*s,figure(76,flake(12,20,18)+flake(88,16,14)),bg+'border-radius:22%;')
 await draw(`${res}${d}/ic_launcher_round.png`,48*s,figure(68,''),bg+'border-radius:50%;')
}
await browser.close()
