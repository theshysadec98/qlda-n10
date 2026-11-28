// PHẦN VI: Quá trình triển khai, thực thi dự án — ghép ba phần con (khảo sát/phân tích, thiết kế, lập trình→chuyển giao).
import { PROJECT } from '../project.mjs'
import { DONE_PHASES, PLANNED_PHASES, DOING_PHASES, EARLY_ROWS, IN_PROGRESS_ROWS, wbsInPhase, lowerFirst } from './data.mjs'
import analysis from './p06-analysis.mjs'
import design from './p06-design.mjs'
import build from './p06-build.mjs'

export default function partVI(ctx) {
  return (
    ctx.h1('PHẦN VI: QUÁ TRÌNH TRIỂN KHAI, THỰC THI DỰ ÁN') +
    ctx.para(
      `Phần này trình bày quá trình thực thi theo các bước của vòng đời phát triển phần mềm. Tại ngày ${PROJECT.reportDate}, giai đoạn ` +
        `${DONE_PHASES[0].no}–${DONE_PHASES.at(-1).no}, từ ${lowerFirst(DONE_PHASES[0].name)} đến ${lowerFirst(DONE_PHASES.at(-1).name)}, đã hoàn thành. ` +
        DOING_PHASES.map((p) => `Giai đoạn ${p.no} (${lowerFirst(p.name)}) đang làm: ${EARLY_ROWS.filter((r) => r.phase === p.no).length}/${wbsInPhase(p.no).length} hạng mục (nền tảng backend, bảo mật và các phân hệ cốt lõi) đã hoàn thành sớm, ${IN_PROGRESS_ROWS.filter((r) => r.phase === p.no).length} hạng mục đang làm; phần còn lại là kế hoạch. `).join('') +
        `Giai đoạn ${PLANNED_PHASES[0].no}–${PLANNED_PHASES.at(-1).no} được trình bày dưới dạng kế hoạch, kèm mẫu biên bản.`,
    ) +
    analysis(ctx) +
    design(ctx) +
    build(ctx)
  )
}
