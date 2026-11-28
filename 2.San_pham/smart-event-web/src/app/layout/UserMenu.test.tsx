import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UserMenu, canResetDemoData } from '@/app/layout/UserMenu'
import { demoUser } from '@/test/fixtures'
import { renderWithProviders } from '@/test/render'

describe('canResetDemoData', () => {
  it.each(['admin', 'organizer', 'staff', 'attendee', 'sponsor', 'vendor'] as const)(
    'mock mode: offered to %s (the data lives in the browser)',
    (role) => {
      // Given / Arrange: mock mode
      // When / Act
      const offered = canResetDemoData(role, 'mock')
      // Then / Assert
      expect(offered).toBe(true)
    },
  )

  it.each([
    ['admin', true],
    ['organizer', true],
    ['staff', false],
    ['attendee', false],
    ['sponsor', false],
    ['vendor', false],
  ] as const)('http mode: %s → %s (only roles allowed to POST /system/reset)', (role, expected) => {
    // Given / Arrange: http mode
    // When / Act
    const offered = canResetDemoData(role, 'http')
    // Then / Assert
    expect(offered).toBe(expected)
  })
})

describe('UserMenu', () => {
  it('mock mode: an attendee sees "Đặt lại dữ liệu demo" in the account menu', async () => {
    // Given / Arrange
    renderWithProviders(<UserMenu />, { user: demoUser('attendee') })
    // When / Act
    await userEvent.click(screen.getByRole('button', { name: 'Tài khoản' }))
    // Then / Assert
    expect(
      await screen.findByRole('menuitem', { name: /Đặt lại dữ liệu demo/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Đăng xuất/ })).toBeInTheDocument()
  })
})
