import { chromium } from 'file:///C:/Users/kharo/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs'
const browser=await chromium.launch({channel:'msedge',headless:true})
const page=await browser.newPage({viewport:{width:320,height:960}})
page.on('pageerror', e=>console.log('PAGE ERROR', e.message))
await page.goto('http://127.0.0.1:5190/', {waitUntil:'networkidle'})
console.log('heading:',await page.locator('h1').allTextContents())
console.log('body:', (await page.locator('body').innerText()).slice(0,1600))
await browser.close()
