import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { noSidewaysScroll, openPack, settle } from './helpers'

// What the home page should show, worked out from the data rather than hard-coded.
const INDEX: { id: string; total: number; packable?: boolean; parent?: string }[] = JSON.parse(readFileSync('data/set-index.json', 'utf8'))
const PACK_SETS = INDEX.filter((s) => s.packable !== false)
const COLLECTIBLE = PACK_SETS.reduce((n, s) => n + s.total + INDEX.filter((c) => c.parent === s.id).reduce((m, c) => m + c.total, 0), 0)

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => indexedDB.deleteDatabase('pack-vault'))
  await page.evaluate(() => localStorage.clear())
})

test('home page: headline, live numbers and the way into the packs', async ({ page }) => {
  const fetched: string[] = []
  page.on('request', (r) => {
    const m = r.url().match(/\/data\/sets\/([^/?.]+)\.json/)
    if (m) fetched.push(m[1])
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rip open packs.')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Chase the rares.')
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Fredoka')

  // The numbers count up to the real totals, which match the pack list.
  await page.locator('[data-stat=sets]').scrollIntoViewIfNeeded()
  await expect(page.locator('[data-stat=sets] [data-shown]')).toHaveText(String(PACK_SETS.length))
  await expect(page.locator('[data-stat=cards] [data-shown]')).toHaveText(COLLECTIBLE.toLocaleString('en-US'))
  await expect(page.locator('[data-stat=sets]')).toContainText(`${PACK_SETS.length} booster sets`)

  await page.getByRole('link', { name: 'Open a pack' }).first().click()
  await expect(page).toHaveURL(/\/packs$/)
  await expect(page.getByRole('link', { name: /Delta Reign/ })).toBeVisible()
  expect(await page.locator('main section a').count()).toBe(PACK_SETS.length)
  expect(fetched).toEqual([])
})

test('home page: reduced motion shows everything without animating', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  await page.goto('/')
  // Scroll-reveal content is visible at once, and the numbers show their final value immediately.
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How it works' })).toHaveCSS('opacity', '1')
  await expect(page.locator('[data-stat=sets] [data-shown]')).toHaveText(String(PACK_SETS.length))
  expect(await page.locator('.hero-word').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
  await context.close()
})

// Measures the hero and the five-card fan. The cards float, so it samples across a full float cycle.
async function heroMetrics(page: import('@playwright/test').Page) {
  await settle(page)
  const samples = []
  for (let i = 0; i < 6; i++) {
    samples.push(
      await page.evaluate(() => {
        const rect = (el: Element) => el.getBoundingClientRect()
        const box = rect(document.querySelector('[data-testid=showcase]')!)
        const h1 = rect(document.querySelector('h1')!)
        const cards = [...document.querySelectorAll('.fan-card')].map((c) => rect(c.querySelector('.fan-float')!))
        const hero = rect(document.querySelector('section[aria-labelledby=home-title]')!)
        const over = Math.max(...cards.map((c) => Math.max(box.left - c.left, c.right - box.right, box.top - c.top, c.bottom - box.bottom)))
        return {
          count: cards.length,
          widest: cards.indexOf(cards.reduce((a, b) => (b.width > a.width ? b : a))),
          overshoot: over,
          textRightOfCards: h1.right <= box.left + 8,
          textAboveCards: h1.bottom <= box.top,
          heroHeight: hero.height,
          cardsInViewport: cards.every((c) => c.left >= 0 && c.right <= innerWidth),
        }
      }),
    )
    await page.waitForTimeout(1000)
  }
  return samples
}

test('home hero on desktop: text left, five fully visible cards right, centre card largest', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  for (const m of await heroMetrics(page)) {
    expect(m.count).toBe(5)
    expect(m.widest).toBe(2)
    expect(m.overshoot).toBeLessThanOrEqual(1)
    expect(m.textRightOfCards).toBe(true)
    expect(m.cardsInViewport).toBe(true)
    expect(m.heroHeight).toBeGreaterThanOrEqual(600)
    expect(m.heroHeight).toBeLessThanOrEqual(800)
  }
  // The button row and the fan are both above the fold.
  const cta = await page.getByRole('link', { name: 'Open a pack' }).first().boundingBox()
  expect(cta!.y + cta!.height).toBeLessThan(900)
})

