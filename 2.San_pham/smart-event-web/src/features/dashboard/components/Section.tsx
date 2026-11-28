import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface SectionProps {
  title: string
  /** Right side of the title row (badge, link). */
  aside?: ReactNode
  className?: string
  children: ReactNode
}

/** Titled card used for every block of a dashboard. */
export function Section({ title, aside, className, children }: SectionProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {aside}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
