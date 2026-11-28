/** Demo steps 3–6: check-in, live monitoring + AI, partner portals, feedback/budget/admin. */
import {
  DESKTOP,
  MOBILE,
  assertNoHorizontalOverflow,
  assertStatsNotTruncated,
  expectVisible,
  fail,
  log,
  loginAs,
  open,
  selectEvent,
  shot,
  step,
  text,
} from './harness.mjs'
import { DEMO_TICKET } from './steps-setup.mjs'

const IOT_OVERLOAD_TIMEOUT_MS = 60_000
const MAIN_EVENT = 'Vietnam Tech Summit 2026'

/** Reads the staff screen counter "Đã check-in X / Y". */
async function readCheckInCounter(page) {
  const counter = page.getByText(/^Đã check-in \d+ \/ \d+$/)
  await expectVisible(counter, 'the check-in counter')
  const match = /(\d+) \/ (\d+)/.exec((await counter.first().textContent()) ?? '')
  if (!match) fail('unreadable check-in counter')
  return { checkedIn: Number(match[1]), total: Number(match[2]) }
}

/** Staff check-in by code (ok, then duplicate) and NFC. Resolves to the final "X/Y" count for step 4. */
export async function staffChecksIn(page) {
  let count = ''
  await step('3. Nhân sự check-in bằng mã vé và NFC', async () => {
    await loginAs(page, 'Nhân sự / TNV', 'Phạm Minh Khôi')
    await open(page, '/checkin')
    await expectVisible(
      text(page, /Không truy cập được camera/),
      'the no-camera notice (headless has no camera)',
    )
    await page.getByRole('tab', { name: 'Nhập mã' }).click()
    const code = page.getByLabel('Mã vé')
    const submit = page.getByRole('button', { name: 'Check-in', exact: true })
    const result = page.getByTestId('checkin-result')
    const before = await readCheckInCounter(page)
    await code.fill(DEMO_TICKET)
    await submit.click()
    await expectVisible(
      result.filter({ hasText: 'Check-in thành công' }),
      `a successful check-in of ${DEMO_TICKET}`,
    )
    await expectVisible(
      result.filter({ hasText: 'Lê Hoàng Anh' }),
      'the attendee name on the result',
    )
    await expectVisible(
      text(page, `Đã check-in ${before.checkedIn + 1} / ${before.total}`),
      'the counter incremented by the check-in',
    )
    await shot(page, '07-checkin-ok')

    await code.fill(DEMO_TICKET)
    await submit.click()
    await expectVisible(
      result.and(page.locator('[data-result="fail"]')).filter({ hasText: /Đã check-in lúc/ }),
      'the "already checked in" result',
    )
    await shot(page, '08-checkin-dup')

    await page.getByRole('tab', { name: 'Chạm NFC' }).click()
    await page.getByRole('button', { name: 'Chạm thẻ' }).click()
    await expectVisible(result, 'a result after the simulated NFC tap')
    await page.waitForTimeout(500)
    const after = await readCheckInCounter(page)
    count = `${after.checkedIn}/${after.total}`

    await page.setViewportSize(MOBILE)
    await page.reload()
    await page.getByRole('tab', { name: 'Nhập mã' }).click()
    await expectVisible(page.getByLabel('Mã vé'), 'the code input on mobile')
    await assertNoHorizontalOverflow(page, 'Check-in')
    await shot(page, '16-mobile-checkin')
    await page.setViewportSize(DESKTOP)
  })
  return count
}

