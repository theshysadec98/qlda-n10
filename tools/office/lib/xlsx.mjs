// Helper mỏng trên exceljs: mở template, ghi hàng dữ liệu giữ style của hàng mẫu, lưu file.
import fs from 'node:fs'
import path from 'node:path'
import ExcelJS from 'exceljs'

/** Mở workbook từ file. */
export async function loadWorkbook(filePath) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(filePath)
  return wb
}

/**
 * Ghi `rows` bắt đầu từ hàng `startRow` (1-based); mỗi hàng là mảng giá trị từ cột A.
 * opts.styleRow: hàng mẫu để chép style từng cột (đọc trước khi ghi, nên có thể nằm trong vùng bị ghi đè);
 * opts.cols: số cột cần ghi/chép style (mặc định độ dài hàng dài nhất);
 * opts.clearTo: xoá giá trị các hàng sau dữ liệu đến hàng này (bỏ nội dung cũ của template).
 * Trả về số hàng cuối cùng đã ghi.
 */
export function writeRows(ws, startRow, rows, opts = {}) {
  const cols = opts.cols ?? Math.max(...rows.map((r) => r.length))
  const styles = opts.styleRow
    ? Array.from({ length: cols }, (_, i) => structuredClone(ws.getRow(opts.styleRow).getCell(i + 1).style))
    : null
  const height = opts.styleRow ? ws.getRow(opts.styleRow).height : undefined
  rows.forEach((values, ri) => {
    const row = ws.getRow(startRow + ri)
    for (let c = 1; c <= cols; c++) {
      const cell = row.getCell(c)
      cell.value = values[c - 1] ?? null
      if (styles) cell.style = structuredClone(styles[c - 1])
    }
    if (height && !row.height) row.height = height
  })
  const last = startRow + rows.length - 1
  for (let r = last + 1; r <= (opts.clearTo ?? 0); r++) {
    const row = ws.getRow(r)
    for (let c = 1; c <= cols; c++) row.getCell(c).value = null
  }
  return last
}

/** Lưu workbook (tạo thư mục nếu cần). */
export async function saveWorkbook(wb, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  await wb.xlsx.writeFile(outPath)
}
