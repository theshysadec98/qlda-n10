import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DiscountCode, TicketType } from '@/domain'
import { formatDate, formatVnd } from '@/lib/domain/format'
import { usePurchase } from '../hooks'
import { lookupDiscount, maxPurchasable, quoteCart, remaining, saleStatus, toPurchaseItems, type SaleStatus } from '../lib'

const SALE_NOTE: Record<SaleStatus, string> = {
  open: '',
  upcoming: 'Chưa mở bán',
  closed: 'Đã đóng bán',
}

interface TicketRowProps {
  type: TicketType
  qty: number
  max: number
  status: SaleStatus
  onChange: (qty: number) => void
}

function TicketRow({ type, qty, max, status, onChange }: TicketRowProps) {
  const left = remaining(type)
  const note = left === 0 ? 'Hết vé' : SALE_NOTE[status] || `Còn ${left} vé`
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium">{type.name}</p>
        <p className="text-sm text-muted-foreground">
          {formatVnd(type.price)} · {note}
          {status === 'open' && ` · bán đến ${formatDate(type.salesEnd)}`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button type="button" variant="outline" size="icon" aria-label={`Giảm số lượng ${type.name}`} disabled={qty <= 0} onClick={() => onChange(qty - 1)}>
          <Minus />
        </Button>
        <span className="w-6 text-center tabular-nums" aria-label={`Số lượng ${type.name}`}>{qty}</span>
        <Button type="button" variant="outline" size="icon" aria-label={`Tăng số lượng ${type.name}`} disabled={qty >= max} onClick={() => onChange(qty + 1)}>
          <Plus />
        </Button>
      </div>
    </li>
  )
}

interface PurchasePanelProps {
  eventId: string
  attendeeId: string
  types: TicketType[]
  codes: DiscountCode[]
  /** Called after a successful (simulated) payment. */
  onPurchased: () => void
}

/** Choose ticket types and quantities, optionally a discount code, see the live total and pay (simulated). */
export function PurchasePanel({ eventId, attendeeId, types, codes, onPurchased }: PurchasePanelProps) {
  const [now] = useState(() => new Date())
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [codeInput, setCodeInput] = useState('')
  const purchase = usePurchase()
  const { discount, error: codeError } = lookupDiscount(codes, codeInput)
  const quote = quoteCart(types, quantities, discount)
  const canPay = quote.itemCount > 0 && !codeError && !purchase.isPending

  const changeQty = (id: string, qty: number) => {
    purchase.reset()
    setQuantities((q) => ({ ...q, [id]: qty }))
  }
  const pay = () =>
    purchase.mutate(
      { eventId, attendeeId, items: toPurchaseItems(quantities), ...(discount ? { discountCode: discount.code } : {}) },
      {
        onSuccess: () => {
          setQuantities({})
          setCodeInput('')
          onPurchased()
        },
      },
    )

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <Card>
        <CardContent>
          <ul className="divide-y" aria-label="Loại vé">
            {types.map((type) => (
              <TicketRow
                key={type.id}
                type={type}
                qty={quantities[type.id] ?? 0}
                max={maxPurchasable(type, now)}
                status={saleStatus(type, now)}
                onChange={(qty) => changeQty(type.id, qty)}
              />
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="discount-code">Mã giảm giá</Label>
            <Input id="discount-code" value={codeInput} onChange={(e) => {
                purchase.reset()
                setCodeInput(e.target.value)
              }} placeholder="Ví dụ: TECH20" autoComplete="off" aria-invalid={!!codeError} />
            {codeError && <p role="alert" className="text-sm text-destructive">{codeError}</p>}
            {discount && <p className="text-sm text-emerald-700">Đã áp dụng mã {discount.code}: giảm {discount.percent}%</p>}
          </div>
          <dl role="group" aria-label="Tóm tắt đơn hàng" className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Tạm tính ({quote.itemCount} vé)</dt><dd>{formatVnd(quote.subtotal)}</dd></div>
            {discount && <div className="flex justify-between"><dt className="text-muted-foreground">Giảm giá</dt><dd>-{formatVnd(quote.discountAmount)}</dd></div>}
            <div className="flex justify-between border-t pt-2 text-base font-semibold"><dt>Tổng cộng</dt><dd>{formatVnd(quote.total)}</dd></div>
          </dl>
          {purchase.error && <p role="alert" className="text-sm text-destructive">{purchase.error.message}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={pay} disabled={!canPay}>Thanh toán (mô phỏng)</Button>
            <SimulatedBadge />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
