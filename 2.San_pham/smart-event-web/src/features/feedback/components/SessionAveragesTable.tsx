import { EmptyState } from '@/components/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { SessionAverage } from '../lib'

/** Average rating per session, best first. */
export function SessionAveragesTable({ rows }: { rows: SessionAverage[] }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="space-y-3 p-5">
        <h2 className="text-base font-semibold">Điểm trung bình theo phiên</h2>
        {rows.length === 0 ? (
          <EmptyState title="Chưa có đánh giá theo phiên" description="Người tham dự chưa chấm điểm phiên nào." />
        ) : (
          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Phiên</TableHead>
                  <TableHead className="text-right">Điểm TB</TableHead>
                  <TableHead className="text-right">Lượt chấm</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.sessionId}>
                    <TableCell className="whitespace-normal">{r.title}</TableCell>
                    <TableCell className="text-right font-medium">{r.average.toFixed(1)}</TableCell>
                    <TableCell className="text-right">{r.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
