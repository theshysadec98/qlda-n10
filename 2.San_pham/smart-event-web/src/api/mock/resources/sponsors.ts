import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const sponsors: Api['sponsors'] = {
  list: ({ sponsorId }) => read((db) => db.sponsors.filter((s) => !sponsorId || s.id === sponsorId)),
  get: (id) => readById((db) => db.sponsors, 'nhà tài trợ', id),
  sponsorships: (params) => read((db) => db.sponsorships.filter((s) => matches(s, params))),
  benefits: ({ sponsorshipId, sponsorId }) =>
    read((db) => {
      const ids = new Set(
        db.sponsorships.filter((s) => matches(s, { sponsorId }) && (!sponsorshipId || s.id === sponsorshipId)).map((s) => s.id),
      )
      return db.sponsorBenefits.filter((b) => ids.has(b.sponsorshipId))
    }),
  boothVisits: (params) => read((db) => db.boothVisits.filter((v) => matches(v, params))),
  updateStage: (id, stage, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Cập nhật giai đoạn tài trợ', target: id }, (db) => {
          const sponsorship = findById(db.sponsorships, 'gói tài trợ', id)
          sponsorship.stage = stage
          return sponsorship
        }),
      ),
    ),
  toggleBenefit: (benefitId, done, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Cập nhật quyền lợi tài trợ', target: benefitId }, (db) => {
          const benefit = findById(db.sponsorBenefits, 'quyền lợi', benefitId)
          benefit.done = done
          return benefit
        }),
      ),
    ),
}
