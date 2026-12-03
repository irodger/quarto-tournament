import { expect, test } from '@playwright/test'

const initial = {
  chapter: 0, streak: 0, victories: 0, losses: 0, draws: 0,
  training: 0, openingVersion: 2, puzzle: 'open', defense: 0, record: 0,
}

async function seedCampaign(page, progress) {
  await page.addInitScript(value => {
    if (!localStorage.getItem('quarto-campaign-v1')) localStorage.setItem('quarto-campaign-v1', JSON.stringify(value))
  }, progress)
}

async function openCampaign(page) {
  await page.goto('/')
  await page.getByRole('button', { name: /Новая игра/i }).click()
  await page.getByRole('button', { name: /^Кампания$/i }).click()
}

test('Opening levels persist, retry unsafe gifts, and resume at the next level after reload', async ({ page }) => {
  await seedCampaign(page, initial)
  await openCampaign(page)
  await expect(page.getByRole('heading', { name: /Кампания · Шторм/i })).toBeVisible()
  await page.getByRole('button', { name: 'Начать' }).click()
  await expect(page.getByRole('heading', { name: /Уровень 1 — Собрать линию/i })).toBeVisible()
  await expect(page.locator('.campaign-objective')).toContainText('Победить за 1 ход')

  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await expect(page.locator('.campaign-speech-full')).toHaveText('Так поставить можно, но этот ход не даёт победы. Присмотрись к диагоналям.')
  await expect(page.getByRole('button', { name: 'A1', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'C2', exact: true }).click()
  await expect(page.getByText('QUARTO!', { exact: true })).toBeVisible()
  await expect(page.locator('.win-cell')).toHaveCount(4)

  const result = page.locator('dialog.campaign-short-result')
  await expect(result).toBeVisible({ timeout: 8000 })
  await expect(result.getByRole('heading')).toHaveCSS('font-size', '14px')
  await expect(result.getByRole('button')).toHaveCount(1)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quarto-campaign-v1')).training)).toBe(1)
  await result.getByRole('button', { name: 'Дальше' }).click()
  await expect(page.getByRole('heading', { name: /Уровень 2 — Передать фигуру/i })).toBeVisible()

  await page.getByRole('button', { name: 'Зелёный, Высокая, Круглая, С отверстием', exact: true }).click()
  await expect(result).toBeVisible({ timeout: 8000 })
  await expect(result).toContainText('Опасная передача')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quarto-campaign-v1')).training)).toBe(1)
  await result.getByRole('button', { name: 'Переиграть ход' }).click()
  await expect(page.locator('.phase-text').first()).toHaveText('Выбери фигуру сопернику.')
  await expect(page.getByRole('button', { name: 'A4', exact: true })).toBeDisabled()

  await page.reload()
  await openCampaign(page)
  const map = page.locator('.campaign-screen')
  await expect(map.getByRole('listitem').filter({ hasText: 'Собрать линию' })).toContainText('✓')
  await expect(map.locator('[aria-current="step"]')).toContainText('Передать фигуру')
  await expect(map.getByRole('button', { name: 'Продолжить' })).toBeVisible()
  await map.getByRole('button', { name: 'Продолжить' }).click()
  await expect(page.getByRole('heading', { name: /Уровень 2 — Передать фигуру/i })).toBeVisible()
  await page.getByRole('button', { name: 'Зелёный, Высокая, Круглая, Без отверстия', exact: true }).click()
  await expect(result).toBeVisible({ timeout: 8000 })
  await expect(result).toContainText('Ты снял угрозу в A4 уже выбором переданной фигуры.')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quarto-campaign-v1')).training)).toBe(2)
  await result.getByRole('button', { name: 'Дальше' }).click()
  await expect(page.getByRole('heading', { name: /Уровень 3 — Маг/i })).toBeVisible()

  await page.reload()
  await openCampaign(page)
  await expect(page.locator('.campaign-chapters [aria-current="step"]')).toContainText('Маг')
})

test('A missed bonus attempt shows the result screen, persists, and returns to the map', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00.000Z') })
  await seedCampaign(page, { ...initial, chapter: 1, training: 2, victories: 1 })
  await openCampaign(page)
  await page.getByRole('button', { name: /Бонусная головоломка/i }).click()
  await expect(page.getByRole('heading', { name: /Бонусная головоломка/i })).toBeVisible()
  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await expect(page.getByText('Попытка завершена', { exact: true })).toBeVisible()

  const result = page.locator('dialog.campaign-short-result')
  await expect(result).not.toBeVisible()
  await page.clock.fastForward(2000)
  await expect(result).not.toBeVisible()
  await page.clock.fastForward(1200)
  await expect(result).toBeVisible({ timeout: 8000 })
  await expect(result.getByRole('heading', { name: 'Попытка завершена' })).toBeVisible()
  await expect(result).toContainText('Победный ход — D2')
  await expect(result.getByRole('button')).toHaveCount(1)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quarto-campaign-v1')).puzzle)).toBe('missed')
  await result.getByRole('button', { name: 'Дальше' }).click()
  await page.getByText('Статистика', { exact: true }).click()
  await expect(page.locator('.campaign-details[open]')).toContainText('Попытка решить головоломку потрачена')
  await expect(page.getByRole('button', { name: /Бонусная головоломка/i })).toHaveCount(0)
})

