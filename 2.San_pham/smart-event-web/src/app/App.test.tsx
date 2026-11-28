import { render, screen } from '@testing-library/react'
import { App } from '@/app/App'
import { useSession } from '@/stores/session'

describe('App', () => {
  it('opens the demo login with one card per role when logged out', async () => {
    useSession.setState({ user: null })
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Đăng nhập demo' })).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: /Đăng nhập với/ })).toHaveLength(6)
  })
})
