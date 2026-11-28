// Hỏi LibreOffice (nếu có) số trang của từng heading trong một file docx — để điền sẵn số trang vào mục lục.
// Không có LibreOffice thì trả về null và báo cáo vẫn build được (mục lục để Word cập nhật bằng F9).
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const LO_DIRS = ['C:\\Program Files\\LibreOffice\\program', 'C:\\Program Files (x86)\\LibreOffice\\program', '/usr/lib/libreoffice/program', '/Applications/LibreOffice.app/Contents/Resources']

/** Thư mục program của LibreOffice có python + soffice, hoặc null. */
export function findLibreOffice() {
  for (const dir of [process.env.LIBREOFFICE_PROGRAM, ...LO_DIRS].filter(Boolean)) {
    const py = ['python.exe', 'python'].map((n) => path.join(dir, n)).find((f) => fs.existsSync(f))
    const so = ['soffice.exe', 'soffice'].map((n) => path.join(dir, n)).find((f) => fs.existsSync(f))
    if (py && so) return { python: py, soffice: so }
  }
  return null
}

/** {pages, headings: [{level, text, page}]} hoặc null nếu không có LibreOffice / lỗi. */
export function headingPages(docxPath) {
  const lo = findLibreOffice()
  if (!lo) return null
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'lo-pages.py')
  try {
    const out = execFileSync(lo.python, [script, docxPath, lo.soffice], { encoding: 'utf8', timeout: 180000, stdio: ['ignore', 'pipe', 'ignore'] })
    const line = out.trim().split('\n').pop()
    return JSON.parse(line)
  } catch {
    return null
  }
}
