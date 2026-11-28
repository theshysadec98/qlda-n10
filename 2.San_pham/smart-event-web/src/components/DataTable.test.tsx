import { createColumnHelper } from '@tanstack/react-table'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataTable } from '@/components/DataTable'
import { renderWithProviders } from '@/test/render'

interface Row {
  name: string
  city: string
}

const col = createColumnHelper<Row>()
const columns = [
  col.accessor('name', { header: 'Họ tên' }),
  col.accessor('city', { header: 'Thành phố' }),
]

const rows: Row[] = Array.from({ length: 25 }, (_, i) => ({
  name: `Khách ${String(i + 1).padStart(2, '0')}`,
  city: i === 0 ? 'Hà Nội' : 'Đà Nẵng',
}))

const bodyRows = () => screen.getAllByRole('row').slice(1)

describe('DataTable', () => {
  it('shows 10 rows per page with Vietnamese pagination', async () => {
    renderWithProviders(<DataTable columns={columns} data={rows} />)
    expect(bodyRows()).toHaveLength(10)
    expect(screen.getByText('Hiển thị 1–10 / 25 dòng')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    expect(screen.getByText('Hiển thị 11–20 / 25 dòng')).toBeInTheDocument()
  })

  it('searches without diacritics', async () => {
    renderWithProviders(<DataTable columns={columns} data={rows} searchPlaceholder="Tìm khách" />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Tìm khách' }), 'ha noi')
    expect(bodyRows()).toHaveLength(1)
    expect(within(bodyRows()[0]!).getByText('Khách 01')).toBeInTheDocument()
  })

  it('sorts when a header is clicked', async () => {
    renderWithProviders(<DataTable columns={columns} data={rows} />)
    await userEvent.click(screen.getByRole('button', { name: 'Họ tên' }))
    await userEvent.click(screen.getByRole('button', { name: 'Họ tên' }))
    expect(within(bodyRows()[0]!).getByText('Khách 25')).toBeInTheDocument()
  })

  it('shows the empty state without data and when nothing matches', async () => {
    const { unmount } = renderWithProviders(
      <DataTable columns={columns} data={[]} emptyTitle="Chưa có khách" />,
    )
    expect(screen.getByText('Chưa có khách')).toBeInTheDocument()
    unmount()

    renderWithProviders(<DataTable columns={columns} data={rows} />)
    await userEvent.type(screen.getByRole('searchbox'), 'không tồn tại')
    expect(screen.getByText('Không tìm thấy kết quả phù hợp')).toBeInTheDocument()
  })

  it('calls rowProps once per row and lets onRowClick win over a rowProps onClick', async () => {
    const onRowClick = vi.fn()
    const strayClick = vi.fn()
    const rowProps = vi.fn((row: Row) => ({ onClick: strayClick, 'data-city': row.city }))
    renderWithProviders(
      <DataTable columns={columns} data={rows.slice(0, 3)} onRowClick={onRowClick} rowProps={rowProps} />,
    )
    expect(rowProps).toHaveBeenCalledTimes(3)
    await userEvent.click(bodyRows()[0]!)
    expect(onRowClick).toHaveBeenCalledWith(rows[0])
    expect(strayClick).not.toHaveBeenCalled()
    expect(bodyRows()[0]).toHaveAttribute('data-city', 'Hà Nội')
  })
})
