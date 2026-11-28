// Trang bìa và mục lục (field TOC thật, điền sẵn mục nếu biết số trang).
import { esc } from '../../lib/docx.mjs'
import { PROJECT, MEMBERS } from '../project.mjs'
import { grid, runs, PORTRAIT } from './kit.mjs'

const line = (text, { size = 14, bold = false, before = 0, after = 60, italic = false } = {}) =>
  `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="276" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>${runs(text, { size, bold, italic })}</w:p>`

/** Trang bìa theo bố cục template (trường, môn, lớp, nhóm), thông tin chưa có ghi [cần điền]. */
export function cover() {
  return [
    line('TRƯỜNG: [cần điền]', { bold: true, before: 240 }),
    line('KHOA: [cần điền]', { bold: true }),
    line('———————', { after: 600 }),
    line('BÁO CÁO BÀI TẬP LỚN', { size: 24, bold: true, after: 120 }),
    line(`MÔN HỌC: ${PROJECT.course.toUpperCase()}`, { size: 15, bold: true, after: 60 }),
    line('Mã học phần: [cần điền] · Lớp: [cần điền]', { after: 600 }),
    line('ĐỀ TÀI', { size: 14, bold: true, after: 60 }),
    line(PROJECT.name, { size: 20, bold: true, after: 120 }),
    line(`Khách hàng (giả định): ${PROJECT.client}`, { italic: true, after: 480 }),
    line(`Giảng viên hướng dẫn: [cần điền]`, { after: 60 }),
    line(`Nhóm thực hiện: ${PROJECT.team}`, { bold: true, after: 160 }),
    grid([
      ['STT', 'Họ và tên', 'MSSV', 'Vai trò'],
      ...MEMBERS.map((m, i) => [{ text: String(i + 1), align: 'center' }, m.name, { text: '[cần điền]', align: 'center' }, m.role]),
    ], { widths: [1.2, 5.2, 3.0, 5.4], size: 12 }),
    line(`Báo cáo tại ngày ${PROJECT.reportDate}`, { before: 600, italic: true }),
  ].join('')
}

const TOC_INSTR = ' TOC \\o "1-3" \\h \\z \\u '
const textWidthTwip = PORTRAIT.w - PORTRAIT.left - PORTRAIT.right

/**
 * Mục lục: field TOC (Word cập nhật bằng F9) với kết quả điền sẵn từ danh sách heading.
 * pages: mảng số trang cùng thứ tự headings, hoặc null (khi đó thêm ghi chú nhắc cập nhật).
 */
export function toc(headings, pages) {
  const entry = (h, i, first) => {
    const page = pages?.[i] ?? ''
    const pPr =
      `<w:pPr><w:pStyle w:val="TOC${h.level}"/><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${textWidthTwip}"/></w:tabs>` +
      `<w:spacing w:before="${h.level === 1 ? 100 : 0}" w:after="30" w:line="264" w:lineRule="auto"/><w:ind w:left="${(h.level - 1) * 400}"/><w:jc w:val="left"/></w:pPr>`
    const rPr = `<w:rPr>${h.level === 1 ? '<w:b/>' : ''}<w:noProof/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>`
    const begin = first
      ? `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve">${TOC_INSTR}</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>`
      : ''
    return (
      `<w:p>${pPr}${begin}<w:hyperlink w:anchor="${h.name}" w:history="1">` +
      `<w:r>${rPr}<w:t xml:space="preserve">${esc(h.text)}</w:t></w:r><w:r>${rPr}<w:tab/></w:r>` +
      `<w:r>${rPr}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rPr}<w:instrText xml:space="preserve"> PAGEREF ${h.name} \\h </w:instrText></w:r>` +
      `<w:r>${rPr}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rPr}<w:t>${page}</w:t></w:r><w:r>${rPr}<w:fldChar w:fldCharType="end"/></w:r>` +
      '</w:hyperlink></w:p>'
    )
  }
  const title = line('MỤC LỤC', { size: 16, bold: true, after: 240 })
  const note = pages ? '' : line('(Nhấn F9 / Cập nhật mục lục khi mở bằng Word)', { size: 12, italic: true, after: 120 })
  const end = '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'
  return title + note + headings.map((h, i) => entry(h, i, i === 0)).join('') + end
}
