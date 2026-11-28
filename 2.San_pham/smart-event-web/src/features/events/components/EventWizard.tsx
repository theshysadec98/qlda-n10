import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from '@/stores/session'
import { useCreateEvent } from '../hooks'
import { STEP_FIELDS, wizardSchema, type WizardValues } from '../lib'
import { CapacityStep, InfoStep, SummaryStep } from './WizardSteps'

const STEP_TITLES = ['Thông tin', 'Sức chứa và thời gian', 'Xác nhận'] as const
const LAST_STEP = STEP_TITLES.length - 1

/** 3-step create wizard: validates the current step before Next, creates on the last step. */
export function EventWizard() {
  const [step, setStep] = useState(0)
  const navigate = useNavigate()
  const setEvent = useSession((s) => s.setEvent)
  const create = useCreateEvent()
  const form = useForm<WizardValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: { name: '', venue: '' },
  })
  const { register, formState: { errors } } = form

  async function next() {
    if (await form.trigger([...(STEP_FIELDS[step] ?? [])])) setStep((s) => s + 1)
  }

  const submit = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: (event) => {
        setEvent(event.id)
        navigate(`/events/${event.id}`)
      },
    }),
  )

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Các bước">
          {STEP_TITLES.map((title, i) => (
            <li key={title} aria-current={i === step ? 'step' : undefined} className={i === step ? 'font-semibold text-indigo-700' : 'text-muted-foreground'}>
              {i + 1}. {title}
            </li>
          ))}
        </ol>
        <CardTitle className="pt-2 text-lg">{STEP_TITLES[step]}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            return step < LAST_STEP ? next() : submit(e)
          }}
          className="space-y-6"
        >
          {step === 0 && <InfoStep register={register} errors={errors} />}
          {step === 1 && <CapacityStep register={register} errors={errors} />}
          {step === LAST_STEP && <SummaryStep values={form.getValues()} />}
          <div className="flex justify-between gap-2">
            <Button type="button" variant="outline" disabled={step === 0 || create.isPending} onClick={() => setStep((s) => s - 1)}>
              Quay lại
            </Button>
            {step < LAST_STEP ? (
              <Button type="submit">Tiếp tục</Button>
            ) : (
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Đang tạo…' : 'Tạo sự kiện'}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
