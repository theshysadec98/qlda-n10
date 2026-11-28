import type { Rng } from '../rng'

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
const MALE = { dem: ['Văn', 'Minh', 'Quốc', 'Đức', 'Hữu', 'Gia'], ten: ['Anh', 'Bảo', 'Cường', 'Dũng', 'Hải', 'Huy', 'Khoa', 'Long', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tuấn', 'Việt'] }
const FEMALE = { dem: ['Thị', 'Thu', 'Ngọc', 'Thanh', 'Khánh', 'Phương'], ten: ['Anh', 'Chi', 'Dung', 'Giang', 'Hạnh', 'Lan', 'Linh', 'Mai', 'Ngân', 'Oanh', 'Thảo', 'Trang', 'Vy', 'Yến'] }

/** Fictional companies only. */
export const COMPANIES = [
  'Nova Software', 'Lạc Hồng Digital', 'BlueOcean Tech', 'Sao Việt Solutions', 'Hà Thành Data',
  'Mekong Cloud', 'Tân Á Systems', 'Phượng Hoàng Labs', 'Bắc Hà Fintech', 'Trường Sơn Robotics',
  'Đại Dương Media', 'Hải Âu Logistics', 'Kim Long Retail', 'Thiên Phú Education', 'An Bình Health',
]

/** Fixed demo identities (one per role); ids are referenced by builders and users. */
export const DEMO = {
  attendeeId: 'att-demo',
  attendeeName: 'Lê Hoàng Anh',
  staffId: 'st-e1-01',
  staffName: 'Phạm Minh Khôi',
  sponsorId: 'spn-01',
  sponsorContact: 'Đặng Quang Huy',
  vendorId: 'v-01',
  vendorContact: 'Vũ Thanh Tùng',
} as const

export function fullName(rng: Rng): string {
  const set = rng.next() < 0.5 ? MALE : FEMALE
  return `${rng.pick(HO)} ${rng.pick(set.dem)} ${rng.pick(set.ten)}`
}

/** Lowercase ASCII slug (diacritics stripped). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '')
}

export const emailFor = (name: string, n: number, domain = 'example.vn'): string =>
  `${slugify(name)}.${n}@${domain}`

export const phone = (rng: Rng): string => `09${rng.int(10_000_000, 99_999_999)}`
