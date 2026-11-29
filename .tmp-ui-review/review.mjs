import { chromium } from 'file:///C:/Users/kharo/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', error => errors.push(error.message))
const origin = 'http://127.0.0.1:5190'
const visit = async (path) => {
  await page.goto(origin + path, { waitUntil: 'networkidle' })
  await page.locator('h1').waitFor()
  await page.evaluate(() => document.fonts.ready)
}
const checkOverflow = async (label) => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${label}: horizontal overflow`)
}
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 })
    await visit('/')
    await checkOverflow(`Homepage ${width}`)
    assert.equal(await page.locator('.tool-tile').count(), 7)
    console.log(`Homepage ${width}px: no overflow, all 7 tools present`)
    if (width === 390 || width === 1440) await page.screenshot({ path: `.tmp-ui-review/home-${width}.png`, fullPage: true })
  }
  await page.getByRole('button', { name: 'Tools', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'Tools', exact: true }).getAttribute('aria-expanded'), 'true')
  await page.keyboard.press('Escape')
  assert.equal(await page.getByRole('button', { name: 'Tools', exact: true }).getAttribute('aria-expanded'), 'false')
  console.log('Desktop tool menu: opens and closes by keyboard')
  await page.locator('.upload-dropzone').hover()
  await page.getByRole('radiogroup', { name: 'Excel output layout' }).waitFor()
  const picker = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Upload PDFs', exact: true }).click()
  await picker
  console.log('Live PDF upload: output controls and file picker work')
  await page.screenshot({ path: '.tmp-ui-review/home-upload-ready.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await visit('/')
  await page.getByRole('button', { name: 'Toggle menu' }).click()
  assert.equal(await page.getByRole('button', { name: 'Toggle menu' }).getAttribute('aria-expanded'), 'true')
  await page.locator('nav.studio-navbar').getByRole('link', { name: 'Excel to PDF Export workbooks as PDFs' }).click()
  await page.getByRole('heading', { name: 'Convert Excel to PDF' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Toggle menu' }).getAttribute('aria-expanded'), 'false')
  console.log('Mobile navigation: tool route opens, menu closes')
  for (const path of ['/excel-to-pdf', '/pdf-to-word', '/word-to-pdf', '/auto-correct', '/auto-deskew', '/split-excel']) {
    await visit(path)
    await checkOverflow(`${path} mobile`)
    console.log(`Tool ${path}: rendered without overflow`)
    if (path === '/excel-to-pdf') await page.screenshot({ path: '.tmp-ui-review/tool-mobile.png', fullPage: true })
  }
  await visit('/pricing')
  await checkOverflow('Pricing mobile')
  await page.getByRole('button', { name: /yearly/i }).click()
  await page.getByText(/Billed .* yearly/).waitFor()
  console.log('Pricing: yearly toggle updates billing display')
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({ path: '.tmp-ui-review/pricing-desktop.png', fullPage: true })
  await visit('/excel-to-pdf')
  await page.screenshot({ path: '.tmp-ui-review/tool-desktop.png', fullPage: true })
  await visit('/login')
  await page.getByRole('textbox', { name: /email/i }).waitFor()
  await checkOverflow('Login desktop')
  console.log('Login: form renders')
  assert.deepEqual(errors, [], 'Browser runtime errors')
  console.log('PASS: all browser UI checks; no uncaught runtime errors')
} finally {
  await browser.close()
}

