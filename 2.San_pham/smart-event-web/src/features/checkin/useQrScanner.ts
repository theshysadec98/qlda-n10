import { Html5Qrcode } from 'html5-qrcode'
import { useEffect, useRef, useState, type RefObject } from 'react'

/** Shown when the camera cannot be used (permission denied, no camera, insecure context, unsupported browser). */
export const CAMERA_ERROR_MESSAGE =
  'Không truy cập được camera. Hãy cấp quyền camera cho trình duyệt (trang cần chạy qua HTTPS hoặc localhost) hoặc dùng thiết bị có camera.'

/** Every scanner lifecycle (start ... stop+clear) is appended here so a new start always waits for the previous teardown. */
let lifecycle: Promise<void> = Promise.resolve()
let nextId = 0

/**
 * Runs an `html5-qrcode` scanner inside `hostRef`: starts on mount and stops on unmount. Each mount
 * gets its own container node (html5-qrcode `clear()` empties its element by id, so a late teardown of an
 * old scanner can never wipe a newer one) and lifecycles are serialised. `onDecode` receives every decoded
 * text (the camera repeats it, debounce in the caller). Failures to start are returned as `error`, never thrown.
 */
export function useQrScanner(hostRef: RefObject<HTMLElement | null>, onDecode: (text: string) => void): { error: string | null } {
  const [error, setError] = useState<string | null>(null)
  const onDecodeRef = useRef(onDecode)
  useEffect(() => {
    onDecodeRef.current = onDecode
  })

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const el = document.createElement('div')
    el.id = `checkin-qr-${++nextId}`
    host.appendChild(el)
    let cancelled = false
    let started = false
    let scanner: Html5Qrcode | undefined

    const run = lifecycle
      .then(async () => {
        if (cancelled) return
        scanner = new Html5Qrcode(el.id)
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            aspectRatio: 1,
            qrbox: (w, h) => {
              const side = Math.floor(Math.min(w, h) * 0.7)
              return { width: side, height: side }
            },
          },
          (text) => onDecodeRef.current(text),
          undefined,
        )
        started = true
      })
      .catch(() => {
        if (!cancelled) setError(CAMERA_ERROR_MESSAGE)
      })

    return () => {
      cancelled = true
      lifecycle = run.then(async () => {
        try {
          if (started && scanner) {
            await scanner.stop()
            scanner.clear()
          }
        } catch {
          // already stopped / nothing to clear
        }
        el.remove()
      })
    }
  }, [hostRef])

  return { error }
}