test('home hero on a phone: text first, cards underneath, all five fully visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  for (const m of await heroMetrics(page)) {
    expect(m.count).toBe(5)
    expect(m.widest).toBe(2)
    expect(m.overshoot).toBeLessThanOrEqual(1)
    expect(m.textAboveCards).toBe(true)
    expect(m.cardsInViewport).toBe(true)
  }
  await noSidewaysScroll(page)
})

test('hovering a showcase card tilts it in 3D and brings it to the front', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await settle(page)
  const card = page.locator('.fan-card.fc-b')
  const face = card.locator('.fan-face')
  const resting = await face.evaluate((e) => getComputedStyle(e).transform)
  expect(await card.evaluate((e) => getComputedStyle(e).zIndex)).toBe('2')

  // Hover the visible left part of the card (its right side is under the centre card).
  const box = (await face.boundingBox())!
  const [hx, hy] = [box.x + box.width * 0.2, box.y + box.height * 0.25]
  await page.mouse.move(hx - 40, hy - 40)
  await page.mouse.move(hx, hy, { steps: 5 }) // a real mouse travels, it doesn't teleport
  await page.waitForTimeout(600)
  const hovered = await face.evaluate((e) => getComputedStyle(e).transform)
  expect(hovered).toContain('matrix3d')
  expect(hovered).not.toBe(resting)
  expect(await card.evaluate((e) => getComputedStyle(e).zIndex)).toBe('20')

  await page.mouse.move(5, 5)
  await page.waitForTimeout(700)
  expect(await card.evaluate((e) => getComputedStyle(e).zIndex)).toBe('2')
})

test('backup: save a file, wipe everything, restore it, and nothing is lost', async ({ page }, testInfo) => {
  await openPack(page, 'me6', 768)
  await page.goto('/binders')
  await page.getByRole('button', { name: 'New binder' }).click()
  await page.getByLabel('Name').fill('Keep me')
  await page.getByRole('button', { name: 'Create binder' }).click()
  await page.getByRole('button', { name: 'Add a card to slot 1' }).click()
  await page.getByRole('button', { name: /^Add Raikou ex, / }).click()
  // Wait for the card to be saved into the binder before leaving the page.
  await expect(page.getByRole('button', { name: 'Remove Raikou ex from slot 1' })).toBeVisible()
  await page.goto('/settings')
  await page.getByText('Poké Ball Red').click()

  // Save
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()])
  expect(download.suggestedFilename()).toMatch(/^pack-vault-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const file = testInfo.outputPath('backup.json')
  await download.saveAs(file)
  await expect(page.getByRole('status')).toContainText('Saved 5 cards, 1 packs and 1 binders')
  const saved = JSON.parse(readFileSync(file, 'utf8'))
  expect(saved).toMatchObject({ app: 'pack-vault', version: 1, settings: { theme: 'red' } })
  expect(saved.collection).toHaveLength(5)
  expect(saved.binders).toHaveLength(1)
  expect(saved.binders[0].slots[0]).toBe('me6-136')

  // Wipe
  await page.getByRole('button', { name: 'Reset collection' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await page.getByText('Ocean Blue').click()
  await page.goto('/collection')
  await expect(page.getByText('0 of 141 collected')).toBeVisible()

  // Restore: the confirmation shows what will be replaced, and cancelling changes nothing
  await page.goto('/settings')
  await page.getByLabel('Backup file').setInputFiles(file)
  const dialog = page.getByRole('dialog', { name: 'Replace your collection?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('row', { name: /^Cards 0 5$/ })).toBeVisible()
  await expect(dialog.getByRole('row', { name: /^Binders 0 1$/ })).toBeVisible()
  const scan = await new AxeBuilder({ page }).include('dialog').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(scan.violations.map((v) => v.id)).toEqual([])
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await page.goto('/collection')
  await expect(page.getByText('0 of 141 collected')).toBeVisible()

  await page.goto('/settings')
  await page.getByLabel('Backup file').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace my collection' }).click()
  await expect(page.getByRole('status')).toContainText('Restored 5 cards, 1 packs and 1 binders')

  await page.goto('/collection')
  await expect(page.getByText('5 of 141 collected')).toBeVisible()
  await page.goto('/binders')
  await page.getByRole('link', { name: /Keep me/ }).click()
  await expect(page.getByText('1 of 36 slots filled')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Raikou ex from slot 1' })).toBeVisible()
  // the colour theme came back too
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('red')
  await page.reload()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim())).toBe('#ff4545')
})

test('backup: a file that is not a backup is refused and changes nothing', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await page.goto('/settings')
  const input = page.getByLabel('Backup file')
  for (const [name, content, message] of [
    ['notes.json', '{"hello": "world"}', /not a Pack Vault backup/],
    ['broken.json', '{oops', /not valid JSON/],
    ['bad.json', JSON.stringify({ app: 'pack-vault', version: 1, collection: [{ cardId: 'me6-1', setId: 'me6', count: -3, firstPulledAt: '2026-01-01' }], packs: [], binders: [] }), /invalid count/],
  ] as const) {
    await input.setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) })
    await expect(page.getByRole('alert')).toContainText(message)
    await expect(page.getByRole('dialog')).toBeHidden()
  }
  await page.goto('/collection')
  await expect(page.getByText('5 of 141 collected')).toBeVisible()
})

