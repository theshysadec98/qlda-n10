import type { BoothVisit, Sponsor, SponsorBenefit, Sponsorship } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /sponsors`, `/sponsorships`, `/sponsor-benefits`, `/booth-visits`; stage and benefit PATCHes. */
export const sponsors = (http: HttpClient): Api['sponsors'] => ({
  list: (params) => http.get<Sponsor[]>('/sponsors', { ...params }),
  get: (id) => http.get<Sponsor>(`/sponsors/${seg(id)}`),
  sponsorships: (params) => http.get<Sponsorship[]>('/sponsorships', { ...params }),
  benefits: (params) => http.get<SponsorBenefit[]>('/sponsor-benefits', { ...params }),
  boothVisits: (params) => http.get<BoothVisit[]>('/booth-visits', { ...params }),
  updateStage: (id, stage) => http.patch<Sponsorship>(`/sponsorships/${seg(id)}/stage`, { stage }),
  toggleBenefit: (benefitId, done) => http.patch<SponsorBenefit>(`/sponsor-benefits/${seg(benefitId)}`, { done }),
})
