import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSession } from '@/stores/session'
import { useVendorsData } from '../hooks'
import { contractCounts, groupDeliveriesByDay } from '../lib'
import { ContractsTable } from './ContractsTable'
import { DeliverySchedule } from './DeliverySchedule'
import { VendorDirectory } from './VendorDirectory'

/** Organizer view: vendor directory, contracts and delivery schedule of the current event. */
export function OrganizerVendors() {
  const eventId = useSession((s) => s.eventId)
  const state = useVendorsData(eventId)
  return (
    <QueryGate state={state}>
      {({ vendors, contracts, deliveries }) => (
        <>
          <PageHeader title="Nhà cung cấp" description="Danh bạ nhà cung cấp, hợp đồng và lịch giao hàng của sự kiện." />
          <Tabs defaultValue="directory" className="space-y-4">
            <TabsList>
              <TabsTrigger value="directory">Danh bạ</TabsTrigger>
              <TabsTrigger value="contracts">Hợp đồng</TabsTrigger>
              <TabsTrigger value="deliveries">Giao hàng</TabsTrigger>
            </TabsList>
            <TabsContent value="directory">
              <VendorDirectory rows={contractCounts(vendors, contracts)} />
            </TabsContent>
            <TabsContent value="contracts">
              <ContractsTable contracts={contracts} vendors={vendors} />
            </TabsContent>
            <TabsContent value="deliveries">
              <DeliverySchedule days={groupDeliveriesByDay(deliveries, contracts, vendors)} label="Lịch giao hàng" />
            </TabsContent>
          </Tabs>
        </>
      )}
    </QueryGate>
  )
}
