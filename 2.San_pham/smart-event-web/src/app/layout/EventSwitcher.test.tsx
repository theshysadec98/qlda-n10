import { screen, waitFor } from '@testing-library/react'
import { EventSwitcher } from '@/app/layout/EventSwitcher'
import { DEFAULT_EVENT_ID, useSession } from '@/stores/session'
import { demoUser } from '@/test/fixtures'
import { renderWithProviders } from '@/test/render'

describe('EventSwitcher', () => {
  it('resets an unknown session event to the default event', async () => {
    renderWithProviders(<EventSwitcher />, { user: demoUser('organizer'), eventId: 'e-gone' })
    await waitFor(() => expect(useSession.getState().eventId).toBe(DEFAULT_EVENT_ID))
  })

  it('keeps a known event', async () => {
    renderWithProviders(<EventSwitcher />, { user: demoUser('organizer'), eventId: 'e2' })
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Chọn sự kiện' })).toBeEnabled())
    expect(useSession.getState().eventId).toBe('e2')
  })
})
