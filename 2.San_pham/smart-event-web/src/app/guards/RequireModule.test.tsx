import { screen } from '@testing-library/react'
import { demoUser } from '@/test/fixtures'
import { renderApp } from '@/test/render'

describe('route guards', () => {
  it('shows the forbidden page when a vendor opens /budget', async () => {
    renderApp({ route: '/budget', user: demoUser('vendor') })
    expect(
      await screen.findByRole('heading', { name: 'Không có quyền truy cập' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Ngân sách' })).not.toBeInTheDocument()
  })

  it('redirects a logged-out visitor of /dashboard to the login page', async () => {
    renderApp({ route: '/dashboard' })
    expect(await screen.findByRole('heading', { name: 'Đăng nhập demo' })).toBeInTheDocument()
  })

  it('lets a role open a module it may view', async () => {
    renderApp({ route: '/budget', user: demoUser('organizer') })
    expect(await screen.findByRole('heading', { name: 'Ngân sách' })).toBeInTheDocument()
  })
})
