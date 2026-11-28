import type { Vendor, VendorContract, VendorDelivery } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /vendors`, `/vendor-contracts`, `/vendor-deliveries`; `PATCH /vendor-deliveries/{id}/status`. */
export const vendors = (http: HttpClient): Api['vendors'] => ({
  list: (params) => http.get<Vendor[]>('/vendors', { ...params }),
  get: (id) => http.get<Vendor>(`/vendors/${seg(id)}`),
  contracts: (params) => http.get<VendorContract[]>('/vendor-contracts', { ...params }),
  deliveries: (params) => http.get<VendorDelivery[]>('/vendor-deliveries', { ...params }),
  updateDelivery: (id, status) => http.patch<VendorDelivery>(`/vendor-deliveries/${seg(id)}/status`, { status }),
})
