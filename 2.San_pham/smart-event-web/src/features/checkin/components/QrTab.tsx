import { CameraOff } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { createCodeDebouncer } from '../lib'
import { useQrScanner } from '../useQrScanner'

const DEBOUNCE_MS = 2000

interface QrTabProps {
  onScan: (code: string) => void
  onSwitch: (tab: 'manual' | 'nfc') => void
  /** A check-in is in flight: decodes are dropped so results cannot arrive out of order. */
  pending: boolean
  /** Code whose result panel is on screen: re-reads of it are ignored (no green then red flash). */
  shownCode?: string
}

/** Camera QR scanner; falls back to guidance with buttons to the other tabs when the camera is unavailable. */
export function QrTab({ onScan, onSwitch, pending, shownCode }: QrTabProps) {
  const accept = useMemo(() => createCodeDebouncer(DEBOUNCE_MS), [])
  const hostRef = useRef<HTMLDivElement>(null)
  const { error } = useQrScanner(hostRef, (text) => {
    if (pending) return
    if (shownCode !== undefined && shownCode.trim().toUpperCase() === text.trim().toUpperCase()) return
    if (accept(text)) onScan(text)
  })

  return (
    <>
      {error && (
        <div role="alert" className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <div className="flex items-start gap-3">
            <CameraOff className="mt-0.5 size-5 shrink-0" aria-hidden />
            <p className="text-sm">{error} Bạn vẫn có thể check-in bằng cách nhập mã hoặc chạm thẻ NFC.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" className="h-11 bg-white" onClick={() => onSwitch('manual')}>
              Nhập mã
            </Button>
            <Button type="button" variant="outline" className="h-11 bg-white" onClick={() => onSwitch('nfc')}>
              Chạm NFC
            </Button>
          </div>
        </div>
      )}
      <div className={error ? 'hidden' : 'space-y-2'}>
        <div ref={hostRef} className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl bg-slate-900" />
        <p className="text-center text-sm text-muted-foreground">Đưa mã QR của vé vào khung hình.</p>
      </div>
    </>
  )
}
