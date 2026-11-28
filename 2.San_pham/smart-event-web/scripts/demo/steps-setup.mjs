/** Demo steps 0–2: login screen, organizer planning, attendee purchase + personal schedule. */
import {
  DESKTOP,
  MOBILE,
  assertNoHorizontalOverflow,
  assertStatsNotTruncated,
  expectVisible,
  loginAs,
  open,
  selectEvent,
  shot,
  step,
  text,
} from './harness.mjs'

export const DEMO_TICKET = 'VTS-DEMO-01'
const ROLES = [
  'Quản trị hệ thống',
  'Ban tổ chức',
  'Nhân sự / TNV',
  'Người tham dự',
  'Nhà tài trợ',
  'Nhà cung cấp',
]

export function loginScreen(page) {
  return step('0. Đăng nhập', async () => {
    await open(page, '/login')
    await page.evaluate(() => localStorage.clear())
    await open(page, '/login')
    await expectVisible(text(page, 'Đăng nhập demo'), 'the login heading')
    for (const role of ROLES) {
      await expectVisible(
        page.getByRole('button', { name: new RegExp(`^${role}`) }),
        `the "${role}" login card`,
      )
    }
    await shot(page, '01-login')
  })
}

export function organizerPlans(page) {
  return step('1. Ban tổ chức lập kế hoạch sự kiện', async () => {
    await loginAs(page, 'Ban tổ chức', 'Nguyễn Thu Hà')
    await expectVisible(text(page, 'Xin chào, Nguyễn Thu Hà'), 'the organizer greeting')
    await expectVisible(text(page, 'Vé đã bán'), 'the "Vé đã bán" stat')
    await assertStatsNotTruncated(page, 'Tổng quan')
    await shot(page, '02-dashboard-organizer')

    // Create a new event with the wizard, then go back to the main demo event.
    await open(page, '/events/new')
    await page.getByLabel('Tên sự kiện').fill('Hội thảo Đổi mới Sáng tạo 2027')
    await page.getByLabel('Địa điểm').fill('Trung tâm Hội nghị Ánh Dương, Đà Nẵng')
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await page.getByLabel('Sức chứa (người)').fill('600')
    await page.getByLabel('Bắt đầu').fill('2027-03-15T08:00')
    await page.getByLabel('Kết thúc').fill('2027-03-15T17:00')
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await page.getByRole('button', { name: 'Tạo sự kiện' }).click()
    await expectVisible(
      page.getByRole('heading', { name: 'Hội thảo Đổi mới Sáng tạo 2027' }),
      'the new event detail page',
    )
    await selectEvent(page, 'Vietnam Tech Summit 2026')

    await open(page, '/events/e1?tab=tasks')
    await expectVisible(
      page.getByRole('heading', { name: 'Vietnam Tech Summit 2026' }),
      'the e1 detail heading',
    )
    await expectVisible(
      page.getByRole('tab', { name: 'Công việc', selected: true }),
      'the Kanban tab',
    )
    await shot(page, '03-events-kanban')

    await open(page, '/program')
    await expectVisible(
      text(page, 'Generative AI trong doanh nghiệp Việt Nam'),
      'a session in the agenda grid',
    )
    await shot(page, '04-program')
  })
}

export function attendeeBuysTicket(page) {
  return step('2. Người tham dự mua vé, nhận QR, thêm phiên AI gợi ý', async () => {
    await loginAs(page, 'Người tham dự', 'Lê Hoàng Anh')
    await open(page, '/tickets')
    await page.getByRole('button', { name: 'Tăng số lượng Standard' }).click()
    await page.getByLabel('Mã giảm giá').fill('TECH20')
    await expectVisible(text(page, 'Đã áp dụng mã TECH20: giảm 20%'), 'the TECH20 discount applied')
    await expectVisible(text(page, 'Tạm tính (1 vé)'), 'the order subtotal for 1 ticket')
    await shot(page, '05-tickets-buy')

    await page.getByRole('button', { name: 'Thanh toán (mô phỏng)' }).click()
    await expectVisible(
      text(page, /Thanh toán \(mô phỏng\) thành công: 1 vé/),
      'the payment success toast',
    )
    await page.getByRole('tab', { name: /^Vé của tôi/ }).click()
    await expectVisible(
      page.getByRole('tab', { name: 'Vé của tôi (2)' }),
      '2 tickets in "Vé của tôi"',
    )
    await expectVisible(text(page, DEMO_TICKET), `the demo ticket ${DEMO_TICKET}`)
    await expectVisible(
      page.getByRole('img', { name: `Mã QR của vé ${DEMO_TICKET}` }),
      'the demo ticket QR code',
    )
    await shot(page, '06-my-ticket-qr')

    await page.setViewportSize(MOBILE)
    await page.reload()
    await expectVisible(text(page, DEMO_TICKET), `the demo ticket ${DEMO_TICKET} on mobile`)
    await assertNoHorizontalOverflow(page, '"Vé của tôi"')
    await shot(page, '17-mobile-ticket')
    await open(page, '/program')
    await expectVisible(text(page, /Trùng giờ với:/), 'a schedule clash notice in the session list')
    await assertNoHorizontalOverflow(page, '"Chương trình" (with clash notices)')
    await page.setViewportSize(DESKTOP)

    await expectVisible(
      page.getByRole('tab', { name: 'Lịch của tôi (2)' }),
      '2 sessions in "Lịch của tôi"',
    )
    await page.getByRole('button', { name: 'Thêm vào lịch' }).first().click()
    await expectVisible(
      page.getByRole('tab', { name: 'Lịch của tôi (3)' }),
      'the AI-suggested session added to "Lịch của tôi"',
    )
  })
}