test('a Trainer Gallery card comes out of a Silver Tempest pack and counts towards that set', async ({ page }) => {
  await page.goto('/open/swsh12')
  await expect(page.getByText('Can include cards from the Silver Tempest Trainer Gallery')).toBeVisible()

  await openPack(page, 'swsh12', 10) // seed 10 puts Flaaffy (Trainer Gallery) in the fourth slot
  await expect(page.getByText('Flaaffy', { exact: true })).toBeVisible()
  await expect(page.getByText('Trainer Gallery', { exact: true })).toBeVisible()

  await page.goto('/collection')
  await page.getByLabel('Set').selectOption({ label: 'Silver Tempest' })
  await expect(page.getByText('5 of 245 collected')).toBeVisible() // 215 in the set + 30 in the gallery
  await expect(page.getByRole('heading', { name: 'Silver Tempest Trainer Gallery' })).toBeVisible()
  await page.getByLabel('Owned only').check()
  await expect(page.getByText('#TG03 Flaaffy')).toBeVisible()

  await page.goto('/stats')
  await expect(page.getByText('Silver Tempest', { exact: true }).locator('..')).toContainText('5 / 245')
})

test('the Home link is in the menu and the logo returns home', async ({ page }) => {
  await page.goto('/packs')
  await page.getByRole('link', { name: 'Pack Vault' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('link', { name: 'Home' }).first()).toBeVisible()
})

test('lists sets grouped by series, in the order the series started', async ({ page }) => {
  await page.goto('/packs')
  const series = await page.getByRole('heading', { level: 2 }).allInnerTexts()
  const names = series.map((s) => s.toLowerCase())
  expect(names[0]).toBe('mega evolution')
  expect(names.at(-1)).toBe('base')
  expect(names.indexOf('neo')).toBeLessThan(names.indexOf('gym'))
  await expect(page.getByRole('link', { name: /Delta Reign\s+2026\/11\/06/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Neo Genesis\s+2000\/12\/16/ })).toBeVisible()
})

test('opening a pack saves it to the collection and statistics', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await expect(page.getByText('Special Illustration', { exact: true }).first()).toBeVisible()
  await page.getByRole('link', { name: 'View collection' }).click()
  await expect(page.getByText('5 of 141 collected')).toBeVisible()
  await page.getByRole('link', { name: 'Stats' }).first().click()
  await expect(page.getByText('Packs opened').locator('..')).toContainText('1')
  await expect(page.getByText('Cards owned').locator('..')).toContainText('5')
})

