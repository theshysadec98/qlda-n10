import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useImportAttendees } from '../hooks'
import { parseAttendeeCsv, type ImportPreview } from '../lib'

interface ImportDialogProps {
  open: boolean
  eventId: string
  onOpenChange: (open: boolean) => void
}

function PreviewTable({ preview }: { preview: ImportPreview }) {
  return (
    <div className="max-h-64 overflow-auto rounded-md border">
      <Table>
        <TableHeader className="bg-slate-50">
          <TableRow>
            <TableHead>Dòng</TableHead>
            <TableHead>Họ tên</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phân khúc</TableHead>
            <TableHead>Kết quả</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {preview.rows.map((r) => (
            <TableRow key={r.line} data-testid={r.errors.length > 0 ? 'import-row-error' : 'import-row-ok'}>
              <TableCell>{r.line}</TableCell>
              <TableCell>{r.values.fullName}</TableCell>
              <TableCell>{r.values.email}</TableCell>
              <TableCell>{r.values.segment || 'standard'}</TableCell>
              <TableCell className={r.errors.length > 0 ? 'text-destructive' : 'text-emerald-700'}>
                {r.errors.length > 0 ? r.errors.join('; ') : 'Hợp lệ'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** "Nhập CSV": pick a file, review the validated preview (bad rows listed separately), then import the valid rows. */
export function ImportDialog({ open, eventId, onOpenChange }: ImportDialogProps) {
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const importMany = useImportAttendees(eventId)

  const close = (next: boolean) => {
    if (!next) {
      setPreview(null)
      setReadError(null)
    }
    onOpenChange(next)
  }
  const onFile = async (file: File | undefined) => {
    setPreview(null)
    setReadError(null)
    if (!file) return
    try {
      setPreview(parseAttendeeCsv(await file.text()))
    } catch {
      setReadError('Không đọc được tệp. Hãy chọn lại tệp CSV.')
    }
  }
  const valid = preview?.valid ?? []
  const invalid = (preview?.rows.length ?? 0) - valid.length

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nhập người tham dự từ CSV</DialogTitle>
          <DialogDescription>
            Cột bắt buộc: Họ tên, Email. Tùy chọn: Số điện thoại, Công ty, Phân khúc (mặc định Tiêu chuẩn).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="attendee-csv">Tệp CSV</Label>
            <Input id="attendee-csv" type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} />
          </div>
          {readError && <p role="alert" className="text-sm text-destructive">{readError}</p>}
          {preview?.headerError && <p role="alert" className="text-sm text-destructive">{preview.headerError}</p>}
          {preview && !preview.headerError && (
            <>
              <p role="status" className="text-sm">
                <span className="font-medium text-emerald-700">{valid.length} dòng hợp lệ</span>
                {' · '}
                <span className={invalid > 0 ? 'font-medium text-destructive' : 'text-muted-foreground'}>{invalid} dòng lỗi</span>
              </p>
              {preview.rows.length > 0 && <PreviewTable preview={preview} />}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>Hủy</Button>
          <Button
            disabled={valid.length === 0 || importMany.isPending}
            onClick={() => importMany.mutate(valid, { onSuccess: () => close(false) })}
          >
            Nhập {valid.length} người
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
