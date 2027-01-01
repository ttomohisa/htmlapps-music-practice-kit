'use strict'
// Requires Playwright. Run after building with node scripts/verify-ux.cjs [browser].
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium, firefox, webkit } = require('playwright')
const engine = process.argv[2] || 'chromium'
const sizes = [[320, 568], [320, 680], [360, 640], [360, 800], [375, 810], [390, 844], [430, 932], [1360, 900]]
const entry = path.resolve(__dirname, '..', 'dist', 'index.html')

async function checkNames(page, ja, mobile) {
  const named = async (role, name) => {
    assert.equal(await page.getByRole(role, { name, exact: true }).count(), 1, name)
  }
  await named('slider', ja ? '入力感度' : 'Input sensitivity')
  await named('checkbox', ja ? '1拍目をアクセント' : 'Accent first beat')
  await named('checkbox', ja ? '画面を消さない' : 'Keep screen awake')
  for (const n of [1, 5]) {
    await named('button', ja ? 'BPMを' + n + '下げる' : 'Decrease BPM by ' + n)
    await named('button', ja ? 'BPMを' + n + '上げる' : 'Increase BPM by ' + n)
  }
  if (mobile) await named('navigation', ja ? 'メインナビゲーション' : 'Primary')
}

async function checkMobilePractice(page) {
  const header = page.locator('.app-header')
  const headerHeight = (await header.boundingBox()).height
  const current = target => page.locator('.bottom-nav .active[aria-current="location"][data-target="' + target + '"]').waitFor()
  const navigate = async target => {
    await page.locator('.bottom-nav [data-target="' + target + '"]').tap()
    await current(target)
  }
  const checkToast = async () => {
    const notice = await page.locator('#toast.show').boundingBox()
    const actions = await page.locator('.header-actions').boundingBox()
    assert.equal((await header.boundingBox()).height, headerHeight, 'Toast must not move the controls')
    assert.ok(notice && notice.y >= 0 && notice.y + notice.height <= headerHeight, 'Toast fits above the practice controls')
    assert.ok(notice.x >= 0 && notice.x + notice.width <= actions.x, 'Toast leaves header actions available')
  }
  await navigate('metronomeSection')
  const play = page.locator('#metroPlayButton')
  const tap = page.locator('#tapButton')
  await play.tap()
  assert.equal(await play.getAttribute('aria-pressed'), 'true')
  await checkToast()
  const box = await tap.boundingBox()
  assert.ok(box.y >= headerHeight && box.y + box.height <= (await page.locator('.bottom-nav').boundingBox()).y, 'TAP fits between header and navigation')
  for (let i = 0; i < 3; i++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  assert.match(await page.locator('#tapHelp').innerText(), /^3(回| taps) · \d+ BPM$/)
  await checkToast()
  await play.tap()
  await navigate('practiceSection')
  await page.locator('#timerStartButton').evaluate(el => el.scrollIntoView({ block: 'center' }))
  const minutes = page.locator('#customMinutes')
  await minutes.fill('25')
  await minutes.blur()
  await minutes.fill('0')
  await minutes.blur()
  assert.equal(await minutes.inputValue(), '25')
  await checkToast()
  await page.locator('#timerStartButton').tap()
  assert.equal(await page.locator('#timerPresets button:disabled, #customMinutes:disabled').count(), 5)
  await page.locator('#timerResetButton').tap()
  assert.equal(await page.locator('#timerPresets button:disabled, #customMinutes:disabled').count(), 0)
  await navigate('tunerSection')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await current('practiceSection')
  await navigate('tunerSection')
}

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
          if (touch) await checkMobilePractice(page)
          const ja = language.startsWith('ja')
          await checkNames(page, ja, touch)
          await press(lang)
          await checkNames(page, !ja, touch)
          await press(lang)
          await checkNames(page, ja, touch)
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