test('Clock counts down across player and Mage turns, then records timeout', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00.000Z') })
  await seedCampaign(page, { ...initial, chapter: 1, training: 2, victories: 1 })
  await openCampaign(page)
  await page.getByRole('button', { name: 'Продолжить' }).click()
  const timer = page.getByRole('timer')
  const phase = page.locator('.phase-text').first()
  const seconds = async () => Number((await timer.textContent()).match(/\d+/)[0])
  await expect(page.getByRole('heading', { name: /Уровень 4 — Часовой/i })).toBeVisible()
  let previousSeconds = await seconds()

  await page.clock.fastForward(1200)
  let currentSeconds = await seconds()
  expect(currentSeconds).toBeLessThan(previousSeconds)
  previousSeconds = currentSeconds
  await page.locator('.tray-slot:not(:disabled)').first().click()
  await expect(phase).toHaveText('Часовой ставит фигуру на поле.')
  await page.clock.fastForward(1100)
  await expect(phase).toHaveText('Поставь фигуру на поле.')
  currentSeconds = await seconds()
  expect(currentSeconds).toBeLessThan(previousSeconds)
  previousSeconds = currentSeconds

  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await expect(phase).toHaveText('Выбери фигуру сопернику.')
  await page.getByRole('button', { name: 'Зелёный, Высокая, Круглая, Без отверстия', exact: true }).click()
  await expect(phase).toHaveText('Часовой ставит фигуру на поле.')
  await page.clock.fastForward(1100)
  await expect(phase).toHaveText('Поставь фигуру на поле.')
  currentSeconds = await seconds()
  expect(currentSeconds).toBeLessThan(previousSeconds)

  const now = await page.evaluate(() => Date.now())
  await page.clock.setFixedTime(new Date(now + 61000))
  await page.clock.fastForward(250)
  const result = page.getByRole('dialog', { name: 'Время вышло' })
  await expect(result).toBeVisible({ timeout: 5000 })
  await expect(result).toContainText('Время вышло')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quarto-campaign-v1')).losses)).toBe(1)
})

test('The unlocked tower map and board identify the active challenger', async ({ page }) => {
  await seedCampaign(page, { ...initial, chapter: 4, training: 2, victories: 5, defense: 0 })
  await openCampaign(page)
  const map = page.locator('.campaign-screen')
  await expect(map).toContainText('Защита башни · Претендент Маг')
  await expect(map.getByRole('button', { name: /Защищать башню/i })).toBeVisible()
  await map.getByRole('button', { name: /Защищать башню/i }).click()
  await expect(page.getByRole('heading', { name: /Защита башни — Маг/i })).toBeVisible()
  await expect(page.locator('.campaign-objective')).toContainText('Защита башни. Побеждай претендентов подряд.')
  await expect(page.locator('[role=timer]')).toHaveCount(0)
})

test('Optional practice preserves the campaign route and rewinds an unsafe placement', async ({ page }) => {
  await page.clock.install()
  await seedCampaign(page, { ...initial, training: 2 })
  await openCampaign(page)
  await page.getByText('Практика', { exact: true }).click()
  await page.getByRole('button', { name: 'Оставь себе выход' }).click()
  await page.getByRole('button', { name: 'B3', exact: true }).click()
  await page.locator('.tray-slot').nth(6).click()
  await page.clock.runFor(3600)
  const result = page.getByRole('dialog', { name: 'Оставь себе выход' })
  await expect(result).toContainText('любая передача давала мне победу')
  await result.getByRole('button', { name: 'Переиграть ход' }).click()
  await expect(page.getByRole('button', { name: 'B3', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await page.locator('.tray-slot').nth(6).click()
  await page.clock.runFor(3600)
  await expect(result).toContainText('осталась безопасная передача')
  await result.getByRole('button', { name: 'Дальше' }).click()
  await expect(page.locator('[aria-current="step"]')).toContainText('Маг')
  await page.getByText('Практика', { exact: true }).click()
  await page.getByRole('button', { name: 'Первая партия с Магом' }).click()
  await expect(page.getByRole('heading', { name: 'Первая партия с Магом' })).toBeVisible()
  await expect(page.locator('.board .cell .piece:not(.piece-preview)')).toHaveCount(0)
})
