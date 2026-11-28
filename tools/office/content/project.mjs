// NGUỒN NỘI DUNG DUY NHẤT cho 4 file hồ sơ QLDA (biên bản, phân công, báo cáo, slide).
// Mọi con số, ngày, tên người đều lấy từ đây để các file không mâu thuẫn nhau.
export { PROJECT, OBJECTIVES, STAKEHOLDERS, MEMBERS, ROLES, MODULES, MODULE_CLUSTERS, ADMIN_MODULE, TECH_STACK, DEMO, MEETINGS, LATER_MEETINGS, PROTOTYPE, BACKEND, KPI, KICKOFF_TECH_STACK } from './team.mjs'
export { PHASES, WBS, DEPENDS_ON, CHANGES, statusOf, phaseStatusOf, DONE, DOING, PLANNED } from './plan.mjs'
export { BUDGET, lineAmount, budgetSubtotal, budgetTotal, budgetContingency, budgetByGroup } from './budget.mjs'
export { RISKS, riskLevel, topRisks } from './risks.mjs'
export { evm, NON_LABOUR_TO_DATE } from './evm.mjs'
