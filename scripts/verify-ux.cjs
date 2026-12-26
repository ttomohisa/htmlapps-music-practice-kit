'use strict'
// Requires Playwright. Run after building with node scripts/verify-ux.cjs [browser].
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium, firefox, webkit } = require('playwright')
const engine = process.argv[2] || 'chromium'
const sizes = [[320, 680], [360, 800], [375, 810], [390, 844], [430, 932], [1360, 900]]
const entry = path.resolve(__dirname, '..', 'dist', 'index.html')

async function run() {
  const browser = await ({ chromium, firefox, webkit })[engine].launch()
  try {
    for (const [width, height] of sizes) {
      for (const language of ['ja-JP', 'en-US']) {
        const touch = width < 1000
        const context = await browser.newContext({
          viewport: { width, height }, hasTouch: touch, locale: language,
          isMobile: touch && engine !== 'firefox', reducedMotion: 'reduce',
        })
        try {
          const page = await context.newPage()
          page.setDefaultTimeout(13000)
          const issues = []
          page.on('pageerror', e => issues.push(e.message))
          await page.goto(pathToFileURL(entry).href, { waitUntil: 'load' })
          const get = s => page.locator(s).first()
          const press = item => touch ? item.tap() : item.click()
          const lang = get('[data-bk-action="language"]:visible')
          await lang.waitFor({ state: 'visible' })
          if (!(await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2))) {
            await press(lang)
          }
          await page.waitForTimeout(320)
          assert((await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2)))
          const measure = () => page.evaluate(() => {
            const overflow = []
            const ids = ["noiseGate", "noiseGateValue", "metroVolume", "metroVolumeValue", "droneVolume", "droneVolumeValue", "micStatusText", "metroStatusPill", "recordDetail", "timerDisplay"]
            for (const id of ids) {
              const el = document.getElementById(id)
              const r = el.getBoundingClientRect()
              if (r.width < 1 || r.height < 1 || r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1) {
                overflow.push([id, Math.round(r.left), Math.round(r.right), el.clientWidth, el.scrollWidth])
              }
            }
            return { page: document.documentElement.scrollWidth, overflow }
          })
          const check = async () => {
            const result = await measure()
            assert(result.page <= width + 1 && result.overflow.length === 0,
              'Controls overflow at ' + width + 'px in ' + language + ' ' + JSON.stringify(result))
          }
          await page.evaluate(() => document.fonts.ready)
          await check()
          if (width <= 430) {
            await page.evaluate(() => {
              const sizes = Array.from(document.querySelectorAll('*'))
                .filter(e => e instanceof HTMLElement && e.getClientRects().length)
                .map(el => [el, parseFloat(getComputedStyle(el).fontSize)])
              for (const [el, px] of sizes) el.style.setProperty('font-size', px * 2 + 'px', 'important')
            })
            await page.waitForTimeout(340)
            await check()
            for(const id of ['noiseGate', 'metroVolume', 'droneVolume']) {
              const input = get('#' + id)
              await input.press('End')
              assert.equal(await input.inputValue(), await input.getAttribute('max'))
              await check()
              await input.press('ArrowLeft')
              assert.notEqual(await input.inputValue(), await input.getAttribute('max'))
            }
            await page.waitForTimeout(280)
            await check()
          }
          assert.deepEqual(issues, [])
          console.log('PASS', engine, width, height, language)
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
