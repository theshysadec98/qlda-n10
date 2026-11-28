import { z } from 'zod'
import { id, isoDate, vnd } from './common'

export const sponsorSchema = z.object({
  id,
  name: z.string().min(1),
  logoUrl: z.string().optional(),
  contactName: z.string(),
})
export type Sponsor = z.infer<typeof sponsorSchema>

export const SPONSOR_TIERS = ['diamond', 'gold', 'silver'] as const
export const sponsorTierSchema = z.enum(SPONSOR_TIERS)
export type SponsorTier = z.infer<typeof sponsorTierSchema>

export const SPONSOR_STAGES = ['lead', 'negotiating', 'signed', 'paid'] as const
export const sponsorStageSchema = z.enum(SPONSOR_STAGES)
export type SponsorStage = z.infer<typeof sponsorStageSchema>

export const sponsorshipSchema = z.object({
  id,
  eventId: id,
  sponsorId: id,
  tier: sponsorTierSchema,
  amount: vnd,
  stage: sponsorStageSchema,
})
export type Sponsorship = z.infer<typeof sponsorshipSchema>

export const sponsorBenefitSchema = z.object({
  id,
  sponsorshipId: id,
  title: z.string().min(1),
  done: z.boolean(),
})
export type SponsorBenefit = z.infer<typeof sponsorBenefitSchema>

export const boothVisitSchema = z.object({
  id,
  sponsorId: id,
  attendeeId: id,
  at: isoDate,
})
export type BoothVisit = z.infer<typeof boothVisitSchema>
