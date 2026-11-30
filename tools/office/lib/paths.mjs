// Đường dẫn dùng chung cho các script build và bộ kiểm tra.
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Thư mục tools/office. */
export const OFFICE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
/** Thư mục gốc của bài nộp (ROOT). */
export const ROOT = path.resolve(OFFICE_DIR, '..', '..')

/**
 * Bản sao template gốc (Smart Port), lấy từ commit 41505f9. Các script build luôn đọc từ đây,
 * không đọc file đích, để chạy lại build nhiều lần vẫn cho cùng kết quả.
 */
export const ORIGINALS = {
  minutes: path.join(OFFICE_DIR, 'templates', 'Group_10_Bien_ban_hop_Lan1.docx'),
  xlsx: path.join(OFFICE_DIR, 'templates', 'Nhom_10_Phan_cong.xlsx'),
  report: path.join(OFFICE_DIR, 'templates', 'Nhom_10_Bao_cao.docx'),
  slides: path.join(OFFICE_DIR, 'templates', 'Nhom_10_Slide.pptx'),
}

/** 4 file đích trong bài nộp (bị ghi đè khi build). */
export const TARGETS = {
  minutes: path.join(ROOT, '4.Tai_lieu_khac', 'Group_10_Bien_ban_hop_Lan1.docx'),
  xlsx: path.join(ROOT, '2.San_pham', 'Nhom_10_Phan_cong.xlsx'),
  report: path.join(ROOT, '1.Bao_cao', 'Nhom_10_Bao_cao.docx'),
  slides: path.join(ROOT, '3.Slide', 'Nhom_10_Slide.pptx'),
  /** Biên bản họp tuần lần 2 (29/11) và lần 3 (05/12), sinh bởi build-weekly-minutes.mjs. */
  minutes2: path.join(ROOT, '4.Tai_lieu_khac', 'Group_10_Bien_ban_hop_Lan2.docx'),
  minutes3: path.join(ROOT, '4.Tai_lieu_khac', 'Group_10_Bien_ban_hop_Lan3.docx'),
}

/** Thư mục ảnh tạm (sơ đồ đã render) — bị .gitignore (tools/office/out/). */
export const OUT_DIR = path.join(OFFICE_DIR, 'out')
/** Ảnh chụp prototype do `npm run screenshots` của web app sinh ra. */
export const SCREENSHOTS_DIR = path.join(ROOT, 'tools', 'screenshots')
