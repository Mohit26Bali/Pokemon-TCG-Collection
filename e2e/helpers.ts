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
