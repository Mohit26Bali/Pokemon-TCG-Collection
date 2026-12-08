import { expect, type Page } from '@playwright/test'

/** Opens a pack from a fixed seed (dev-only) and clicks through to the summary. */
export async function openPack(page: Page, setId: string, seed: number) {
  await page.goto(`/open/${setId}?seed=${seed}`)
  await page.getByRole('button', { name: 'Open pack' }).click()
  await page.getByRole('button', { name: 'Reveal', exact: true }).waitFor({ timeout: 30000 })
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Reveal', exact: true }).click()
    await page.waitForTimeout(650)
    await page.getByRole('button', { name: i < 4 ? 'Next card' : 'See summary', exact: true }).click()
  }
  await expect(page.getByRole('heading', { name: 'Your pull' })).toBeVisible()
}

export async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
}

/**
 * Waits until every finite animation and transition on the page has finished. Entrance animations fade
 * text in, and a colour-contrast scan taken mid-fade measures a half-transparent colour. Endless
 * decorative loops (floating, twinkling) are left running: they only move things, not fade text.
 */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)))
  })
}
