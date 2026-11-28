import type { Feedback } from '@/domain'
import type { Rng } from '../rng'
import { eventRows, iso, pad, type Builder } from './ctx'

/**
 * Comments per topic [positive, negative]. Each contains the topic keyword in lowercase
 * ("âm thanh", "xếp hàng", "đồ ăn", "diễn giả", "wifi") for the AI summariser.
 */
const TOPICS: [string, string][] = [
  ['Chất lượng âm thanh rất tốt, nghe rõ từ mọi vị trí.', 'Hệ thống âm thanh ở khu cuối bãi bị rè và quá nhỏ, rất khó nghe.'],
  ['Cổng vào gọn gàng, xếp hàng chỉ mất vài phút.', 'Phải xếp hàng gần một tiếng ở cổng vào, cần thêm quầy soát vé.'],
  ['Các quầy đồ ăn đa dạng, giá hợp lý và phục vụ nhanh.', 'Các quầy đồ ăn hết sớm và giá hơi cao so với chất lượng.'],
  ['Các diễn giả và MC dẫn chương trình rất cuốn hút.', 'Một số diễn giả nghệ sĩ lên sân khấu trễ, chương trình bị chậm.'],
  ['Mạng wifi ổn định, đăng ảnh lên mạng xã hội rất thoải mái.', 'Mạng wifi quá yếu, đông người là mất kết nối hoàn toàn.'],
]
const EXTRA_POSITIVE = ['Không khí lễ hội tuyệt vời, sẽ quay lại năm sau!', 'Ban tổ chức nhiệt tình, trải nghiệm đáng nhớ.']
const EXTRA_NEGATIVE = ['Khu vực để xe hơi chật, mong cải thiện.']

function comment(rng: Rng, positive: boolean): string {
  const side = positive ? 0 : 1
  const main = rng.pick(TOPICS)[side]
  const second = rng.next() < 0.4 ? rng.pick(TOPICS)[side] : ''
  const extra = rng.next() < 0.3 ? rng.pick(positive ? EXTRA_POSITIVE : EXTRA_NEGATIVE) : ''
  return [main, second === main ? '' : second, extra].filter(Boolean).join(' ')
}

/** 120 post-event reviews for e3 (about 70% positive). Only attendees with a used ticket review; needs e3 attendees, tickets and sessions. */
export const buildFeedback: Builder = (rng, ctx) => {
  const usedBy = new Set(ctx.db.tickets.filter((t) => t.eventId === 'e3' && t.status === 'used').map((t) => t.attendeeId))
  const attendees = eventRows(ctx.db.attendees, 'e3').filter((a) => usedBy.has(a.id)).slice(0, 120)
  const sessions = eventRows(ctx.db.sessions, 'e3')
  const feedback: Feedback[] = attendees.map((attendee, i) => {
    const positive = rng.next() < 0.7
    const rated = Array.from(new Set(Array.from({ length: rng.int(1, 3) }, () => rng.pick(sessions))))
    return {
      id: `fb-e3-${pad(i + 1)}`,
      eventId: 'e3',
      attendeeId: attendee.id,
      nps: positive ? rng.int(8, 10) : rng.int(2, 6),
      rating: positive ? rng.int(4, 5) : rng.int(1, 3),
      comment: comment(rng, positive),
      sessionRatings: rated.map((s) => ({ sessionId: s.id, rating: positive ? rng.int(4, 5) : rng.int(2, 4) })),
      createdAt: iso(ctx.at(-30, 23, rng.int(0, 60 * 40))),
    }
  })
  return { feedback }
}
