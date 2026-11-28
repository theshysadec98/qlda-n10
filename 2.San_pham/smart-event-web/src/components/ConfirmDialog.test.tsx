import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { renderWithProviders } from '@/test/render'

function setup(onConfirm: () => void | Promise<void>) {
  const onOpenChange = vi.fn()
  renderWithProviders(
    <ConfirmDialog open onOpenChange={onOpenChange} title="Xóa mục?" onConfirm={onConfirm} />,
  )
  return onOpenChange
}

describe('ConfirmDialog', () => {
  it('closes after a successful confirm', async () => {
    const onOpenChange = setup(() => Promise.resolve())
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('shows the error toast and stays open when onConfirm rejects', async () => {
    const onOpenChange = setup(() => Promise.reject(new Error('Không thể xóa mục này')))
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))
    expect(await screen.findByText('Không thể xóa mục này')).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeEnabled()
  })
})
