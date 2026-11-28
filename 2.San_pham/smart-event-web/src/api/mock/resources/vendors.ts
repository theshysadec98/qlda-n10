import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const vendors: Api['vendors'] = {
  list: ({ vendorId }) => read((db) => db.vendors.filter((v) => !vendorId || v.id === vendorId)),
  get: (id) => readById((db) => db.vendors, 'nhà cung cấp', id),
  contracts: (params) => read((db) => db.vendorContracts.filter((c) => matches(c, params))),
  deliveries: ({ eventId, vendorId, contractId }) =>
    read((db) => {
      const contractIds = new Set(
        db.vendorContracts
          .filter((c) => matches(c, { eventId, vendorId }) && (!contractId || c.id === contractId))
          .map((c) => c.id),
      )
      return db.vendorDeliveries.filter((d) => contractIds.has(d.contractId))
    }),
  updateDelivery: (id, status, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Cập nhật trạng thái giao hàng', target: id }, (db) => {
          const delivery = findById(db.vendorDeliveries, 'đợt giao hàng', id)
          delivery.status = status
          return delivery
        }),
      ),
    ),
}