test('a plain pack can have no rare cards at all', async ({ page }) => {
  await openPack(page, 'me6', 2)
  await expect(page.getByText(/Rare/)).toHaveCount(0)
})

test('duplicates are counted', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await openPack(page, 'me6', 768)
  await page.goto('/collection')
  await expect(page.getByText('×2').first()).toBeVisible()
})

test('settings: effects toggle persists and reset clears everything', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await page.goto('/settings')
  const toggle = page.getByLabel('Play rarity effects')
  await toggle.uncheck()
  await page.reload()
  await expect(page.getByLabel('Play rarity effects')).not.toBeChecked()
  await page.getByRole('button', { name: 'Reset collection' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page.getByText('Collection cleared.')).toBeVisible()
  await page.goto('/collection')
  await expect(page.getByText('0 of 141 collected')).toBeVisible()
})

test('binders: create, add an owned card, remove it, delete', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await page.goto('/binders')
  await page.getByRole('button', { name: 'New binder' }).click()
  await page.getByLabel('Name').fill('Best pulls')
  await page.getByLabel(/Pages/).fill('2')
  await page.getByRole('button', { name: 'Create binder' }).click()
  await expect(page.getByRole('heading', { name: 'Best pulls' })).toBeVisible()
  await expect(page.getByText('0 of 18 slots filled')).toBeVisible()

  await page.getByRole('button', { name: 'Add a card to slot 1' }).click()
  await page.getByRole('button', { name: /^Add .*Special Illustration Rare/ }).click()
  await expect(page.getByText('1 of 18 slots filled')).toBeVisible()
  await expect(page.getByRole('button', { name: /Remove .* from slot 1/ })).toBeVisible()

  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Page 2 of 2')).toBeVisible()
  await page.getByRole('button', { name: 'Previous page' }).click()

  await page.getByRole('button', { name: /Remove .* from slot 1/ }).click()
  await expect(page.getByText('0 of 18 slots filled')).toBeVisible()

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('button', { name: 'Delete binder' }).click()
  await expect(page.getByText('No binders yet')).toBeVisible()
})

test('binder picker only offers owned cards and says so when you have none', async ({ page }) => {
  await page.goto('/binders')
  await page.getByRole('button', { name: 'New binder' }).click()
  await page.getByLabel('Name').fill('Empty')
  await page.getByRole('button', { name: 'Create binder' }).click()
  await page.getByRole('button', { name: 'Add a card to slot 1' }).click()
  await expect(page.getByText('You have no cards yet. Open a pack first.')).toBeVisible()
})

test('loads the cards of a set only when that set is needed', async ({ page }) => {
  const fetched: string[] = []
  page.on('request', (r) => {
    const m = r.url().match(/\/data\/sets\/([^/?.]+)\.json/)
    if (m) fetched.push(m[1])
  })
  await page.goto('/packs')
  await expect(page.getByRole('link', { name: /Delta Reign/ })).toBeVisible()
  expect(fetched).toEqual([])

  await openPack(page, 'me6', 768)
  expect([...new Set(fetched)]).toEqual(['me6'])

  await page.goto('/stats')
  await expect(page.getByText('Best pull').locator('..')).toContainText('Raikou ex')
  expect([...new Set(fetched)]).toEqual(['me6'])
})

