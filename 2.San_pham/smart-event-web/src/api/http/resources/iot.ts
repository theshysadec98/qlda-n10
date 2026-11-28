import type { Device, Reading, Zone } from '@/domain'
import type { Api } from '../../types'
import { seg, type HttpClient } from '../client'

/** `GET /devices`, `/zones`, `/readings`; `POST /readings` (204; the server derives each zone from its device). */
export const iot = (http: HttpClient): Api['iot'] => ({
  list: (params) => http.get<Device[]>('/devices', { ...params }),
  get: (id) => http.get<Device>(`/devices/${seg(id)}`),
  zones: (params) => http.get<Zone[]>('/zones', { ...params }),
  readings: (params) => http.get<Reading[]>('/readings', { ...params }),
  ingestReadings: async (readings) => {
    await http.post<undefined>(
      '/readings',
      readings.map(({ deviceId, at, people, temperature }) => ({ deviceId, at, people, temperature })),
    )
  },
})
