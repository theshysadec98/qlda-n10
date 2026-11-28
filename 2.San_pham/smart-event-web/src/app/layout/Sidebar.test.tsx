import { screen, within } from '@testing-library/react'
import { Sidebar } from '@/app/layout/Sidebar'
import { demoUser } from '@/test/fixtures'
import { renderWithProviders } from '@/test/render'

describe('Sidebar', () => {
  it('shows only Dashboard, Tài trợ and Phân tích to a sponsor', () => {
    renderWithProviders(<Sidebar />, { user: demoUser('sponsor') })
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Tổng quan', 'Tài trợ', 'Phân tích & AI'])
  })

  it('marks the current module as active', () => {
    renderWithProviders(<Sidebar />, { user: demoUser('sponsor'), route: '/sponsors' })
    expect(screen.getByRole('link', { name: 'Tài trợ' })).toHaveAttribute('aria-current', 'page')
  })
})