test('a binder can hold cards from different sets', async ({ page }) => {
  await openPack(page, 'me6', 768)
  await openPack(page, 'base1', 2)
  await page.goto('/binders')
  await page.getByRole('button', { name: 'New binder' }).click()
  await page.getByLabel('Name').fill('Mixed')
  await page.getByRole('button', { name: 'Create binder' }).click()

  await page.getByRole('button', { name: 'Add a card to slot 1' }).click()
  await page.getByRole('button', { name: /^Add Raikou ex, / }).click()
  await page.getByRole('button', { name: 'Add a card to slot 2' }).click()
  await page.getByRole('button', { name: /^Add Blastoise, Rare Holo/ }).click()
  await expect(page.getByText('2 of 36 slots filled')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Raikou ex from slot 1' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Blastoise from slot 2' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Remove Blastoise from slot 2' })).toBeVisible()
})

test('theme picker: yellow by default, switches live, and is remembered', async ({ page }) => {
  await page.goto('/')
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim())
  expect(await accent()).toBe('#ffc800')

  await page.goto('/settings')
  await expect(page.getByLabel('Electric Yellow')).toBeChecked()
  await page.getByText('Poké Ball Red').click()
  await expect(page.getByLabel('Poké Ball Red')).toBeChecked()
  expect(await accent()).toBe('#ff4545')
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('red')

  await page.reload()
  expect(await accent()).toBe('#ff4545')
  await expect(page.getByLabel('Poké Ball Red')).toBeChecked()

  await page.getByText('Ocean Blue').click()
  expect(await accent()).toBe('#4d8dff')
  await page.getByText('Magenta', { exact: true }).click()
  expect(await accent()).toBe('#e040e0')
  await page.getByText('Electric Yellow').click()
  expect(await accent()).toBe('#ffc800')
})

test('the theme can be changed from the keyboard', async ({ page }) => {
  await page.goto('/settings')
  await page.getByLabel('Electric Yellow').focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByLabel('Poké Ball Red')).toBeChecked()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('red')
})

test('every theme passes the contrast and accessibility scan', async ({ page }) => {
  test.setTimeout(120_000) // 4 themes x 3 pages, each waiting for animations to settle
  for (const theme of ['yellow', 'red', 'blue', 'magenta']) {
    await page.goto('/')
    await page.evaluate((t) => localStorage.setItem('pack-vault:theme', t), theme)
    for (const path of ['/', '/packs', '/settings']) {
      await page.goto(path)
      await settle(page)
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      const found = result.violations.flatMap((v) => v.nodes.map((n) => `${v.id} @ ${path} (${theme}): ${n.target.join(' ')} — ${(n.any[0]?.message ?? n.html).slice(0, 170)}`))
      expect(found).toEqual([])
    }
  }
})

for (const [name, size] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport: size })

    test('pages fit the screen and pass the accessibility scan', async ({ page }) => {
      await openPack(page, 'me6', 768)
      await page.goto('/binders')
      await page.getByRole('button', { name: 'New binder' }).click()
      await page.getByLabel('Name').fill('A11y')
      await page.getByRole('button', { name: 'Create binder' }).click()
      const binderUrl = page.url()
      for (const path of ['/', '/packs', '/open/me6', '/collection', '/binders', binderUrl, '/stats', '/settings']) {
        await page.goto(path)
        await settle(page)
        await noSidewaysScroll(page)
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        // Report which element failed and why, so a flaky run can be diagnosed from its output.
        const found = result.violations.flatMap((v) => v.nodes.map((n) => `${v.id} @ ${path}: ${n.target.join(' ')} — ${(n.any[0]?.message ?? n.html).slice(0, 160)}`))
        expect(found).toEqual([])
      }
    })

    test('every button and link is at least 44px tall', async ({ page }) => {
      for (const path of ['/', '/packs', '/collection', '/binders', '/settings']) {
        await page.goto(path)
        const small = await page.evaluate(() =>
          [...document.querySelectorAll('button, a, select, input:not([type=checkbox])')]
            .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44 && !e.closest('.sr-only') && !e.classList.contains('sr-only') })
            .map((e) => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)),
        )
        expect(small, path).toEqual([])
      }
    })
  })
}
