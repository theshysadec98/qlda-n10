// Render 5 sơ đồ Mermaid (diagrams/*.mmd) thành PNG bằng Playwright chromium + gói npm `mermaid` (không CDN).
// Chạy: `npm run build:diagrams` -> out/diagrams/{usecase,architecture,erd,checkin-sequence,deployment}.png
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { OFFICE_DIR, OUT_DIR } from './lib/paths.mjs'

const require = createRequire(import.meta.url)

export const DIAGRAMS_DIR = path.join(OFFICE_DIR, 'diagrams')
export const DIAGRAMS_OUT = path.join(OUT_DIR, 'diagrams')
/** Tên sơ đồ và độ rộng ảnh (px, trước khi nhân deviceScaleFactor 2). Sơ đồ dày (ERD) rộng hơn để chữ còn đọc được. */
export const DIAGRAMS = [
  { name: 'usecase-operations', ext: 'svg' },
  { name: 'usecase-partners-admin', ext: 'svg' },
  { name: 'architecture', ext: 'svg' },
  { name: 'erd-ticketing' },
  { name: 'erd-operations' },
  { name: 'erd-partners-finance' },
  { name: 'checkin-sequence' },
  { name: 'deployment', ext: 'svg' },
]
/** Độ rộng PNG đầu ra (CSS px, nhân deviceScaleFactor 2). */
export const TARGET_WIDTH = 1600

const FONT = '"Segoe UI", Arial, "Helvetica Neue", sans-serif'
/** Bảng màu indigo/slate khớp giao diện ứng dụng. */
export const THEME = {
  background: '#ffffff',
  fontFamily: FONT,
  fontSize: '22px',
  primaryColor: '#e0e7ff',
  primaryBorderColor: '#4f46e5',
  primaryTextColor: '#1e1b4b',
  secondaryColor: '#f1f5f9',
  secondaryBorderColor: '#64748b',
  secondaryTextColor: '#0f172a',
  tertiaryColor: '#f8fafc',
  tertiaryBorderColor: '#cbd5e1',
  tertiaryTextColor: '#0f172a',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#e0e7ff',
  nodeBorder: '#4f46e5',
  clusterBkg: '#f8fafc',
  clusterBorder: '#94a3b8',
  edgeLabelBackground: '#ffffff',
  actorBkg: '#e0e7ff',
  actorBorder: '#4f46e5',
  actorTextColor: '#1e1b4b',
  actorLineColor: '#94a3b8',
  signalColor: '#334155',
  signalTextColor: '#0f172a',
  labelBoxBkgColor: '#eef2ff',
  labelBoxBorderColor: '#4f46e5',
  labelTextColor: '#1e1b4b',
  loopTextColor: '#1e1b4b',
  noteBkgColor: '#fef9c3',
  noteBorderColor: '#ca8a04',
  activationBkgColor: '#c7d2fe',
  attributeBackgroundColorOdd: '#ffffff',
  attributeBackgroundColorEven: '#f1f5f9',
}

const MERMAID_JS = require.resolve('mermaid/dist/mermaid.min.js')

/** Mở một trang chromium đã nạp mermaid; `fn(page)` dùng page rồi đóng trình duyệt (một trình duyệt cho mọi sơ đồ). */
export async function withMermaidPage(fn) {
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: TARGET_WIDTH + 100, height: 900 }, deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}#box{padding:24px;background:#fff;display:inline-block}svg{display:block}</style></head><body><div id="box"></div></body></html>')
    await page.addScriptTag({ path: MERMAID_JS })
    await page.evaluate((theme) => {
      window.mermaid.initialize({
        startOnLoad: false, theme: 'base', themeVariables: theme, securityLevel: 'strict',
        flowchart: { htmlLabels: true, curve: 'basis', nodeSpacing: 20, rankSpacing: 50, padding: 14 },
        sequence: {
          actorMargin: 30, boxMargin: 10, messageMargin: 44, mirrorActors: false, useMaxWidth: false,
          actorFontSize: 20, messageFontSize: 20, noteFontSize: 20, width: 150, height: 56,
        },
        er: { useMaxWidth: false, fontSize: 22, minEntityWidth: 120, entityPadding: 12 },
      })
    }, THEME)
    return await fn(page)
  } finally {
    await browser.close()
  }
}

/** Kiểm tra cú pháp một đoạn Mermaid trong trình duyệt. Trả về true hoặc ném lỗi. */
export async function parseInBrowser(page, text) {
  return page.evaluate(async (t) => !!(await window.mermaid.parse(t)), text)
}

/** Render một sơ đồ lên trang; trả về kích thước tự nhiên (CSS px) của SVG trước khi co/giãn. */
async function renderOne(page, name, text, png, isSvg) {
  const natural = await page.evaluate(async ({ text: t, id, target, isSvg: raw }) => {
    const svg = raw ? t : (await window.mermaid.render(id, t)).svg
    const box = document.getElementById('box')
    box.innerHTML = svg
    const el = box.querySelector('svg')
    const vb = el.viewBox.baseVal
    // Chỉ co khi rộng hơn mục tiêu (trừ lề 2 x 24 px); không phóng to để chữ không phình.
    const w = Math.min(target - 48, vb.width)
    el.removeAttribute('style')
    el.setAttribute('width', w)
    el.setAttribute('height', Math.round((w * vb.height) / vb.width))
    return { width: Math.round(vb.width), height: Math.round(vb.height) }
  }, { text, id: `d-${name}`, target: TARGET_WIDTH, isSvg })
  await page.locator('#box').screenshot({ path: png })
  return natural
}

/** Render mọi .mmd thành PNG trong outDir. Trả về [{ name, file, naturalWidth, naturalHeight }]. */
export async function buildDiagrams(outDir = DIAGRAMS_OUT) {
  fs.mkdirSync(outDir, { recursive: true })
  return withMermaidPage(async (page) => {
    const out = []
    for (const { name, ext = 'mmd' } of DIAGRAMS) {
      const text = fs.readFileSync(path.join(DIAGRAMS_DIR, `${name}.${ext}`), 'utf8')
      const file = path.join(outDir, `${name}.png`)
      const n = await renderOne(page, name, text, file, ext === 'svg')
      out.push({ name, file, naturalWidth: n.width, naturalHeight: n.height })
    }
    return out
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const infos = await buildDiagrams()
  for (const i of infos) console.log('Đã tạo', path.relative(OFFICE_DIR, i.file), `(tự nhiên ${i.naturalWidth}x${i.naturalHeight})`)
}
