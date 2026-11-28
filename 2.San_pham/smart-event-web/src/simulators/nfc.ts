import type { Ticket } from '@/domain'

/**
 * Simulates tapping the NFC card bound to `ticket` on a gate: returns the ticket code the reader would resolve.
 * Rejects tickets without a registered tag (`nfcUid`).
 */
export function simulateNfcTap(ticket: Ticket): string {
  if (!ticket.nfcUid) throw new Error('Vé này chưa gắn thẻ NFC')
  return ticket.code
}
