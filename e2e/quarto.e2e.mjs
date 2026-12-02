import { expect, test } from '@playwright/test'

test('На маленьком экране правила можно закрыть, а кнопка режима помещается в одну строку', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 360 })
  await page.goto('/')
  await page.getByRole('button', { name: /Правила/i }).click()
  const close = page.getByRole('button', { name: /Закрыть/i })
  await expect(close).toBeInViewport({ ratio: 1 })
  await close.click()

  await page.getByRole('button', { name: /Новая игра/i }).click()
  const local = page.getByRole('button', { name: /На одном экране/i })
  await expect(local).toBeInViewport({ ratio: 1 })
  expect(await local.evaluate(button => {
    const text = document.createRange()
    text.selectNodeContents(button)
    const lines = new Set(Array.from(text.getClientRects(), rect => rect.top))
    return lines.size
  })).toBe(1)
})

test('Передача, установка и победная линия отражаются на поле и в журнале', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Новая игра/i }).click()
  await page.getByRole('button', { name: /На одном экране/i }).click()
  await page.getByRole('button', { name: /Начать бой/i }).click()

  for (let index = 0; index < 4; index++) {
    const piece = page.locator('.tray-slot').nth(index)
    const target = page.getByRole('button', { name: 'A' + (index + 1), exact: true })
    await piece.hover()
    await expect(page.locator('.legend-active')).toHaveCount(4)
    await piece.click()
    await target.hover()
    await expect(target.locator('.piece-preview')).toBeVisible()
    await target.click()
  }

  await expect(page.locator('.win-cell')).toHaveCount(4)
  const entries = page.getByRole('log', { name: /Лог/i }).locator('.chat-msg')
  await expect(entries.nth(-2)).toContainText('ставит в')
  await expect(entries.nth(-2)).toContainText('A4')
  await expect(entries.last()).toContainText('Победа')
  await expect(page.getByRole('heading', { name: /Победа/i })).toBeVisible()
})
