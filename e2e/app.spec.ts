import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { noSidewaysScroll, openPack } from './helpers'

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
  await expect(page.locator('[data-stat=sets] [data-shown]')).toHaveText('129')
  await expect(page.locator('[data-stat=cards] [data-shown]')).toHaveText('18,647')
  await expect(page.locator('[data-stat=sets]')).toContainText('129 booster sets')

  await page.getByRole('link', { name: 'Open a pack' }).first().click()
  await expect(page).toHaveURL(/\/packs$/)
  await expect(page.getByRole('link', { name: /Delta Reign/ })).toBeVisible()
  expect(await page.locator('main section a').count()).toBe(129)
  expect(fetched).toEqual([])
})

test('home page: reduced motion shows everything without animating', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  await page.goto('/')
  // Scroll-reveal content is visible at once, and the numbers show their final value immediately.
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How it works' })).toHaveCSS('opacity', '1')
  await expect(page.locator('[data-stat=sets] [data-shown]')).toHaveText('129')
  expect(await page.locator('.hero-word').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
  await context.close()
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
  await openPack(page, 'me6', 6)
  await expect(page.getByText('Special Illustration', { exact: true }).first()).toBeVisible()
  await page.getByRole('link', { name: 'View collection' }).click()
  await expect(page.getByText('5 of 141 collected')).toBeVisible()
  await page.getByRole('link', { name: 'Stats' }).first().click()
  await expect(page.getByText('Packs opened').locator('..')).toContainText('1')
  await expect(page.getByText('Cards owned').locator('..')).toContainText('5')
})

test('a plain pack can have no rare cards at all', async ({ page }) => {
  await openPack(page, 'me6', 3)
  await expect(page.getByText(/Rare/)).toHaveCount(0)
})

test('duplicates are counted', async ({ page }) => {
  await openPack(page, 'me6', 6)
  await openPack(page, 'me6', 6)
  await page.goto('/collection')
  await expect(page.getByText('×2').first()).toBeVisible()
})

test('settings: effects toggle persists and reset clears everything', async ({ page }) => {
  await openPack(page, 'me6', 6)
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
  await openPack(page, 'me6', 6)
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

  await openPack(page, 'me6', 6)
  expect([...new Set(fetched)]).toEqual(['me6'])

  await page.goto('/stats')
  await expect(page.getByText('Best pull').locator('..')).toContainText('Raikou ex')
  expect([...new Set(fetched)]).toEqual(['me6'])
})

test('a binder can hold cards from different sets', async ({ page }) => {
  await openPack(page, 'me6', 6)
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
  expect(await accent()).toBe('#ffcb05')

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
  expect(await accent()).toBe('#ffcb05')
})

test('the theme can be changed from the keyboard', async ({ page }) => {
  await page.goto('/settings')
  await page.getByLabel('Electric Yellow').focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByLabel('Poké Ball Red')).toBeChecked()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('red')
})

test('every theme passes the contrast and accessibility scan', async ({ page }) => {
  for (const theme of ['yellow', 'red', 'blue', 'magenta']) {
    await page.goto('/')
    await page.evaluate((t) => localStorage.setItem('pack-vault:theme', t), theme)
    for (const path of ['/', '/packs', '/settings']) {
      await page.goto(path)
      await page.waitForTimeout(400)
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(result.violations.map((v) => `${v.id} @ ${path} (${theme})`)).toEqual([])
    }
  }
})

for (const [name, size] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport: size })

    test('pages fit the screen and pass the accessibility scan', async ({ page }) => {
      await openPack(page, 'me6', 6)
      await page.goto('/binders')
      await page.getByRole('button', { name: 'New binder' }).click()
      await page.getByLabel('Name').fill('A11y')
      await page.getByRole('button', { name: 'Create binder' }).click()
      const binderUrl = page.url()
      for (const path of ['/', '/packs', '/open/me6', '/collection', '/binders', binderUrl, '/stats', '/settings']) {
        await page.goto(path)
        await page.waitForTimeout(500)
        await noSidewaysScroll(page)
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        expect(result.violations.map((v) => `${v.id} @ ${path}`)).toEqual([])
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
