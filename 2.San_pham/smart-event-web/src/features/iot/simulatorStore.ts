import { create } from 'zustand'

interface IotSimulatorState {
  /** Whether the app-level IoT simulator is ticking (default on). */
  running: boolean
  setRunning: (running: boolean) => void
}

/** Pause/resume switch of the IoT simulator, shared by the runner and the IoT page header. */
export const useIotSimulatorStore = create<IotSimulatorState>()((set) => ({
  running: true,
  setRunning: (running) => set({ running }),
}))
