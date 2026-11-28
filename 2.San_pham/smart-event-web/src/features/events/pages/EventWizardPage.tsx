import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { EventWizard } from '../components/EventWizard'

/** Create-event wizard page (organizer only, guarded in routes). */
export function EventWizardPage() {
  return (
    <>
      <PageHeader
        title="Tạo sự kiện"
        description="Điền thông tin theo 3 bước, sự kiện mới được tạo ở trạng thái bản nháp."
        actions={
          <Button asChild variant="outline">
            <Link to="/events"><ArrowLeft /> Danh sách</Link>
          </Button>
        }
      />
      <EventWizard />
    </>
  )
}
