import { PageHeader } from '@/components/PageHeader'
import { useSession } from '@/stores/session'
import { BoothAnalytics } from '../components/BoothAnalytics'
import { OrganizerAnalytics } from '../components/OrganizerAnalytics'

/** "Phân tích & AI": full analytics for organizer/admin, only the own booth for a sponsor. */
export function AnalyticsPage() {
  const role = useSession((s) => s.user?.role)
  const isSponsor = role === 'sponsor'
  return (
    <>
      <PageHeader
        title="Phân tích & AI"
        description={isSponsor ? 'Hiệu quả gian hàng của bạn tại sự kiện.' : 'Số liệu đăng ký, doanh thu, check-in cùng dự báo và gợi ý từ AI mô phỏng.'}
      />
      {isSponsor ? <BoothAnalytics /> : <OrganizerAnalytics />}
    </>
  )
}