/** `checkInCount` is the "X/Y" figure the staff screen showed at the end of step 3. */
export function organizerMonitors(page, checkInCount) {
  return step('4. Ban tổ chức theo dõi check-in, IoT và AI', async () => {
    await loginAs(page, 'Ban tổ chức', 'Nguyễn Thu Hà')
    await expectVisible(
      text(page, checkInCount),
      `the dashboard check-in count including the new check-ins (${checkInCount})`,
    )
    await open(page, '/iot')
    const iotStart = Date.now()
    await expectVisible(
      page.getByText('Quá tải', { exact: true }),
      'a zone reaching "Quá tải" (live IoT simulator)',
      IOT_OVERLOAD_TIMEOUT_MS,
    )
    log(`IoT over-capacity alert after ${Math.round((Date.now() - iotStart) / 1000)} s`)
    await shot(page, '09-iot-map')

    await open(page, '/analytics')
    await expectVisible(text(page, 'AI gợi ý phân bổ nhân sự'), 'the AI staffing suggestions')
    await page.getByRole('button', { name: 'Có bao nhiêu người đã check-in?' }).click()
    await expectVisible(
      page.getByRole('log', { name: 'Cuộc trò chuyện với trợ lý AI' }).getByText(checkInCount),
      'the AI assistant answer with the check-in count',
    )
    // Frame the AI section: forecast + staffing suggestions at the top, the assistant below.
    await page.getByText('AI dự báo lượng khách').evaluate((el) => {
      el.scrollIntoView({ block: 'start' })
      window.scrollBy(0, -96)
    })
    await shot(page, '14-analytics-ai')
  })
}

export function partnersUpdate(page) {
  return step('5. Nhà tài trợ và nhà cung cấp', async () => {
    await loginAs(page, 'Nhà tài trợ', 'Đặng Quang Huy')
    await open(page, '/sponsors')
    await expectVisible(text(page, 'Lượt ghé gian hàng'), 'the booth visits chart')
    await shot(page, '11-sponsor-portal')

    await loginAs(page, 'Nhà cung cấp', 'Vũ Thanh Tùng')
    await open(page, '/vendors')
    await page
      .getByRole('button', { name: /^Cập nhật trạng thái / })
      .first()
      .click()
    await expectVisible(
      text(page, 'Đã cập nhật trạng thái giao hàng'),
      'the delivery status update toast',
    )
    await shot(page, '12-vendor-portal')
  })
}

export function feedbackAndWrapUp(page) {
  return step('6. Đánh giá, NPS, AI tóm tắt và ngân sách', async () => {
    // A fresh login scopes the session to the main event, so the feedback goes to Vietnam Tech Summit 2026.
    await loginAs(page, 'Người tham dự', 'Lê Hoàng Anh')
    await open(page, '/feedback')
    await expectVisible(
      page.getByRole('combobox', { name: 'Chọn sự kiện' }).filter({ hasText: MAIN_EVENT }),
      `feedback scoped to ${MAIN_EVENT}`,
    )
    await page
      .getByRole('radiogroup', { name: 'Điểm NPS' })
      .getByRole('radio', { name: '9', exact: true })
      .click()
    await page
      .getByRole('radiogroup', { name: 'Đánh giá chung' })
      .getByRole('radio', { name: '5 sao' })
      .click()
    await page.getByLabel(/Nhận xét/).fill('Check-in nhanh, nội dung hội thảo rất hữu ích.')
    await page.getByRole('button', { name: 'Gửi đánh giá' }).click()
    await expectVisible(text(page, 'Cảm ơn bạn đã đánh giá!'), 'the feedback thank-you toast')

    // Results are shown for the ended event, which carries the seeded survey data.
    await loginAs(page, 'Ban tổ chức', 'Nguyễn Thu Hà')
    await open(page, '/feedback')
    await selectEvent(page, 'Lễ hội Âm nhạc Mùa Thu 2026')
    await expectVisible(text(page, /NPS/), 'the NPS result')
    await expectVisible(text(page, /tóm tắt/i), 'the AI summary')
    await shot(page, '13-feedback-ai')

    await selectEvent(page, MAIN_EVENT)
    await open(page, '/budget')
    await expectVisible(text(page, 'Cân đối thu chi'), 'the income/expense balance')
    await assertStatsNotTruncated(page, 'Ngân sách')
    await shot(page, '10-budget')

    await loginAs(page, 'Quản trị hệ thống', 'Trần Quốc Bảo')
    await open(page, '/admin')
    await page.getByRole('tab', { name: 'Phân quyền' }).click()
    const matrix = page.getByRole('table', { name: 'Ma trận phân quyền' })
    await expectVisible(matrix, 'the permission matrix')
    const fits = await matrix.evaluate(
      (table) => table.scrollWidth <= (table.parentElement?.clientWidth ?? 0),
    )
    if (!fits) fail(`the permission matrix needs horizontal scrolling at ${DESKTOP.width}px`)
    await shot(page, '15-admin-permissions')
  })
}
