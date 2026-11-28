import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/stores/session'
import { useTabParam, useTicketAdminData } from '../hooks'
import { DiscountCodesTable, OrdersTable, TicketTypesTable } from './AdminTables'

const TABS = ['types', 'codes', 'orders'] as const

/** Organizer view of "Vé": ticket types, discount codes and orders. */
export function TicketsOrganizer() {
  const eventId = useSession((s) => s.eventId)
  const state = useTicketAdminData(eventId)
  const [tab, setTab] = useTabParam(TABS, 'types')
  return (
    <>
      <PageHeader title="Vé" description="Loại vé, mã giảm giá và đơn hàng của sự kiện." />
      <QueryGate state={state}>
        {({ types, codes, orders, attendees }) => (
          <Tabs value={tab} onValueChange={(v) => setTab(TABS.find((t) => t === v) ?? 'types')}>
            <div className="max-w-full overflow-x-auto overflow-y-hidden">
              <TabsList>
                <TabsTrigger value="types">Loại vé</TabsTrigger>
                <TabsTrigger value="codes">Mã giảm giá</TabsTrigger>
                <TabsTrigger value="orders">Đơn hàng</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="types"><TicketTypesTable types={types} /></TabsContent>
            <TabsContent value="codes"><DiscountCodesTable codes={codes} /></TabsContent>
            <TabsContent value="orders"><OrdersTable orders={orders} attendees={attendees} types={types} /></TabsContent>
          </Tabs>
        )}
      </QueryGate>
    </>
  )
}
