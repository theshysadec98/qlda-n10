import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/** Type a ticket code (shown in upper case) and submit with Enter or the button. */
export function ManualTab({ onSubmit, pending }: { onSubmit: (code: string) => void; pending: boolean }) {
  const [code, setCode] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => inputRef.current?.focus(), [])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(code)
    setCode('')
    inputRef.current?.focus()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Input
        ref={inputRef}
        aria-label="Mã vé"
        placeholder="VD: VTS-0001"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="h-14 text-center text-lg font-semibold uppercase tracking-wider"
      />
      <Button type="submit" size="lg" disabled={pending} className="h-12 w-full text-base">
        Check-in
      </Button>
    </form>
  )
}
