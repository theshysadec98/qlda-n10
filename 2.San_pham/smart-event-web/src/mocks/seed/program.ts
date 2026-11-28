import type { Room, Session, Speaker } from '@/domain'
import type { Rng } from '../rng'
import { iso, must, pad, type Builder, type SeedCtx } from './ctx'
import { COMPANIES, fullName } from './names'

/** [room name, capacity, track] — e1 has one track per room. */
const E1_ROOMS = [
  ['Hội trường Lạc Hồng', 600, 'AI'],
  ['Phòng Hồng Hà', 300, 'Cloud'],
  ['Phòng Sông Đà', 250, 'Bảo mật'],
  ['Phòng Tây Hồ', 200, 'Startup'],
  ['Phòng Thăng Long', 150, 'IoT'],
] as const

/** Titles per room (track), one per slot. */
const E1_TITLES = [
  ['Generative AI trong doanh nghiệp Việt Nam', 'Xây dựng trợ lý ảo tiếng Việt', 'MLOps: từ thử nghiệm đến sản xuất', 'AI có trách nhiệm và quản trị dữ liệu'],
  ['Kiến trúc đa đám mây cho fintech', 'Tối ưu chi phí hạ tầng đám mây', 'Kubernetes cho đội nhóm nhỏ', 'Serverless và sự kiện thời gian thực'],
  ['Zero Trust trong thực tế', 'Phòng chống lừa đảo trực tuyến', 'Bảo mật chuỗi cung ứng phần mềm', 'Ứng phó sự cố an ninh mạng'],
  ['Gọi vốn vòng Seed năm 2026', 'Từ MVP đến thị trường khu vực', 'Xây dựng đội ngũ kỹ thuật tinh gọn', 'Chuyện thật của founder thất bại'],
  ['IoT công nghiệp và bảo trì dự đoán', 'Thành phố thông minh: bài học Hà Nội', 'Edge AI trên thiết bị nhúng', 'Kết nối NFC/BLE cho sự kiện'],
] as const

/** Two slots per day: [startHour, startMinute, endHour, endMinute]. */
const E1_SLOTS = [[9, 0, 10, 0], [14, 0, 15, 0]] as const
const SPEAKER_TITLES = ['Giám đốc Công nghệ', 'Trưởng phòng AI', 'Kiến trúc sư giải pháp', 'Nhà sáng lập', 'Chuyên gia bảo mật', 'Giám đốc Sản phẩm']

function speakers(rng: Rng, ids: string[]): Speaker[] {
  return ids.map((id) => ({ id, name: fullName(rng), title: rng.pick(SPEAKER_TITLES), company: rng.pick(COMPANIES) }))
}

/** 5 rooms x 4 slots over two days; speakers never overlap within a slot. */
function e1Program(rng: Rng, ctx: SeedCtx) {
  const rooms: Room[] = E1_ROOMS.map(([name, capacity], i) => ({
    id: `r-e1-${pad(i + 1, 2)}`, eventId: 'e1', name, capacity,
  }))
  const speakerList = speakers(rng, Array.from({ length: 15 }, (_, i) => `spk-e1-${pad(i + 1, 2)}`))
  const sessions: Session[] = []
  for (let k = 0; k < 20; k++) {
    const slot = Math.floor(k / 5)
    const roomIdx = k % 5
    const [sh, sm, eh, em] = E1_SLOTS[slot % 2] ?? E1_SLOTS[0]
    const day = Math.floor(slot / 2)
    const ids = [k % 15, ...(k % 2 === 0 ? [(k + 5) % 15] : [])]
    sessions.push({
      id: `ses-e1-${pad(k + 1, 2)}`,
      eventId: 'e1',
      roomId: must(rooms[roomIdx]).id,
      title: must(E1_TITLES[roomIdx]?.[slot]),
      track: must(E1_ROOMS[roomIdx])[2],
      startAt: iso(ctx.at(day, sh, sm)),
      endAt: iso(ctx.at(day, eh, em)),
      speakerIds: ids.map((n) => must(speakerList[n]).id),
    })
  }
  return { rooms, speakers: speakerList, sessions }
}

interface MiniProgram {
  eventId: string
  roomNames: [string, string]
  tracks: [string, string]
  titles: string[]
  /** [dayOffset, startHour] for the three time slots. */
  slots: [number, number][]
}

/** Two rooms x three slots; room i uses speakers 2i and 2i+1 so concurrent sessions never share one. */
function miniProgram(rng: Rng, ctx: SeedCtx, cfg: MiniProgram) {
  const e = cfg.eventId
  const rooms: Room[] = cfg.roomNames.map((name, i) => ({
    id: `r-${e}-${i + 1}`, eventId: e, name, capacity: i === 0 ? 1200 : 500,
  }))
  const speakerList = speakers(rng, [1, 2, 3, 4].map((n) => `spk-${e}-${n}`))
  const sessions: Session[] = []
  rooms.forEach((room, ri) => {
    cfg.slots.forEach(([day, hour], si) => {
      sessions.push({
        id: `ses-${e}-${pad(ri * 3 + si + 1, 2)}`,
        eventId: e,
        roomId: room.id,
        title: must(cfg.titles[ri * 3 + si]),
        track: must(cfg.tracks[ri]),
        startAt: iso(ctx.at(day, hour)),
        endAt: iso(ctx.at(day, hour, 90)),
        speakerIds: [must(speakerList[ri * 2 + (si % 2)]).id],
      })
    })
  })
  return { rooms, speakers: speakerList, sessions }
}

export const buildProgram: Builder = (rng, ctx) => {
  const parts = [
    e1Program(rng, ctx),
    miniProgram(rng, ctx, {
      eventId: 'e2',
      roomNames: ['Phòng Xanh 1', 'Phòng Xanh 2'],
      tracks: ['Năng lượng sạch', 'Nông nghiệp thông minh'],
      titles: ['Khởi nghiệp năng lượng tái tạo', 'Kinh tế tuần hoàn cho startup', 'Gọi vốn xanh', 'Nông nghiệp chính xác', 'Chuỗi cung ứng nông sản số', 'Pitching trước nhà đầu tư'],
      slots: [[45, 9], [45, 14], [46, 9]],
    }),
    miniProgram(rng, ctx, {
      eventId: 'e3',
      roomNames: ['Sân khấu chính', 'Sân khấu Indie'],
      tracks: ['Nhạc sống', 'Indie'],
      titles: ['Đêm khai mạc Mùa Thu', 'Giao hưởng dưới trăng', 'Đêm bế mạc rực rỡ', 'Indie Showcase 1', 'Acoustic bên hồ', 'Indie Showcase 2'],
      slots: [[-31, 18], [-31, 20], [-30, 18]],
    }),
  ]
  return {
    rooms: parts.flatMap((p) => p.rooms),
    speakers: parts.flatMap((p) => p.speakers),
    sessions: parts.flatMap((p) => p.sessions),
  }
}
