import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { SimulatedBadge } from '@/components/SimulatedBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useSession } from '@/stores/session'
import { useAskAssistant } from '../hooks'
import { ChartCard } from './ChartCard'

/** Sample questions shown as chips. */
export const SAMPLE_QUESTIONS = ['Có bao nhiêu người đã check-in?', 'Doanh thu hiện tại?', 'Ngân sách đã dùng bao nhiêu?', 'Phiên tiếp theo là gì?'] as const

interface Message {
  id: number
  from: 'user' | 'assistant'
  text: string
}

/** Chat with the (simulated) AI assistant; the history lives in component state. */
export function ChatAssistant() {
  const eventId = useSession((s) => s.eventId)
  const ask = useAskAssistant(eventId)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')

  async function send(raw: string) {
    const question = raw.trim()
    if (question === '' || ask.isPending) return
    const push = (from: Message['from'], text: string) => setMessages((prev) => [...prev, { id: prev.length, from, text }])
    push('user', question)
    setDraft('')
    try {
      push('assistant', await ask.mutateAsync(question))
    } catch (error) {
      push('assistant', error instanceof Error ? error.message : 'Trợ lý chưa trả lời được, vui lòng thử lại.')
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void send(draft)
  }

  return (
    <ChartCard
      title="Trợ lý AI"
      description="Hỏi nhanh về số người, doanh thu, ngân sách, check-in hoặc phiên sắp diễn ra."
      aside={<SimulatedBadge />}
      className="lg:col-span-2"
    >
      <div className="space-y-3">
        <div role="log" aria-label="Cuộc trò chuyện với trợ lý AI" className="max-h-72 min-h-24 space-y-2 overflow-y-auto rounded-lg border bg-slate-50/60 p-3">
          {messages.length === 0 && <p className="text-sm text-muted-foreground">Chọn một câu hỏi mẫu hoặc nhập câu hỏi của bạn.</p>}
          {messages.map((m) => (
            <div key={m.id} className={cn('flex', m.from === 'user' ? 'justify-end' : 'justify-start')}>
              <p className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-sm', m.from === 'user' ? 'bg-indigo-600 text-white' : 'border bg-white')}>{m.text}</p>
            </div>
          ))}
          {ask.isPending && <p className="text-sm italic text-muted-foreground">Trợ lý đang trả lời…</p>}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Câu hỏi mẫu">
          {SAMPLE_QUESTIONS.map((q) => (
            <Button key={q} type="button" variant="outline" size="sm" disabled={ask.isPending} onClick={() => void send(q)}>
              {q}
            </Button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Nhập câu hỏi…" aria-label="Câu hỏi cho trợ lý AI" />
          <Button type="submit" disabled={ask.isPending || draft.trim() === ''}>
            <Send /> Gửi
          </Button>
        </form>
      </div>
    </ChartCard>
  )
}
