import { EventSwitcher } from '@/app/layout/EventSwitcher'
import { IotAlertBell } from '@/app/layout/IotAlertBell'
import { MobileNav } from '@/app/layout/MobileNav'
import { RoleSwitcher } from '@/app/layout/RoleSwitcher'
import { UserMenu } from '@/app/layout/UserMenu'

/** Sticky top bar: mobile menu, event switcher, IoT alerts, role switcher and user menu. */
export function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-white/90 px-4 backdrop-blur sm:gap-3 sm:px-6">
      <MobileNav />
      <EventSwitcher />
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <IotAlertBell />
        <RoleSwitcher />
        <UserMenu />
      </div>
    </header>
  )
}
