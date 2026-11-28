// Style ID thật của các template Word.
//
// Cách tìm (Task 22): chạy `listStyles(loadDocx(ORIGINALS.x).zip)` trên báo cáo và biên bản gốc,
// đối chiếu với các w:pStyle / w:numId mà document.xml đang dùng:
//   - Báo cáo: tiêu đề "PHẦN I…X" dùng Heading1; mục lục dùng TOC1 (+ run style Hyperlink);
//     các mục con "1. Các thành viên…" là đoạn Normal gắn danh sách số numId=4 (decimal "%1.");
//     gạch đầu dòng dùng numId=14 (bullet), danh sách lồng cấp 2 numId=13.
//     Heading2..Heading6, Title, Subtitle, ListParagraph có sẵn trong styles.xml dù template chưa dùng.
//     Báo cáo KHÔNG có table style riêng (chỉ TableNormal) → bảng tự vẽ viền trong lib/docx.mjs.
//   - Biên bản: tiêu đề "BIÊN BẢN HỌP LẦN 1" dùng Heading3; "1. THÀNH PHẦN"… dùng Heading4;
//     bảng thành phần dùng table style "Table1"; gạch đầu dòng là numId 1..5 (bullet "●").
// styles.test.mjs kiểm tra lại mọi ID dưới đây có trong template.

/** Cấp heading → style ID (giống nhau ở cả hai template). */
export const HEADING = { 1: 'Heading1', 2: 'Heading2', 3: 'Heading3', 4: 'Heading4', 5: 'Heading5', 6: 'Heading6' }

export const STYLES = {
  HEADING,
  report: {
    paragraph: {
      part: 'Heading1', // PHẦN I … PHẦN X
      section: 'Heading2', // 1.1, 1.2 … (để mục lục tự sinh được cấp 2)
      subsection: 'Heading3',
      normal: 'Normal',
      title: 'Title',
      subtitle: 'Subtitle',
      toc1: 'TOC1',
      toc3: 'TOC3',
      listParagraph: 'ListParagraph',
    },
    table: null, // không có table style → viền vẽ tay
    numbering: { sectionDecimal: 4, bullet: 14, nestedBullet: 13 },
  },
  minutes: {
    paragraph: { title: 'Heading3', section: 'Heading4', normal: 'Normal' },
    table: 'Table1',
    numbering: { bullets: [1, 2, 3, 4, 5] },
  },
}
