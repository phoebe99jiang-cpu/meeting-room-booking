import { chromium, type Page } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const url = pathToFileURL(resolve(process.argv[2] ?? 'dist/index.html')).href
const browser = await chromium.launch({ channel: 'chrome' })
const errors: string[] = []
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 940 } })
  const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
  const cell = (page: Page, n: number) => page.locator('.track').nth(1).locator('.slot').nth(n)
  async function open() {
    const p = await context.newPage()
    p.setDefaultTimeout(5000)
    p.on('pageerror', (err) => errors.push(err.message))
    // Freeze the KL clock at 14:10. The next day's Skyline row starts with five free slots.
    await p.clock.setFixedTime(new Date('2026-12-21T06:10:00Z'))
    await p.goto(url)
    await p.locator('.track').first().waitFor()
    assert.equal(await p.locator('.slot.expired').count(), 66)
    await button(p, 'Next day').click()
    return p
  }
  const a = await open()
  await cell(a, 0).click()
  await cell(a, 4).click()
  assert.match(await a.getByRole('status').innerText(), /limited to 2 hours/)
  assert.equal(await a.locator('.slot[aria-pressed=true]').count(), 1)
  await cell(a, 3).click()
  await button(a, 'Book').click()
  assert.equal(await a.locator('form select').last().inputValue(), '4')
  await a.locator('input[placeholder]').fill('Design walkthrough')
  await a.locator('input[type=number]').fill('15')
  assert.ok(await button(a, 'Confirm booking').isDisabled())
  await a.locator('input[type=number]').fill('2')
  const b = await open()
  await button(b, 'Switch demo user').click()
  await button(b, 'Alex Tan').click()
  await cell(b, 0).click()
  await button(b, 'Book').click()
  await b.locator('input[placeholder]').fill('Clashing meeting')
  await button(a, 'Confirm booking').click()
  await a.locator('.event.mine').waitFor()
  await b.getByRole('alert').waitFor()
  assert.ok(await button(b, 'Confirm booking').isDisabled())
  await b.close()
  await a.reload()
  await button(a, 'My bookings').click()
  await a.locator('.record').click()
  await button(a, 'Edit booking').click()
  await a.locator('input[placeholder]').fill('Revised title')
  await button(a, 'Save changes').click()
  await a.getByText('Revised title').click()
  await button(a, 'Cancel booking').click()
  await button(a, 'Confirm cancellation').click()
  await a.getByText('No upcoming bookings').waitFor()
  await a.locator('.language').click()
  await button(a, '查看日程').click()
  await a.locator('.track').first().waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Passed selection, duration, capacity, two-tab conflict, editing, cancellation and locale checks.',
  )
} finally {
  await browser.close()
}
