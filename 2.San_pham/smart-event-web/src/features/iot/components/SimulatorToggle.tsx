import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIotSimulatorStore } from '../simulatorStore'

/** Pauses / resumes the app-wide IoT simulator. */
export function SimulatorToggle() {
  const running = useIotSimulatorStore((s) => s.running)
  const setRunning = useIotSimulatorStore((s) => s.setRunning)
  return (
    <Button variant="outline" size="sm" onClick={() => setRunning(!running)}>
      {running ? <Pause aria-hidden /> : <Play aria-hidden />}
      {running ? 'Tạm dừng mô phỏng' : 'Tiếp tục'}
    </Button>
  )
}
